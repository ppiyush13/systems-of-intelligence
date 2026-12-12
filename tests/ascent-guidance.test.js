import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

import { lint } from "../tools/lint-vm.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const ascentPath = join(root, "ground/flight/onboard/ascent.py");
const src = readFileSync(ascentPath, "utf8");

// Earth constants used by every case unless a case says otherwise.
const MU = 3.986004418e14;
const R = 6371000;
const MIN_THR = 0.32;
const QLIM = 52000;
const NENG = 9;

const RETURN_KEYS = ["throttle", "pitch_deg", "stage_sep", "fairing_jettison", "active_engines"];
const TELEM_READS = [
  "alt_m", "r_m", "body_radius_m", "body_mu_m3_s2",
  "v_radial_ms", "v_tangential_ms", "stage_fuel_t", "min_throttle",
  "target_alt_m", "stage_idx", "fairing_attached", "dyn_pressure_pa",
  "max_q_limit_pa", "engine_count",
];

// Telem fields that every case shares. Cases override what they need.
const BASE = {
  body_radius_m: R,
  body_mu_m3_s2: MU,
  min_throttle: MIN_THR,
  target_alt_m: 220000,
  stage_idx: 0,
  fairing_attached: false,
  dyn_pressure_pa: 0,
  max_q_limit_pa: QLIM,
  engine_count: NENG,
};

// Orbit state at periapsis for a bound orbit with the given peri and apo
// altitudes (metres above the surface). vr = 0 at periapsis.
function orbit(periM, apoM) {
  const rp = R + periM;
  const ra = R + apoM;
  const a = (rp + ra) / 2;
  const vt = Math.sqrt(MU * (2 / rp - 1 / a));
  return { alt: periM, r: rp, vr: 0, vt };
}

// Orbit state at periapsis for a given periapsis altitude and eccentricity.
function orbitEcc(periM, ecc) {
  const rp = R + periM;
  const ra = (rp * (1 + ecc)) / (1 - ecc);
  return orbit(periM, ra - R);
}

// Telem dict for a state, fuel, and optional overrides.
function telemAt(s, fuel, extra = {}) {
  const telem = {
    ...BASE,
    alt_m: s.alt,
    r_m: s.r,
    v_radial_ms: s.vr,
    v_tangential_ms: s.vt,
    stage_fuel_t: fuel,
    ...extra,
  };
  assert.deepEqual(Object.keys(telem).sort(), [...TELEM_READS].sort());
  return telem;
}

// Suborbital state used by staging and fairing cases: periapsis underground
// at 80 km, bound, never in orbit.
const SUBORBITAL_80 = { alt: 80000, r: R + 80000, vr: 800, vt: 3000 };
// Max-Q state from the brief: alt 12 km, bound, not in orbit.
const MAXQ_STATE = { alt: 12000, r: R + 12000, vr: 300, vt: 800 };

// Expected max-Q throttle and engine count, from the rules as written.
function maxQExpect(ratio, minThr, nTotal) {
  const fmin = minThr / nTotal;
  let f;
  if (ratio <= 0.7) f = 1.0;
  else if (ratio >= 0.95) f = fmin;
  else f = 1.0 - ((ratio - 0.7) / 0.25) * (1.0 - fmin);
  if (f >= minThr) return { throttle: f, active: nTotal };
  let n = Math.trunc((f * nTotal) / minThr);
  n = Math.min(Math.max(n, 1), nTotal);
  const thr = Math.min(Math.max((f * nTotal) / n, minThr), 1.0);
  return { throttle: thr, active: n };
}

const PY_SEQ = [
  "import json, sys",
  "path = sys.argv[1]",
  "ns = {}",
  "with open(path) as f:",
  "    exec(compile(f.read(), path, 'exec'), ns)",
  "cases = json.loads(sys.stdin.read())",
  "out = {}",
  "for name, seq in cases.items():",
  "    mem = {}",
  "    out[name] = [ns['step'](telem, mem) for telem in seq]",
  "print(json.dumps(out))",
].join("\n");

// Checks every output shape rule from the brief.
function checkInvariants(res, telem) {
  assert.deepEqual(Object.keys(res).sort(), [...RETURN_KEYS].sort());
  assert.ok(res.throttle === 0 || (res.throttle >= MIN_THR && res.throttle <= 1.0),
    `throttle out of range: ${res.throttle}`);
  assert.ok(res.pitch_deg >= -90 && res.pitch_deg <= 90, `pitch out of range: ${res.pitch_deg}`);
  assert.equal(typeof res.stage_sep, "boolean");
  assert.equal(typeof res.fairing_jettison, "boolean");
  assert.ok(Number.isInteger(res.active_engines), `active_engines not an integer: ${res.active_engines}`);
  assert.ok(
    res.active_engines >= 1 && res.active_engines <= Math.max(1, Math.round(telem.engine_count)),
    `active_engines out of range: ${res.active_engines}`,
  );
}

