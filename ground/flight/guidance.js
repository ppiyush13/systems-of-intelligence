// Guidance math for ascent and insertion. The onboard VM does not pre-compute
// any of this, so it belongs in your flight software.
import { MU_EARTH, R_EARTH } from "../astro/kepler.js";

const norm = (v) => Math.hypot(v[0], v[1], v[2]);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export function circularSpeed(radiusM, mu = MU_EARTH) {
  return Math.sqrt(mu / radiusM);
}

export function visVivaSpeed(radiusM, aM, mu = MU_EARTH) {
  return Math.sqrt(mu * (2 / radiusM - 1 / aM));
}

export function semiMajorAxis(rM, speedMs, mu = MU_EARTH) {
  return 1 / (2 / rM - (speedMs * speedMs) / mu);
}

export function eccentricity(rVec, vVec, mu = MU_EARTH) {
  const r = norm(rVec);
  const v2 = vVec[0] ** 2 + vVec[1] ** 2 + vVec[2] ** 2;
  const rv = rVec[0] * vVec[0] + rVec[1] * vVec[1] + rVec[2] * vVec[2];
  const factor = (v2 - mu / r) / mu;
  const h = cross(rVec, vVec);
  const h2 = h[0] ** 2 + h[1] ** 2 + h[2] ** 2;
  const ex = factor * rVec[0] - (rv / mu) * vVec[0];
  const ey = factor * rVec[1] - (rv / mu) * vVec[1];
  const ez = factor * rVec[2] - (rv / mu) * vVec[2];
  return { e: Math.hypot(ex, ey, ez), h, h2 };
}

export function periapsis(rVec, vVec, mu = MU_EARTH) {
  const r = norm(rVec);
  const speed = norm(vVec);
  const a = semiMajorAxis(r, speed, mu);
  const { e } = eccentricity(rVec, vVec, mu);
  return a * (1 - e);
}

/** Rough insertion test: near-circular and above the atmosphere. */
export function isInserted(rVec, vVec, { mu = MU_EARTH, minPeriapsisM = R_EARTH + 150000 } = {}) {
  const r = norm(rVec);
  const speed = norm(vVec);
  const { e } = eccentricity(rVec, vVec, mu);
  return e < 0.05 && periapsis(rVec, vVec, mu) >= minPeriapsisM && r > R_EARTH + 100000;
}

/** Engine cutoff: circular speed at the current radius. */
export function secoSpeed(radiusM, mu = MU_EARTH) {
  return circularSpeed(radiusM, mu);
}

/** Booster landing attitude stub: point retrograde. */
export function retrogradePitchDeg() {
  return -90;
}
