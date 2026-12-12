#!/usr/bin/env node
// Metered HITL flight stand for the starter lifter. Costs $2,000 per run.
// Usage: node factory/scripts/hitl-flight.mjs --yes [--seed N] [--azimuth DEG]
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const args = process.argv.slice(2);
const yes = args.includes("--yes");
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const base = process.env.SPACERACE_API_URL ?? "https://space-race.durableintel.com";
let token = process.env.SPACERACE_API_TOKEN;
if (!token) {
  token = execFileSync("security", [
    "find-generic-password", "-s", "spacerace-team", "-a", "Orbital Foundry", "-w",
  ]).toString().trim();
}

const source = fs.readFileSync("ground/flight/onboard/ascent.py", "utf8");
const body = {
  blueprint_id: "bp_starter_lifter_mk1",
  phase: "ascent",
  spaceport_id: "earth_baikonur",
  launch_azimuth_deg: Number(getArg("--azimuth", "63.4")),
  script: source,
};
const seed = getArg("--seed", null);
if (seed !== null) body.dispersion_seed = Number(seed);
const payload = getArg("--payload", null);
if (payload !== null) body.payload_mass_t = Number(payload);

console.log(`HITL ascent: ${body.blueprint_id} @ ${body.spaceport_id}, azimuth ${body.launch_azimuth_deg}`);
if (!yes) {
  console.log("dry run; pass --yes to spend $2,000");
  process.exit(0);
}

const res = await fetch(`${base}/v1/company/test-stand/flight`, {
  method: "POST",
  headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
  body: JSON.stringify(body),
});
const text = await res.text();
try {
  fs.mkdirSync("runtime", { recursive: true });
  fs.writeFileSync("runtime/hitl-last.json", text);
} catch {
  // ignore
}
console.log(`HTTP ${res.status}`);
console.log(text.slice(0, 4000));

let parsed = null;
try { parsed = JSON.parse(text); } catch { /* ignore */ }
if (res.ok && parsed && parsed.outcome === "success") {
  fs.mkdirSync("runtime", { recursive: true });
  fs.writeFileSync("runtime/hitl-pass.json", JSON.stringify({ at: Date.now(), seed, azimuth: body.launch_azimuth_deg, payload: body.payload_mass_t ?? 0 }));
} else {
  try { fs.unlinkSync("runtime/hitl-pass.json"); } catch { /* ignore */ }
}
process.exit(res.ok ? 0 : 1);