// Runs one sequence of telem dicts against one shared mem. Returns the list of
// outputs, or null after t.skip when python3 is not installed. Every output is
// checked against the shape invariants.
function runSeq(t, telems) {
  const name = "case";
  const res = spawnSync("python3", ["-I", "-c", PY_SEQ, ascentPath], {
    input: JSON.stringify({ [name]: telems }),
    encoding: "utf8",
  });
  if (res.error && res.error.code === "ENOENT") {
    t.skip("python3 not available");
    return null;
  }
  assert.equal(res.error, undefined, String(res.error));
  assert.equal(res.status, 0, res.stderr);
  const outs = JSON.parse(res.stdout)[name];
  assert.equal(outs.length, telems.length);
  outs.forEach((o, i) => checkInvariants(o, telems[i]));
  return outs;
}

// Single step, convenience wrapper.
function runOne(t, telem) {
  const outs = runSeq(t, [telem]);
  return outs === null ? null : outs[0];
}

// Bound-orbit cutoff ----------------------------------------------------------

test("cutoff: circular 220 km with target 220 km is cut off", (t) => {
  const out = runOne(t, telemAt(orbit(220000, 220000), 100));
  if (out === null) return;
  assert.equal(out.throttle, 0.0);
  assert.equal(out.stage_sep, false);
});

test("cutoff: periapsis 149 km is not enough, periapsis 151 km is", (t) => {
  const low = runOne(t, telemAt(orbit(149000, 300000), 100));
  if (low === null) return;
  assert.ok(low.throttle > 0, `expected thrust at peri 149 km, got ${low.throttle}`);
  const high = runOne(t, telemAt(orbit(151000, 300000), 100));
  assert.equal(high.throttle, 0.0);
  assert.equal(high.stage_sep, false);
});

test("cutoff: eccentricity 0.25 at peri 200 km is not cut off", (t) => {
  const out = runOne(t, telemAt(orbitEcc(200000, 0.25), 100, { target_alt_m: 2000000 }));
  if (out === null) return;
  assert.ok(out.throttle > 0, `expected thrust at ecc 0.25, got ${out.throttle}`);
});

test("cutoff: eccentricity 0.10 at peri 200 km is cut off", (t) => {
  const out = runOne(t, telemAt(orbitEcc(200000, 0.10), 100, { target_alt_m: 2000000 }));
  if (out === null) return;
  assert.equal(out.throttle, 0.0);
  assert.equal(out.stage_sep, false);
});

test("cutoff: apoapsis 900 km is not cut off with target 220 km (limit 880 km)", (t) => {
  const out = runOne(t, telemAt(orbit(200000, 900000), 100, { target_alt_m: 220000 }));
  if (out === null) return;
  assert.ok(out.throttle > 0, `expected thrust at apo 900 km, got ${out.throttle}`);
});

test("cutoff: apoapsis 850 km is cut off with target 220 km (limit 880 km)", (t) => {
  const out = runOne(t, telemAt(orbit(200000, 850000), 100, { target_alt_m: 220000 }));
  if (out === null) return;
  assert.equal(out.throttle, 0.0);
  assert.equal(out.stage_sep, false);
});

test("cutoff: target_alt_m is read; target 300 km raises the apoapsis limit", (t) => {
  const s = orbit(200000, 900000);
  const outs = runSeq(t, [
    telemAt(s, 100, { target_alt_m: 220000 }),
    telemAt(s, 100, { target_alt_m: 300000 }),
  ]);
  if (outs === null) return;
  assert.ok(outs[0].throttle > 0, "target 220 km should not cut off at apo 900 km");
  assert.equal(outs[1].throttle, 0.0, "target 300 km (limit 1200 km) should cut off at apo 900 km");
});

test("cutoff: target below 145 km uses the 145 km insert altitude (limit 580 km)", (t) => {
  const outs = runSeq(t, [
    telemAt(orbit(200000, 570000), 100, { target_alt_m: 100000 }),
    telemAt(orbit(200000, 590000), 100, { target_alt_m: 100000 }),
  ]);
  if (outs === null) return;
  assert.equal(outs[0].throttle, 0.0, "apo 570 km should cut off under the 580 km limit");
  assert.ok(outs[1].throttle > 0, "apo 590 km should not cut off under the 580 km limit");
});

