// Lambert transfer solver (universal variables + bisection on z).
// Given two position vectors and a time of flight, returns the departure and
// arrival velocities. Coplanar 180-degree transfers are rejected.
import { MU_EARTH } from "./kepler.js";

const norm = (v) => Math.hypot(v[0], v[1], v[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

function stumpffC(z) {
  if (z > 1e-9) {
    const s = Math.sqrt(z);
    return (1 - Math.cos(s)) / z;
  }
  if (z < -1e-9) {
    const s = Math.sqrt(-z);
    return (Math.cosh(s) - 1) / -z;
  }
  return 0.5;
}

function stumpffS(z) {
  if (z > 1e-9) {
    const s = Math.sqrt(z);
    return (s - Math.sin(s)) / (s * s * s);
  }
  if (z < -1e-9) {
    const s = Math.sqrt(-z);
    return (Math.sinh(s) - s) / (s * s * s);
  }
  return 1 / 6;
}

export function lambert(r1, r2, tofS, { mu = MU_EARTH, prograde = true } = {}) {
  if (!(tofS > 0)) throw new Error("time of flight must be positive");

  const r1m = norm(r1);
  const r2m = norm(r2);
  const cosDnu = Math.max(-1, Math.min(1, dot(r1, r2) / (r1m * r2m)));
  let dnu = Math.acos(cosDnu);
  if (dnu < 1e-6 || Math.abs(dnu - Math.PI) < 1e-6) {
    throw new Error("degenerate transfer geometry");
  }
  const zAxis = cross(r1, r2)[2];
  if (prograde ? zAxis < 0 : zAxis >= 0) dnu = 2 * Math.PI - dnu;

  const sinDnu = Math.sin(dnu);
  const A = sinDnu * Math.sqrt((r1m * r2m) / (1 - Math.cos(dnu)));
  const sqrtMu = Math.sqrt(mu);

  const F = (z) => {
    const C = stumpffC(z);
    const S = stumpffS(z);
    const y = r1m + r2m + (A * (z * S - 1)) / Math.sqrt(C);
    if (y < 0) return Number.NaN;
    return (y / C) ** 1.5 * S + A * Math.sqrt(y) - sqrtMu * tofS;
  };

  let low = null;
  let high = null;
  let prevZ = null;
  let prevF = null;
  const step = 0.05;
  for (let zz = -4 * Math.PI * Math.PI; zz <= 4 * Math.PI * Math.PI; zz += step) {
    const value = F(zz);
    if (Number.isNaN(value)) {
      prevZ = null;
      prevF = null;
      continue;
    }
    if (prevF !== null && prevF <= 0 && value >= 0) {
      low = prevZ;
      high = zz;
      break;
    }
    prevZ = zz;
    prevF = value;
  }
  if (low === null) {
    throw new Error("no bracketed Lambert solution");
  }

  let z = 0;
  let y = 0;
  for (let i = 0; i < 200; i += 1) {
    z = 0.5 * (low + high);
    const C = stumpffC(z);
    const S = stumpffS(z);
    y = r1m + r2m + (A * (z * S - 1)) / Math.sqrt(C);
    const value = (y / C) ** 1.5 * S + A * Math.sqrt(y) - sqrtMu * tofS;
    if (Math.abs(value) < 1e-9) break;
    if (value < 0) low = z;
    else high = z;
  }

  const f = 1 - y / r1m;
  const g = A * Math.sqrt(y / mu);
  const gdot = 1 - y / r2m;
  const v1 = scale(sub(r2, scale(r1, f)), 1 / g);
  const v2 = scale(sub(scale(r2, gdot), r1), 1 / g);
  return { v1, v2, v1Magnitude: norm(v1), v2Magnitude: norm(v2) };
}

export const vector = { norm, dot, cross, sub, scale };
