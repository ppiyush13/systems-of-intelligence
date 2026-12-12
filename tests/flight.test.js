import test from "node:test";
import assert from "node:assert/strict";

import { simulate, step } from "../ground/flight/rk4.js";

test("free fall stays on the ground", () => {
  const [h, v] = simulate({ seconds: 2, dt: 0.5 });
  assert.equal(h, 0);
  assert.equal(v, 0);
});

test("thrust lifts", () => {
  const [h, v] = simulate({ seconds: 1, dt: 0.5, thrustN: 20000, massKg: 1000 });
  assert.ok(h > 0);
  assert.ok(v > 0);
});

test("one step with no thrust moves down", () => {
  const [h, v] = step(0, 0, 0.01, 0, 1000);
  assert.ok(h < 0 && h > -0.001);
  assert.ok(v < 0);
});
