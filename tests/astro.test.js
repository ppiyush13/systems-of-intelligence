import test from "node:test";
import assert from "node:assert/strict";

import {
  hohmannTransfer,
  orbitalPeriod,
  positionEci,
  solveKepler,
} from "../ground/astro/kepler.js";
import {
  inclinationFromAzimuth,
  launchAzimuth,
  launchAzimuths,
} from "../ground/astro/launch.js";

test("LEO period is about 92 minutes", () => {
  const period = orbitalPeriod(6778137);
  assert.ok(period > 5400 && period < 5700, `period=${period}`);
});

test("Kepler equation solves", () => {
  const e = 0.1;
  const m = 1;
  const ecc = solveKepler(m, e);
  assert.ok(Math.abs(ecc - e * Math.sin(ecc) - m) < 1e-9);
});

test("position magnitude at perigee", () => {
  const a = 7000000;
  const e = 0.01;
  const [x, y, z] = positionEci(a, e, 0.5, 0, 0, 0);
  const r = Math.sqrt(x * x + y * y + z * z);
  assert.ok(Math.abs(r - a * (1 - e)) < 1);
});

test("azimuth round trip", () => {
  const az = launchAzimuth(28.57, 51.6);
  assert.ok(az > 44 && az < 46, `az=${az}`);
  assert.ok(Math.abs(inclinationFromAzimuth(28.57, az) - 51.6) < 1e-6);
});

test("two azimuth solutions sum to 180", () => {
  const [a, b] = launchAzimuths(28.57, 51.6);
  assert.ok(Math.abs(a + b - 180) < 1e-6);
});

test("unreachable inclination throws", () => {
  assert.throws(() => launchAzimuth(60, 10));
});

test("Hohmann LEO to GEO", () => {
  const result = hohmannTransfer(6678137, 42164137);
  assert.ok(result.tofHours > 5 && result.tofHours < 5.6);
  assert.ok(result.dv1Ms > 0 && result.dv2Ms > 0);
});
