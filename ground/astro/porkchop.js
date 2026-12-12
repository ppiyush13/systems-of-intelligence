// Porkchop (launch-window) planner. For a grid of departure times and times of
// flight, solves Lambert between a departure orbit and an arrival orbit and
// reports the impulsive delta-v at each end. Infeasible cells are recorded,
// not thrown.
import { MU_EARTH, stateVectorAtTime } from "./kepler.js";
import { lambert, vector } from "./lambert.js";

function assertNonEmptyArray(value, name) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${name} must be a non-empty array`);
  }
}

export function linspace(start, stop, count) {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("count must be a positive integer");
  }
  if (count === 1) return [start];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    out.push(start + ((stop - start) * i) / (count - 1));
  }
  return out;
}

export function porkchop({
  departure,
  arrival,
  departTimesS,
  tofsS,
  mu = MU_EARTH,
  prograde = true,
}) {
  assertNonEmptyArray(departTimesS, "departTimesS");
  assertNonEmptyArray(tofsS, "tofsS");

  let best = null;
  let feasibleCount = 0;
  const cells = departTimesS.map((departS, i) => {
    const dep = stateVectorAtTime(departure, departS, mu);
    return tofsS.map((tofS, j) => {
      const arriveS = departS + tofS;
      try {
        const arr = stateVectorAtTime(arrival, arriveS, mu);
        const { v1, v2 } = lambert(dep.r, arr.r, tofS, { mu, prograde });
        const dv1Ms = vector.norm(vector.sub(v1, dep.v));
        const dv2Ms = vector.norm(vector.sub(arr.v, v2));
        const dvTotalMs = dv1Ms + dv2Ms;
        if (![dv1Ms, dv2Ms, dvTotalMs].every(Number.isFinite)) {
          throw new Error("non-finite delta-v");
        }
        const cell = { departS, tofS, arriveS, feasible: true, dv1Ms, dv2Ms, dvTotalMs, v1, v2 };
        feasibleCount += 1;
        if (best === null || dvTotalMs < best.dvTotalMs) {
          best = { ...cell, i, j };
        }
        return cell;
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        return { departS, tofS, arriveS, feasible: false, reason };
      }
    });
  });

  return { departTimesS, tofsS, cells, best, feasibleCount };
}

export function bestWindow(grid, { maxDvMs } = {}) {
  const withinBudget = grid.cells
    .flat()
    .filter((c) => c.feasible && (maxDvMs === undefined || c.dvTotalMs <= maxDvMs))
    .sort((a, b) => a.dvTotalMs - b.dvTotalMs);
  return { best: withinBudget[0] ?? null, withinBudget };
}
