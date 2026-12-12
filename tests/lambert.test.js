import test from "node:test";
import assert from "node:assert/strict";

import { lambert } from "../ground/astro/lambert.js";
import { MU_EARTH } from "../ground/astro/kepler.js";

test("90-degree circular transfer recovers circular velocity", () => {
  const r = 7000e3;
  const r1 = [r, 0, 0];
  const r2 = [0, r, 0];
  const period = 2 * Math.PI * Math.sqrt(r ** 3 / MU_EARTH);
  const { v1, v2 } = lambert(r1, r2, period / 4);

  const vc = Math.sqrt(MU_EARTH / r);
  assert.ok(Math.abs(v1[0]) < 1, `v1 radial ${v1[0]}`);
  assert.ok(Math.abs(v1[1] - vc) < 5, `v1 tangential ${v1[1]} vs ${vc}`);
  assert.ok(Math.abs(v2[0] + vc) < 5, `v2 x ${v2[0]}`);
  assert.ok(Math.abs(v2[1]) < 1, `v2 y ${v2[1]}`);
});

test("rejects degenerate 180-degree transfer", () => {
  assert.throws(() => lambert([7000e3, 0, 0], [-7000e3, 0, 0], 3000));
});
