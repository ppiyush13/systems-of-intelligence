#!/usr/bin/env node
// Fleet daemon (fast loop). Reads telemetry_pulse rows the ingestor writes to SQLite and acts:
//  1. repair: any assembly below REPAIR_BELOW health -> repair_assembly (free: fabricator on cfs_1 + parts at leo_return)
//  2. reinvest: when cash clears the floor + unit cost and marginal payback fits the remaining match -> run campaign.mjs for 1 unit
//  3. deleverage: once reinvestment stops paying, repay credit from cash above the floor
//  4. KPIs + alerts to runtime/ops/fleet-status.json and runtime/ops/fleet.log
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

const CFG = { FLOOR: 3_000_000, ASSET_CREDIT: 130_000, BATCH: 3, FREEZE_TICK: 7650, UNIT_COST: 390_000, UNIT_PFLOP: 5.6, UNIT_MWH: 1.5, MAX_BEAMERS: 13, REPAIR_BELOW: 0.93, MATCH_TICKS: 10080,
  MAX_PAYBACK_FRAC: 0.25, KIT_BP: "power_beamer_sat", PROG: "beamer_sat_v5", PREFIX: "beamer" };
const base = "https://space-race.durableintel.com";
const tok = process.env.SPACERACE_API_TOKEN || execFileSync("security", ["find-generic-password", "-s", "spacerace-team", "-a", "Orbital Foundry", "-w"]).toString().trim();
const db = new DatabaseSync("runtime/local/state.db", { readOnly: true });
const stateFile = "runtime/ops/fleet-state.json";
const st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : { nextIdx: 3, lastRepair: {}, lastInvestTick: 0, alerts: [] };
const save = () => fs.writeFileSync(stateFile, JSON.stringify(st));
const log = (m) => { const line = `${new Date().toISOString()} ${m}`; console.log(line); fs.appendFileSync("runtime/ops/fleet.log", line + "\n"); };
const post = async (actions, key) => {
  try {
    const r = await fetch(base + "/v1/company/actions", { method: "POST", headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, body: JSON.stringify({ idempotency_key: key, actions }) });
    log(`POST ${key} -> ${r.status}`);
  } catch (e) { log(`POST ${key} failed: ${e.message}`); }
};
const pulse = () => { const r = db.prepare("select payload from packets where kind='telemetry_pulse' order by seq desc limit 1").get(); return r ? JSON.parse(r.payload).data : null; };
const pulseAt = (tick) => { const r = db.prepare("select payload from packets where kind='telemetry_pulse' and tick<=? order by tick desc, seq desc limit 1").get(tick); return r ? JSON.parse(r.payload).data : null; };
let beam = null, macro = null, macroTick = 0, campaign = null, lastTick = 0;

async function refreshMacro(tick) {
  if (tick - macroTick < 15) return;
  try { const j = await (await fetch(base + "/v1/market/macro")).json(); macro = j.sectors.orbital_compute; beam = j.sectors.beamed_energy; macroTick = tick; } catch {}
}