test("cutoff: unbound state at 220 km is not cut off", (t) => {
  const s = { alt: 220000, r: R + 220000, vr: 0, vt: 12000 };
  const out = runOne(t, telemAt(s, 100));
  if (out === null) return;
  assert.ok(out.throttle > 0, `expected thrust on escape trajectory, got ${out.throttle}`);
  assert.equal(out.pitch_deg, 0.0);
});

test("cutoff: in a valid orbit with empty stage, throttle 0 and no stage_sep", (t) => {
  const out = runOne(t, telemAt(orbit(220000, 220000), 0));
  if (out === null) return;
  assert.equal(out.throttle, 0.0);
  assert.equal(out.stage_sep, false);
});

// Pitch program --------------------------------------------------------------

test("pitch: 90 degrees at the pad", (t) => {
  const out = runOne(t, telemAt({ alt: 0, r: R, vr: 0, vt: 400 }, 300));
  if (out === null) return;
  assert.equal(out.pitch_deg, 90.0);
});

test("pitch: at 20 km the linear program gives 90 - (20/40)*60", (t) => {
  const out = runOne(t, telemAt({ alt: 20000, r: R + 20000, vr: 500, vt: 1500 }, 100));
  if (out === null) return;
  assert.equal(out.pitch_deg, 90 - (20000 / 40000) * 60);
});

test("pitch: suborbital at 60 km with apoapsis below target gives 30 degrees", (t) => {
  const out = runOne(t, telemAt(orbit(60000, 150000), 100));
  if (out === null) return;
  assert.equal(out.pitch_deg, 30.0);
});

test("pitch: bound with apoapsis above target but low periapsis gives 0 degrees", (t) => {
  const out = runOne(t, telemAt(orbit(100000, 300000), 100, { target_alt_m: 220000 }));
  if (out === null) return;
  assert.equal(out.pitch_deg, 0.0);
});

// Staging with shared mem ------------------------------------------------------

test("staging: empty stage at one index commands stage_sep twice, then coasts", (t) => {
  const s = orbit(80000, 150000);
  const outs = runSeq(t, [telemAt(s, 0), telemAt(s, 0), telemAt(s, 0)]);
  if (outs === null) return;
  assert.deepEqual(outs.map((o) => o.stage_sep), [true, true, false]);
  assert.deepEqual(outs.map((o) => o.throttle), [0, 0, 0]);
});

test("staging: sequence across two stage indices resets the separation count", (t) => {
  const s = SUBORBITAL_80;
  const outs = runSeq(t, [
    telemAt(s, 0, { stage_idx: 0 }),
    telemAt(s, 50, { stage_idx: 1 }),
    telemAt(s, 0, { stage_idx: 1 }),
    telemAt(s, 0, { stage_idx: 1 }),
    telemAt(s, 0, { stage_idx: 1 }),
    telemAt(s, 0, { stage_idx: 1 }),
  ]);
  if (outs === null) return;
  assert.deepEqual(outs.map((o) => o.stage_sep), [true, false, true, true, false, false]);
  assert.ok(outs[1].throttle > 0, "stage 1 with fuel should thrust");
  assert.equal(outs[0].throttle, 0.0);
  assert.equal(outs[2].throttle, 0.0);
});

test("staging: stage_sep is never commanded while fuel is above zero", (t) => {
  const outs = runSeq(t, [
    telemAt(SUBORBITAL_80, 100, { stage_idx: 0 }),
    telemAt(SUBORBITAL_80, 100, { stage_idx: 0 }),
    telemAt(SUBORBITAL_80, 5, { stage_idx: 1 }),
    telemAt(SUBORBITAL_80, 0.5, { stage_idx: 1 }),
    telemAt(orbit(220000, 220000), 100, { stage_idx: 1 }),
  ]);
  if (outs === null) return;
  assert.deepEqual(outs.map((o) => o.stage_sep), [false, false, false, false, false]);
});

// Fairing jettison -------------------------------------------------------------

test("fairing: attached at 80 km does not jettison", (t) => {
  const out = runOne(t, telemAt(SUBORBITAL_80, 100, { fairing_attached: true }));
  if (out === null) return;
  assert.equal(out.fairing_jettison, false);
});

test("fairing: attached at 120 km with zero q jettisons", (t) => {
  const s = { alt: 120000, r: R + 120000, vr: 800, vt: 3000 };
  const out = runOne(t, telemAt(s, 100, { fairing_attached: true, dyn_pressure_pa: 0 }));
  if (out === null) return;
  assert.equal(out.fairing_jettison, true);
});

