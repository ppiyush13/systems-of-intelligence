#!/usr/bin/env node
// Launch campaign: build N (Starter Lifter + packed kit), fuel, launch to leo_return, then on arrival
// deploy kit, bind autonomy, enable, and scrap the spent upper stage (unautonomous stages get struck within ticks).
// usage: campaign.mjs <kit_blueprint> <autonomy_program> <label_prefix> <first_idx> <count> [credit_draw_usd]
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
const [bp, prog, prefix, first, count, credit] = process.argv.slice(2);
const base = "https://space-race.durableintel.com";
const tok = process.env.SPACERACE_API_TOKEN || execFileSync("security", ["find-generic-password", "-s", "spacerace-team", "-a", "Orbital Foundry", "-w"]).toString().trim();
const post = async (actions, key) => {
  const r = await fetch(base + "/v1/company/actions", { method: "POST", headers: { authorization: `Bearer ${tok}`, "content-type": "application/json" }, body: JSON.stringify({ idempotency_key: key, actions }) });
  const t = await r.text(); console.log(key, r.status, t.slice(0, 200)); if (!r.ok) process.exit(1);
};
const db = new DatabaseSync("runtime/local/state.db", { readOnly: true });
const maxSeq = () => db.prepare("select max(seq) m from packets").get().m;
const since = (seq) => db.prepare("select seq,tick,payload from packets where kind in ('action_receipt','event') and seq>? order by seq").all(seq).map((r) => ({ seq: r.seq, tick: r.tick, d: JSON.parse(r.payload).data }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const who = await (await fetch(base + "/v1/company/whoami", { headers: { authorization: `Bearer ${tok}` } })).json();
const wx = who.home_spaceport?.weather?.clearance;
console.log("tick", who.tick, "cash", Math.round(who.cash_usd), "weather", wx);
if (wx === "scrub") { console.log("weather scrub: abort before spending"); process.exit(2); }
const seq0 = maxSeq();
const units = [];
const acts = [];
if (credit) acts.push({ kind: "draw_credit", amount: Number(credit) });
for (let i = Number(first); i < Number(first) + Number(count); i++) {
  const L = `lifter_${prefix}${i}`, K = `${prefix}_${i}`; units.push({ L, K });
  acts.push(
    { kind: "build_assembly", blueprint_id: "bp_starter_lifter_mk1", node_id: "earth_baikonur", label: L },
    { kind: "build_assembly", blueprint_id: bp, node_id: "earth_baikonur", label: K, packed: true },
    { kind: "spot_trade", node_id: "earth", commodity: "lox", delta_tonnes: 414.1 },
    { kind: "spot_trade", node_id: "earth", commodity: "lch4", delta_tonnes: 90.2 },
    { kind: "spot_trade", node_id: "earth", commodity: "lh2", delta_tonnes: 15.75 },
    // t5180: recovery ascents (v3/v4) failed 3 of ~25 flights and each failure put ~39 t of debris in our own orbit. Back to ascent_v2 (40/40), no recovery.
    { kind: "bind_flight_software", assembly_id: L, phase: "ascent", program_id: "ascent_v2" },
    { kind: "refuel_assembly", assembly_id: L, lox_tonnes: 414.07, lch4_tonnes: 90.2, lh2_tonnes: 15.73 },
    { kind: "launch_transit", assembly_id: L, destination_node: "leo_return", launch_azimuth_deg: 63.4, kits: [K] });
}
await post(acts, `camp-${prefix}-${first}-${count}-launch`);
// wait for arrivals
const t0 = Date.now(); let done = new Set();
while (Date.now() - t0 < 120000 && done.size < units.length) {
  await sleep(2500);
  const rows = since(seq0);
  for (const u of units) {
    if (done.has(u.K)) continue;
    const built = rows.find((r) => r.d.summary?.startsWith(`built '${u.L}'`));
    const packed = rows.find((r) => r.d.summary?.startsWith(`packed payload kit '${u.K}'`));
    if (!built || !packed) continue;
    const asm = built.d.created_id, kit = packed.d.created_id;
    const fail = rows.find((r) => r.d.ok === false);
    const arrived = rows.find((r) => r.d.message?.startsWith(`${asm} arrived at leo_return`));
    if (!arrived) continue;
    await post([
      { kind: "deploy_kit", kit_id: kit, label: u.K },
      { kind: "bind_site_autonomy", assembly_id: u.K, program_id: prog },
      { kind: "set_policy", assembly_id: u.K, enabled: true, duty_cycle: 1.0, ...(/beamer|bx/.test(u.K) ? { power_beam_target_node: "earth" } : {}) },
      { kind: "scrap_assembly", assembly_id: asm }], `camp-${prefix}-${u.K}-deploy`);
    done.add(u.K);
    if (fail) console.log("note: a failed receipt exists:", fail.d.summary);
  }
}
await sleep(9000);
for (const r of since(seq0)) { const s = r.d.summary ?? r.d.message; if (r.d.ok === false || /ORBIT|deployed|scrapped|drew|strike|RUD|abort|scrub|booster|recover|built/i.test(s)) console.log(r.tick, r.d.ok === false ? "FAIL" : "", s.slice(0, 220)); }
console.log(done.size === units.length ? "CAMPAIGN COMPLETE" : `INCOMPLETE ${done.size}/${units.length}`);