// 5. reconcile (every 40 ticks, inside the free compact-telemetry quota): heals state lost to server rollbacks or
//    interrupted campaigns: missing autonomy programs/bindings, undeployed kits in orbit, idle spent stages, low spares.
let lastRecon = 0;
async function reconcile(tick) {
  if (tick - lastRecon < 20 || campaign) return; lastRecon = tick;
  let j; try { j = await (await fetch(base + "/v1/company/telemetry", { headers: { authorization: `Bearer ${tok}` } })).json(); } catch { return; }
  if (!j?.company) return;
  const acts = [];
  const progs = Object.values(j.company.site_autonomy_programs ?? {}).map((x) => x.name);
  for (const [name, file] of [["depot_keeper_v1", "ground/flight/onboard/depot_keeper.py"], ["compute_sat_v5", "ground/flight/onboard/compute_sat_v5.py"], ["beamer_sat_v5", "ground/flight/onboard/beamer_sat_v5.py"]])
    if (!progs.includes(name)) acts.push({ kind: "upload_site_autonomy", name, source: fs.readFileSync(file, "utf8") });
  const progFor = (label) => (/beamer/.test(label) ? "beamer_sat_v5" : /^zg/.test(label) ? "zg_factory_v1" : /^relay/.test(label) ? "depot_keeper_v1" : /^fabt/.test(label) ? "compute_sat_v5" : "compute_sat_v5");
  const idOf = (name) => Object.values(j.company.site_autonomy_programs ?? {}).filter((x) => x.name === name).map((x) => x.id);
  // Mission lock: showcase hardware (MEO stack, tankers, return capsule) is flown by the orchestrator, never auto-deployed or scrapped.
  const locked = (label) => /meo|^lifter_tk|cap|rtn|zgf/i.test(label ?? "");
  for (const k of Object.values(j.payload_kits ?? {})) if (k.node_id === "leo_return" && !locked(k.label)) {
    acts.push({ kind: "deploy_kit", kit_id: k.id, label: k.label }, { kind: "bind_site_autonomy", assembly_id: k.label, program_id: progFor(k.label) },
      { kind: "set_policy", assembly_id: k.label, enabled: true, duty_cycle: 1.0, ...(/beamer/.test(k.label) ? { power_beam_target_node: "earth" } : {}) });
  }
  for (const a of Object.values(j.assemblies ?? {})) {
    if (a.node_id !== "leo_return" || a.in_transit) continue;
    if (locked(a.label)) continue;
    if (/^lifter/.test(a.label)) { acts.push({ kind: "scrap_assembly", assembly_id: a.id }); continue; }
    const want = progFor(a.label);
    if (!idOf(want).includes(a.site_autonomy_program_id)) acts.push({ kind: "bind_site_autonomy", assembly_id: a.id, program_id: want });
  }
  const inv = j.inventories?.leo_return ?? {};
  st.spares = { avionics: inv.avionics ?? 0, parts: inv.structural_parts ?? 0, tick };
  st.inv = inv; st.nev = j.score?.net_economic_value; st.boosters = j.score?.booster_recovered_count; st.nevHist = [...(st.nevHist ?? []), [tick, Math.round(st.nev)]].slice(-40);
  if ((inv.structural_parts ?? 0) < 50) log(`ALERT PARTS BELOW 50 t FLOOR at leo_return: ${(inv.structural_parts ?? 0).toFixed(1)} t`);
  save();
  if (acts.length) { log(`RECONCILE ${acts.length} actions: ${acts.map((a) => a.kind).join(",")}`); await post(acts.slice(0, 60), `fleet-recon-${tick}`); }
  else log(`RECONCILE ok: nev ${Math.round(j.score?.net_economic_value)} spares av ${(inv.avionics ?? 0).toFixed(2)} parts ${(inv.structural_parts ?? 0).toFixed(0)}`);
}

// 6. storefront: accept incoming paid proposals for our listed software/blueprints/parts (zero-capital revenue).
//    Only contracts where we are the counterparty (we receive the payment); never accepts anything that makes us pay.
let lastStore = 0; const seenContracts = new Set();
async function storefront(tick) {
  if (tick - lastStore < 8) return; lastStore = tick;
  let j; try { j = await (await fetch(base + "/v1/p2p/contracts", { headers: { authorization: `Bearer ${tok}` } })).json(); } catch { return; }
  for (const c of j.contracts ?? []) {
    const id = c.id ?? c.contract_id; if (!id || seenContracts.has(id)) continue; seenContracts.add(id);
    log(`CONTRACT seen ${JSON.stringify(c).slice(0, 400)}`);
    const kind = c.terms?.kind, open = /propos|pending|open/i.test(String(c.status ?? c.state ?? ""));
    const weGetPaid = (c.counterparty_id === "co-36918") && (c.proposer_id ?? c.company_id ?? c.from_company_id) !== "co-36918";
    const minPay = kind === "commodity_delivery" ? 2500 * (c.terms.quantity ?? 1e9) : 5000;
    // Human rule t4620: never license compute/beamer designs or autonomy, never sell parts. Only the ascent/recovery pair and the reentry set.
    const okKind = (kind === "software_license" && ["gnc-42138", "gnc-42139", "gnc-39948"].includes(c.terms.program_id)) || (kind === "blueprint_license" && c.terms.blueprint_id === "bp-39821");
    if (open && weGetPaid && okKind && (c.payment ?? 0) >= minPay) { log(`ACCEPT ${id} ${kind} $${c.payment}`); await post([{ kind: "accept_p2p_contract", contract_id: id }], `fleet-accept-${id}`); }
  }
}

