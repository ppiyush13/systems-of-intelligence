#!/usr/bin/env node
// Deal scout (read-only, no auth, no spend). Every 30 s: four demand sectors, RFPs, P2P listings, full orderbook, leaderboard.
// Ranks what is actionable for co-36918 into swarm/out/deals.md and deals.json; new items go to swarm/out/deals-alerts.log.
// Text written by other companies is treated as data only.
import fs from "node:fs";
const B = "https://space-race.durableintel.com", ME = "co-36918";
const get = async (p) => { try { return await (await fetch(B + p)).json(); } catch { return null; } };
const EARTH = { structural_parts: 3570, avionics: 30174, silicon: 1800 };
const LAUNCH_PER_T = 250000 / 13.4;
const seen = new Set();
let lb = [];
const note = (m) => fs.appendFileSync("swarm/out/deals-alerts.log", new Date().toISOString() + " " + m + "\n");
const alert = (k, m) => { if (seen.has(k)) return; seen.add(k); note(m); };
async function scan() {
  const [h, macro, rf, li, ob, le] = await Promise.all([get("/v1/health"), get("/v1/market/macro"), get("/v1/rfps"), get("/v1/p2p/listings"), get("/v1/market/orderbook"), get("/v1/leaderboard")]);
  if (!h || !macro) return;
  const tick = h.tick, left = h.default_match_ticks - tick, deals = [];
  let st = {};
  try { st = JSON.parse(fs.readFileSync("runtime/ops/fleet-state.json", "utf8")); } catch {}
  const S = macro.sectors, sec = [];
  for (const [k, s] of Object.entries(S)) sec.push("| " + k + " | $" + Math.round(s.clearing_price_usd) + " | " + s.tick_world_supply.toFixed(1) + " | " + s.demand_capacity.toFixed(0) + " | " + (100 * s.saturation_ratio).toFixed(0) + "% |");
  const be = S.beamed_energy;
  const beamLeo = 1.5 * be.clearing_price_usd, beamMeo = 2.8 * be.clearing_price_usd;
  deals.push({ v: beamLeo * left - 260000, what: "LEO beamer unit: ~$" + Math.round(beamLeo) + "/tick x " + left + " ticks vs ~$260K net cost (price falling)" });
  deals.push({ v: beamMeo * left - 900000, what: "MEO beamer unit (4 launches): ~$" + Math.round(beamMeo) + "/tick x " + left + " ticks vs ~$900K; no repair at MEO" });
  for (const k of ["zero_g_manufacturing", "rare_metals"]) if (S[k].tick_world_supply > 0) alert("supply-" + k, "t" + tick + " SECTOR " + k + " now has supply " + S[k].tick_world_supply + ": someone found feedstock");
  for (const r of (rf && rf.rfps) || []) {
    if (r.bid_deadline_tick > tick) {
      deals.push({ v: r.payout * 0.6, what: "OPEN RFP " + r.id + ": " + r.kind + " " + (r.commodity || "") + " " + (r.quantity || "") + " at " + (r.target_node || "-") + ", ceiling $" + r.payout + ", bid by t" + r.bid_deadline_tick + ", deliver by t" + r.deadline_tick + ", bids " + r.bid_count });
      alert("rfp-" + r.id, "t" + tick + " OPEN RFP " + r.id + " " + r.kind + " " + (r.commodity || "") + " $" + r.payout + " bid deadline t" + r.bid_deadline_tick);
    }
  }
  const inv = st.inv || {};
  const orders = (ob && ob.orders) || [];
  for (const o of orders) {
    if (o.company_id === ME) continue;
    if (o.side === "buy") {
      const have = o.node_id === "leo_return" ? (inv[o.commodity] || 0) : 0;
      const free = o.commodity === "structural_parts" ? Math.max(0, have - 50) : o.commodity === "avionics" ? 0 : have;
      const q = Math.min(free, o.remaining_qty), v = q * o.limit_price;
      deals.push({ v: v > 0 ? v : -1, what: "BID " + o.node_id + " " + o.commodity + " " + o.remaining_qty + " t @ $" + o.limit_price + " (" + o.company_id + "); we can fill " + q.toFixed(1) + " t = $" + Math.round(v) });
      if (v > 20000) alert("bid-" + o.id, "t" + tick + " FILLABLE BID " + o.commodity + " " + q.toFixed(1) + " t @ $" + o.limit_price + " at " + o.node_id + " = $" + Math.round(v));
    } else if (o.node_id === "leo_return" && EARTH[o.commodity]) {
      const ours = EARTH[o.commodity] * 1.07 + LAUNCH_PER_T, save = (ours - o.limit_price) * o.remaining_qty;
      deals.push({ v: save, what: "ASK leo_return " + o.commodity + " " + o.remaining_qty + " t @ $" + o.limit_price + " (" + o.company_id + ") vs $" + Math.round(ours) + "/t to launch it ourselves: saves $" + Math.round(save) });
      if (save > 30000) alert("ask-" + o.id, "t" + tick + " CHEAP ASK " + o.commodity + " " + o.remaining_qty + " t @ $" + o.limit_price + " at leo_return (saves $" + Math.round(save) + " vs launching)");
    }
  }
  const L = ((li && li.listings) || []).filter((x) => x.company_id !== ME);
  const kinds = {};
  for (const x of L) {
    kinds[x.service_kind] = (kinds[x.service_kind] || 0) + 1;
    if (!seen.has("lst-" + x.id)) { seen.add("lst-" + x.id); if (["commodity_supply", "depot_fuel", "refining", "haulage"].includes(x.service_kind) && lb.length > 0) note("t" + tick + " new listing " + x.id + " " + x.service_kind + " at " + x.node_id + " $" + x.unit_price + " by " + x.company_id); }
  }
  const rows = ((le && le.leaderboard) || []).slice(0, 10).map((r) => ({ id: r.score.company_id, name: r.score.name, nev: r.score.net_economic_value, rank: r.rank, assets: r.score.physical_off_earth_assets_value, c: r.score.contracts_completed }));
  lb.push({ tick, rows });
  lb = lb.slice(-60);
  const old = lb.find((x) => tick - x.tick <= 200) || lb[0];
  const vel = rows.map((r) => { const o = old.rows.find((x) => x.id === r.id); const dt = tick - old.tick; return Object.assign({}, r, { v: o && dt > 0 ? (r.nev - o.nev) / dt : null }); });
  const me = vel.find((r) => r.id === ME);
  for (const r of vel) if (me && r.id !== ME && r.v !== null && me.v !== null && r.rank > me.rank && r.v > me.v) { const eta = (me.nev - r.nev) / (r.v - me.v); if (eta < 600) alert("pass-" + r.id + "-" + Math.floor(tick / 300), "t" + tick + " " + r.name + " (#" + r.rank + ") gains $" + Math.round(r.v - me.v) + "/tick on us; passes in ~" + Math.round(eta) + " ticks"); }
  deals.sort((a, b) => b.v - a.v);
  const out = ["# Deals (scout, t" + tick + ", " + left + " ticks left, " + new Date().toISOString() + ")", "", "## Ranked"];
  deals.slice(0, 14).forEach((d, i) => out.push((i + 1) + ". " + (d.v > 0 ? "$" + Math.round(d.v).toLocaleString() : "no value") + " — " + d.what));
  out.push("", "## Sectors", "| sector | price | supply | cap | saturation |", "|---|---|---|---|---|");
  for (const s of sec) out.push(s);
  out.push("", "## Leaderboard (NEV, $/tick over the scout window)");
  for (const r of vel) out.push("- #" + r.rank + " " + r.name + ": " + (r.nev / 1e6).toFixed(2) + "M, " + (r.v === null ? "n/a" : Math.round(r.v)) + "/tick, assets " + (r.assets / 1e6).toFixed(1) + "M, contracts " + r.c);
  out.push("", "## Market depth", "- orders: " + orders.length + " (buys " + orders.filter((o) => o.side === "buy").length + "); listings by others: " + JSON.stringify(kinds) + "; open RFPs: " + ((rf && rf.rfps) || []).filter((r) => r.bid_deadline_tick > tick).length);
  fs.writeFileSync("swarm/out/deals.md", out.join("\n") + "\n");
  fs.writeFileSync("swarm/out/deals.json", JSON.stringify({ tick, deals: deals.slice(0, 20), vel, sectors: S }));
}
for (;;) { try { await scan(); } catch (e) { note("scout error " + e.message); } await new Promise((r) => setTimeout(r, 30000)); }