test("fairing: attached at 120 km with q 500 Pa does not jettison", (t) => {
  const s = { alt: 120000, r: R + 120000, vr: 800, vt: 3000 };
  const out = runOne(t, telemAt(s, 100, { fairing_attached: true, dyn_pressure_pa: 500 }));
  if (out === null) return;
  assert.equal(out.fairing_jettison, false);
});

test("fairing: not attached at 120 km does not jettison", (t) => {
  const s = { alt: 120000, r: R + 120000, vr: 800, vt: 3000 };
  const out = runOne(t, telemAt(s, 100, { fairing_attached: false, dyn_pressure_pa: 0 }));
  if (out === null) return;
  assert.equal(out.fairing_jettison, false);
});

// Max-Q throttling and active engines -----------------------------------------

test("max-Q: q at 50% of the limit gives full throttle on all engines", (t) => {
  const out = runOne(t, telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 0.5 * QLIM }));
  if (out === null) return;
  assert.equal(out.throttle, 1.0);
  assert.equal(out.active_engines, 9);
});

test("max-Q: q at 82.5% of the limit throttles all engines to the formula value", (t) => {
  const ratio = (0.825 * QLIM) / QLIM;
  const want = maxQExpect(ratio, MIN_THR, NENG);
  const out = runOne(t, telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 0.825 * QLIM }));
  if (out === null) return;
  assert.equal(out.active_engines, 9);
  assert.ok(Math.abs(out.throttle - want.throttle) < 1e-9,
    `throttle ${out.throttle} vs formula ${want.throttle}`);
  assert.ok(out.throttle < 1 && out.throttle >= MIN_THR);
});

test("max-Q: q at 95% and 120% of the limit drop to one engine at the floor", (t) => {
  const outs = runSeq(t, [
    telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 0.95 * QLIM }),
    telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 1.2 * QLIM }),
  ]);
  if (outs === null) return;
  for (const o of outs) {
    assert.equal(o.active_engines, 1);
    assert.ok(Math.abs(o.throttle - MIN_THR) < 1e-9, `throttle ${o.throttle}`);
  }
});

test("max-Q: ratio 0.90 keeps several engines with the formula throttle, less thrust than 82.5%", (t) => {
  const qL = 0.825 * QLIM;
  const qN = 0.90 * QLIM;
  const wantL = maxQExpect(qL / QLIM, MIN_THR, NENG);
  const wantN = maxQExpect(qN / QLIM, MIN_THR, NENG);
  const outs = runSeq(t, [
    telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: qL }),
    telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: qN }),
  ]);
  if (outs === null) return;
  const [l, n] = outs;
  assert.equal(n.active_engines, wantN.active);
  assert.ok(n.active_engines > 1 && n.active_engines < NENG, `active ${n.active_engines}`);
  assert.ok(Math.abs(n.throttle - wantN.throttle) < 1e-9, `throttle ${n.throttle} vs ${wantN.throttle}`);
  assert.ok(n.throttle >= MIN_THR && n.throttle <= 1.0);
  const effN = (n.throttle * n.active_engines) / NENG;
  const effL = (l.throttle * l.active_engines) / NENG;
  assert.ok(effN <= 1.0);
  assert.ok(effN < effL, `effective thrust did not drop: ${effN} vs ${effL}`);
});

test("max-Q: one engine total, q at 120% of the limit gives 1 engine at the floor", (t) => {
  const out = runOne(t, telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 1.2 * QLIM, engine_count: 1 }));
  if (out === null) return;
  assert.equal(out.active_engines, 1);
  assert.ok(Math.abs(out.throttle - MIN_THR) < 1e-9, `throttle ${out.throttle}`);
});

test("max-Q: engine_count 0.0 is treated as one engine", (t) => {
  const out = runOne(t, telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 1.2 * QLIM, engine_count: 0.0 }));
  if (out === null) return;
  assert.equal(out.active_engines, 1);
});

test("max-Q: max_q_limit_pa of 0 disables throttling (full throttle)", (t) => {
  const out = runOne(t, telemAt(MAXQ_STATE, 100, { dyn_pressure_pa: 60000, max_q_limit_pa: 0 }));
  if (out === null) return;
  assert.equal(out.throttle, 1.0);
  assert.equal(out.active_engines, 9);
});

// Lint and source hygiene ------------------------------------------------------

test("ascent.py passes the VM lint", () => {
  assert.deepEqual(lint(src, "step"), []);
});

test("ascent.py has no import, no ' is ', and stays under 24576 bytes", () => {
  assert.ok(!src.includes("import"), "import found");
  assert.ok(!src.includes(" is "), "' is ' found");
  assert.ok(Buffer.byteLength(src, "utf8") < 24576, "source too large for the VM");
});
