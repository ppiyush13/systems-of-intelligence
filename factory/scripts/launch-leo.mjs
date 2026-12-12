#!/usr/bin/env node
// Fuel, upload/bind, and launch the starter lifter to LEO.
// Requires a fresh passing HITL run. Usage: node factory/scripts/launch-leo.mjs --yes
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const yes = process.argv.includes("--yes");
const getArg = (name, fallback) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : fallback; };
const assembly = getArg("--assembly", "asm_starter_lifter_1");
const kit = getArg("--kit", null);
const base = process.env.SPACERACE_API_URL ?? "https://space-race.durableintel.com";
let token = process.env.SPACERACE_API_TOKEN;
if (!token) {
  token = execFileSync("security", [
    "find-generic-password", "-s", "spacerace-team", "-a", "Orbital Foundry", "-w",
  ]).toString().trim();
}

const hitlFile = "runtime/hitl-pass.json";
if (!fs.existsSync(hitlFile)) {
  console.error("refusing: no HITL pass at runtime/hitl-pass.json");
  process.exit(2);
}
const hitl = JSON.parse(fs.readFileSync(hitlFile, "utf8"));
if (Date.now() - hitl.at > 45 * 60 * 1000) {
  console.error("refusing: HITL pass is older than 45 minutes");
  process.exit(2);
}

const headers = { authorization: `Bearer ${token}` };
const who = await (await fetch(`${base}/v1/company/whoami`, { headers })).json();
const weather = who.home_spaceport?.weather?.clearance;
console.log(`cash $${who.cash_usd} · weather ${weather} · tick ${who.tick}`);
if (weather !== "clear") {
  console.error(`refusing: weather is ${weather}`);
  process.exit(2);
}
if (who.cash_usd < 150000) {
  console.error("refusing: cash below $150k");
  process.exit(2);
}

const source = fs.readFileSync("ground/flight/onboard/ascent.py", "utf8");
const actions = [
  { kind: "spot_trade", node_id: "earth", commodity: "lox", delta_tonnes: 415.0 },
  { kind: "spot_trade", node_id: "earth", commodity: "lch4", delta_tonnes: 91.0 },
  { kind: "spot_trade", node_id: "earth", commodity: "lh2", delta_tonnes: 16.0 },
  { kind: "refuel_assembly", assembly_id: assembly, lox_tonnes: 414.1, lch4_tonnes: 90.2, lh2_tonnes: 15.8 },
  { kind: "upload_flight_software", name: "ascent_v1", phase: "ascent", source },
  { kind: "bind_flight_software", assembly_id: assembly, phase: "ascent", program_id: "ascent_v1" },
  { kind: "launch_transit", assembly_id: assembly, destination_node: "leo_return", launch_azimuth_deg: hitl.azimuth ?? 63.4, ...(kit ? { kits: [kit] } : {}) },
];

console.log(`launch plan: ${actions.length} actions, azimuth ${hitl.azimuth ?? 63.4}`);
if (!yes) {
  console.log("dry run; pass --yes to buy fuel and launch");
  process.exit(0);
}

const res = await fetch(`${base}/v1/company/actions`, {
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ idempotency_key: `launch-${Date.now()}`, actions }),
});
console.log(`HTTP ${res.status}`);
console.log((await res.text()).slice(0, 2000));
process.exit(res.ok ? 0 : 1);