// 7. status loop (human order t4620): every 50 ticks append 3 lines to resources/status.md and run the four standing checks.
let lastStatus = 0, lastStatusSeq = 0;
function statusLoop(tick, p, sats, minH, revTick) {
  if (tick - lastStatus < 50) return; lastStatus = tick;
  const rows = db.prepare("select payload from packets where kind='action_receipt' and seq>? and payload like '%robotic repair%'").all(lastStatusSeq);
  lastStatusSeq = db.prepare("select max(seq) m from packets").get().m;
  const fails = rows.filter((r) => /"ok":false/.test(r.payload)), failPct = rows.length ? Math.round(100 * fails.length / rows.length) : 0;
  const hist = st.nevHist ?? [], old = hist.find((h) => tick - h[0] <= 110) ?? hist[0];
  const nevDrop = old && st.nev ? (old[1] - st.nev) / old[1] : 0;
  const flags = [];
  if (failPct > 20) flags.push(`REPAIR-FAIL ${failPct}%: ${(JSON.parse(fails.at(-1).payload).data.summary ?? "").slice(0, 120)}`);
  if (minH < 0.9) flags.push(`HEALTH ${minH} < 0.90: showcase and spending paused`);
  if (nevDrop > 0.05) flags.push(`NEV down ${(nevDrop * 100).toFixed(1)}% in ~100 ticks`);
  st.pause = minH < 0.9 || failPct > 20; save();
  const phase = fs.existsSync("runtime/ops/phase.txt") ? fs.readFileSync("runtime/ops/phase.txt", "utf8").trim() : "fleet ops";
  fs.appendFileSync("resources/status.md", `\n- t${tick} | NEV $${((st.nev ?? 0) / 1e6).toFixed(2)}M | cash $${(p.cash / 1e6).toFixed(2)}M | rev $${Math.round(revTick)}/tick | min health ${minH} | craft ${sats.length} | parts ${Math.round(st.spares?.parts ?? 0)} t, avionics ${(st.spares?.avionics ?? 0).toFixed(1)} t | boosters ${st.boosters ?? "?"}\n  - repairs ${rows.length - fails.length}/${rows.length} ok | compute $${Math.round(macro?.clearing_price_usd ?? 0)}/PFLOP, beam $${Math.round(beam?.clearing_price_usd ?? 0)}/MWh | flags: ${flags.join("; ") || "none"}\n  - phase: ${phase}\n`);
}

