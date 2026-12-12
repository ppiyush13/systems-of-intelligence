import test from "node:test";
import assert from "node:assert/strict";

import {
  circularSpeed,
  eccentricity,
  isInserted,
  periapsis,
  retrogradePitchDeg,
} from "../ground/flight/guidance.js";

const R = 7000e3;
const VC = Math.sqrt(3.986004418e14 / R);

test("circular speed at 7000 km", () => {
  assert.ok(Math.abs(circularSpeed(R) - 7546) < 2);
});

test("circular state has near-zero eccentricity", () => {
  const { e } = eccentricity([R, 0, 0], [0, VC, 0]);
  assert.ok(e < 1e-9);
});

test("circular state is inserted", () => {
  assert.equal(isInserted([R, 0, 0], [0, VC, 0]), true);
});

test("radial state is not inserted", () => {
  assert.equal(isInserted([R, 0, 0], [1000, 0, 0]), false);
});

test("periapsis of circular orbit equals radius", () => {
  assert.ok(Math.abs(periapsis([R, 0, 0], [0, VC, 0]) - R) < 1);
});

test("booster landing points retrograde", () => {
  assert.equal(retrogradePitchDeg(), -90);
});