// 8. logistics + rebuild governor (t5220, after the t5040-5095 collapse).
//    a) depot: keep structural_parts >= 70 t and silicon >= 6 t at leo_return: first by lifting cheap asks off the orderbook, else a supply flight
//       (ascent_v2, no recovery burn) that the reconcile loop scraps on arrival.  b) rebuild compute up to the 125 PFLOP dish cap (28 clusters),
//       3 sats per batch, only while parts >= 60 t, min health >= 0.90 and the last batch has had 30 ticks to prove itself.
let lastSupply = 0, lastBuy = 0, lastRebuild = 0;
async function logistics(tick, p, sats, minH) {
  const inv = st.inv ?? {}, parts = inv.structural_parts ?? 0, si = inv.silicon ?? 0, metals = inv.metals ?? 0;
  if (!st.spares || tick - st.spares.tick > 45) return;                       // only act on fresh inventory
  const stored = Object.values(inv).reduce((a, b) => a + b, 0), CAP = 319;   // hub storage cap learned from a t5252 receipt; cargo over the cap is lost
  if ((parts < 170 || si < 10 || metals < 80) && tick - lastBuy >= 8) {   // t5860: orbit asks ($4.7-5.5K/t) beat our supply flights (~$6.4K/t at today's launch cost)
    lastBuy = tick;
    let ob; try { ob = await (await fetch(base + "/v1/market/orderbook?node_id=leo_return")).json(); } catch { ob = null; }
    const acts = [];
    for (const o of ob?.orders ?? []) {
      if (o.side !== "sell" || o.company_id === "co-36918") continue;
      const cap = { structural_parts: parts < 70 ? 6500 : 5500, silicon: 5500, metals: 1300 }[o.commodity];
      if (cap && o.limit_price <= cap && ((o.commodity === "structural_parts" && parts < 170) || (o.commodity === "silicon" && si < 10) || (o.commodity === "metals" && metals < 80)))
        acts.push({ kind: "post_market_order", node_id: "leo_return", commodity: o.commodity, side: "buy", limit_price: Math.ceil(o.limit_price * 1.01), quantity: Math.min(o.remaining_qty, 25), ttl_ticks: 5 });
    }
    acts.splice(2);
    if (acts.length) { log(`BUY in orbit: ${acts.map((a) => a.quantity + " t " + a.commodity + " <= $" + a.limit_price).join(", ")}`); await post(acts.slice(0, 6), `fleet-buy-${tick}`); }
  }
  const wx = p.home_weather?.clearance;
  if (parts < 60 && tick - lastSupply >= 25 && wx === "clear" && p.cash > CFG.FLOOR + 400_000 && !campaign) {
    lastSupply = tick; st.supIdx = (st.supIdx ?? 20) + 1; save();
    const L = `lifter_sup${st.supIdx}`, cargo = parts < 35 ? { structural_parts: 13.4 } : { silicon: 13.4 };
    log(`SUPPLY flight ${L}: parts ${parts.toFixed(0)} t, silicon ${si.toFixed(1)} t -> cargo ${JSON.stringify(cargo)}`);
    const acts = [{ kind: "build_assembly", blueprint_id: "bp_starter_lifter_mk1", node_id: "earth_baikonur", label: L },
      { kind: "spot_trade", node_id: "earth", commodity: "lox", delta_tonnes: 414.1 }, { kind: "spot_trade", node_id: "earth", commodity: "lch4", delta_tonnes: 90.2 }, { kind: "spot_trade", node_id: "earth", commodity: "lh2", delta_tonnes: 15.75 },
      ...Object.entries(cargo).map(([c, q]) => ({ kind: "spot_trade", node_id: "earth", commodity: c, delta_tonnes: q })),
      { kind: "bind_flight_software", assembly_id: L, phase: "ascent", program_id: "ascent_v2" },
      { kind: "refuel_assembly", assembly_id: L, lox_tonnes: 414.07, lch4_tonnes: 90.2, lh2_tonnes: 15.73 },
      { kind: "launch_transit", assembly_id: L, destination_node: "leo_return", launch_azimuth_deg: 63.4, cargo }];
    await post(acts, `fleet-supply-${L}`); lastRecon = tick - 14;             // re-sync soon so the stage is scrapped and the cargo lands
  }
  const clusters = sats.filter((a) => a.node_id === "leo_return" && /^c2_/.test(a.label)).length * 2 + (sats.some((a) => a.label === "cfs_1") ? 1 : 0);
  if (clusters + 6 <= 90 && (macro?.clearing_price_usd ?? 0) >= 140 && parts >= 60 && minH >= 0.9 && tick - lastRebuild >= 20 && tick < CFG.FREEZE_TICK && wx === "clear" && p.cash - 1_500_000 >= CFG.FLOOR && !campaign) {
    lastRebuild = tick; st.c2Idx = Math.max(st.c2Idx ?? 27, 27); const idx = st.c2Idx; st.c2Idx += 3; save();
    log(`REBUILD compute batch c2_${idx}..${idx + 2}: clusters ${clusters}/90, parts ${parts.toFixed(0)} t, min health ${minH}, compute $${Math.round(macro?.clearing_price_usd ?? 0)}/PFLOP`);
    campaign = spawn("node", ["ground/ops/campaign.mjs", "compute_sat_2c", "compute_sat_v5", "c2", String(idx), "3"], { stdio: ["ignore", fs.openSync("runtime/ops/fleet.log", "a"), fs.openSync("runtime/ops/fleet.log", "a")] });
    campaign.on("exit", (c) => { log(`campaign exit ${c}`); campaign = null; });
  }
}

async function step() {
  const p = pulse(); if (!p || p.tick === lastTick) return; lastTick = p.tick;
  const tick = p.tick, left = CFG.MATCH_TICKS - tick, asms = p.assemblies ?? [];
  await refreshMacro(tick);
  await reconcile(tick);
  await storefront(tick);
  // KPIs over a 30-tick window (3-tick lighting/pass cycle averages out)
  const p0 = pulseAt(tick - 30);
  const span = p0 ? tick - p0.tick : 0;
  const revTick = span > 0 ? ((p.orbital_compute_revenue_usd + p.beamed_power_revenue_usd) - (p0.orbital_compute_revenue_usd + p0.beamed_power_revenue_usd)) / span : 0;
  const sats = asms.filter((a) => a.node_id !== "earth_baikonur" && !/^lifter/.test(a.label));
  const minH = sats.filter((a) => a.node_id === "leo_return").reduce((m, a) => Math.min(m, a.health), 1);
  // 1. repair
  for (const a of [...sats].sort((x, y) => x.health - y.health)) {
    // Human order t5064: a craft that cannot be saved is scrapped into the depot before it becomes a wreck and shatters.
    if (a.node_id === "leo_return" && a.health <= 0.06 && !st.alerts.includes("scrap-" + a.assembly_id)) { st.alerts.push("scrap-" + a.assembly_id); save(); log(`SCRAP wreck ${a.label} health ${a.health}`); await post([{ kind: "scrap_assembly", assembly_id: a.assembly_id }], `fleet-scrap-${a.assembly_id}`); continue; }
    // Off-hub craft (MEO) have no fabricator: no repair; scrap before they become a wreck (debris rule).
    if (a.node_id !== "leo_return") { if (a.health < 0.15 && !a.in_transit && !st.alerts.includes("scrap-" + a.assembly_id)) { st.alerts.push("scrap-" + a.assembly_id); save(); log(`SCRAP dying off-hub craft ${a.label} health ${a.health}`); await post([{ kind: "scrap_assembly", assembly_id: a.assembly_id }], `fleet-scrap-${a.assembly_id}`); } continue; }
    if (a.health < CFG.REPAIR_BELOW && a.battery_kwh >= 16 && tick - (st.lastRepair[a.assembly_id] ?? 0) >= 2) { // repair needs ~15 kWh on the target's battery
      st.lastRepair[a.assembly_id] = tick; save();
      log(`REPAIR ${a.label} health=${a.health}`);
      await post([{ kind: "repair_assembly", assembly_id: a.assembly_id }], `fleet-repair-${a.assembly_id}-${tick}`);
    }
    if (a.health < 0.3 && !st.alerts.includes(a.assembly_id)) { st.alerts.push(a.assembly_id); save(); log(`ALERT ${a.label} health ${a.health} < 30%`); }
  }
  statusLoop(tick, p, sats, minH, revTick);
  await logistics(tick, p, sats, minH);
  // 2/3. capital allocation
  let decision = "hold", payback = null, marginal = null;
  if (macro && beam && revTick > 0 && span >= 20) {
    // Compute expansion stopped at t3106: fleet compute revenue was flat ($21.5K -> $21.8K/tick) while 8 units were added
    // (rivals added supply too; price $170). New units are beamers: measured ~1.5 MWh/tick each in LEO.
    const beamers = sats.filter((a) => /^beamer/.test(a.label)).length;
    const kb = 0.65 / beam.demand_capacity, Pb = beam.clearing_price_usd;
    const dPb = -(kb * CFG.UNIT_MWH) / (1 + kb * beam.tick_world_supply);
    marginal = CFG.UNIT_MWH * Pb * (1 + dPb) + beamers * CFG.UNIT_MWH * Pb * dPb;
    payback = marginal > 0 ? CFG.UNIT_COST / marginal : Infinity;
    // NEV rule (t4340): a unit is worth building if revenue to match end covers 2x its net cost (cost minus the ~1.1x appraised asset it leaves in NEV).
    const investable = marginal * left > 2 * (CFG.UNIT_COST - CFG.ASSET_CREDIT) && beamers + CFG.BATCH <= CFG.MAX_BEAMERS && tick < CFG.FREEZE_TICK && Pb >= 180 && (st.inv?.structural_parts ?? 0) >= 60;  // t5310: beam price back to $299 after rival fleets died
    const wx = p.home_weather?.clearance;
    if (investable && !campaign && p.cash - CFG.UNIT_COST * CFG.BATCH >= CFG.FLOOR && wx !== "scrub" && tick - st.lastInvestTick >= 30 && minH >= 0.9) {
      decision = "invest"; st.lastInvestTick = tick; const idx = st.nextIdx; st.nextIdx += CFG.BATCH; save();
      log(`INVEST unit ${CFG.PREFIX}_${idx}: marginal $${marginal.toFixed(0)}/tick payback ${payback.toFixed(0)} ticks, ${left} left, cash ${p.cash.toFixed(0)}`);
      campaign = spawn("node", ["ground/ops/campaign.mjs", CFG.KIT_BP, CFG.PROG, CFG.PREFIX, String(idx), String(CFG.BATCH)], { stdio: ["ignore", fs.openSync("runtime/ops/fleet.log", "a"), fs.openSync("runtime/ops/fleet.log", "a")] });
      campaign.on("exit", (c) => { log(`campaign exit ${c}`); campaign = null; });
    } else if (!investable && p.credit_debt > 1 && p.cash - CFG.FLOOR > 50_000 && tick % 10 === 0) {
      const amt = Math.min(p.credit_debt, p.cash - CFG.FLOOR);
      decision = "repay"; log(`REPAY ${amt.toFixed(0)} (payback ${payback === Infinity ? "inf" : payback.toFixed(0)} > ${(left * CFG.MAX_PAYBACK_FRAC).toFixed(0)})`);
      await post([{ kind: "repay_credit", amount: Math.floor(amt) }], `fleet-repay-${tick}`);
    }
  }
  const status = { tick, left, cash: p.cash, debt: p.credit_debt, sats: sats.length, minHealth: minH, maxTemp: sats.reduce((m, a) => Math.max(m, a.bus_temp_k), 0),
    revPerTick: Math.round(revTick), computeRev: p.orbital_compute_revenue_usd, price: macro?.clearing_price_usd, worldSupply: macro?.tick_world_supply, marginal, payback, decision };
  fs.writeFileSync("runtime/ops/fleet-status.json", JSON.stringify(status));
  if (tick % 50 === 0) log(`STATUS ${JSON.stringify(status)}`);
}
log("fleet daemon up " + JSON.stringify(CFG));
for (;;) { try { await step(); } catch (e) { log("step error " + e.message); } await new Promise((r) => setTimeout(r, 1200)); }
