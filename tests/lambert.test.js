import test from "node:test";
import assert from "node:assert/strict";

import { lambert } from "../ground/astro/lambert.js";
import {
  MU_EARTH,
  hohmannTransfer,
  orbitalPeriod,
  stateAtTime,
  stateVectorAtTime,
} from "../ground/astro/kepler.js";
import { bestWindow, linspace, porkchop } from "../ground/astro/porkchop.js";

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

const ECC_ELEMENTS = {
  aM: 8000e3,
  e: 0.1,
  incRad: 0.5,
  raanRad: 1.0,
  argpRad: 0.7,
  meanAnomaly0: 0.4,
};

test("stateVectorAtTime position matches stateAtTime for an eccentric inclined orbit", () => {
  const t = 1234;
  const { r } = stateVectorAtTime(ECC_ELEMENTS, t);
  const ref = stateAtTime(
    ECC_ELEMENTS.aM,
    ECC_ELEMENTS.e,
    ECC_ELEMENTS.incRad,
    ECC_ELEMENTS.raanRad,
    ECC_ELEMENTS.argpRad,
    ECC_ELEMENTS.meanAnomaly0,
    t,
  );
  for (let k = 0; k < 3; k += 1) {
    assert.ok(Math.abs(r[k] - ref[k]) < 1e-6, `axis ${k}: ${r[k]} vs ${ref[k]}`);
  }
});

test("stateVectorAtTime circular orbit has speed sqrt(mu/r) and r.v = 0", () => {
  const r0 = 7000e3;
  const { r, v } = stateVectorAtTime({ aM: r0, incRad: 0.3, raanRad: 2.0, argpRad: 0.2, meanAnomaly0: 1.1 }, 500);
  const rMag = Math.hypot(...r);
  const vMag = Math.hypot(...v);
  assert.ok(Math.abs(rMag - r0) < 1e-3, `radius ${rMag}`);
  assert.ok(Math.abs(vMag - Math.sqrt(MU_EARTH / r0)) < 1e-6, `speed ${vMag}`);
  const rDotV = r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
  assert.ok(Math.abs(rDotV) / (rMag * vMag) < 1e-9, `r.v ${rDotV}`);
});

test("stateVectorAtTime eccentric orbit satisfies vis-viva energy", () => {
  const { aM } = ECC_ELEMENTS;
  const { r, v } = stateVectorAtTime(ECC_ELEMENTS, 3000);
  const rMag = Math.hypot(...r);
  const vSq = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
  const energy = vSq / 2 - MU_EARTH / rMag;
  const expected = -MU_EARTH / (2 * aM);
  assert.ok(Math.abs(energy - expected) / Math.abs(expected) < 1e-9, `energy ${energy} vs ${expected}`);
});

test("linspace includes both ends and handles count 1", () => {
  assert.deepEqual(linspace(2, 10, 1), [2]);
  const xs = linspace(0, 10, 5);
  assert.deepEqual(xs, [0, 2.5, 5, 7.5, 10]);
});

// Coplanar circular 7000 km -> 10000 km, shared by the porkchop tests below.
const R_DEP = 7000e3;
const R_ARR = 10000e3;
const DEP_ORBIT = { aM: R_DEP };
const ARR_ORBIT = { aM: R_ARR, meanAnomaly0: 0.3 };
const HOHMANN = hohmannTransfer(R_DEP, R_ARR);
const SYNODIC_S =
  1 / Math.abs(1 / orbitalPeriod(R_DEP) - 1 / orbitalPeriod(R_ARR));

function hohmannGrid(count) {
  return porkchop({
    departure: DEP_ORBIT,
    arrival: ARR_ORBIT,
    departTimesS: linspace(0, SYNODIC_S, count),
    tofsS: linspace(0.5 * HOHMANN.tofS, 1.5 * HOHMANN.tofS, count),
  });
}

test("porkchop grid shape, cell consistency, and minimum over feasible cells", () => {
  const grid = hohmannGrid(60);
  assert.equal(grid.cells.length, 60);
  for (const row of grid.cells) assert.equal(row.length, 60);

  let minSeen = Infinity;
  let feasible = 0;
  for (const row of grid.cells) {
    for (const c of row) {
      if (!c.feasible) continue;
      feasible += 1;
      minSeen = Math.min(minSeen, c.dvTotalMs);
      assert.equal(c.arriveS, c.departS + c.tofS);
      assert.equal(c.dvTotalMs, c.dv1Ms + c.dv2Ms);
    }
  }
  assert.equal(feasible, grid.feasibleCount);
  assert.ok(grid.best !== null);
  assert.equal(grid.best.dvTotalMs, minSeen);
  assert.equal(grid.cells[grid.best.i][grid.best.j].dvTotalMs, grid.best.dvTotalMs);
});

test("porkchop best approaches the Hohmann transfer", () => {
  const grid = hohmannGrid(60);
  const hohmannTotal = HOHMANN.dv1Ms + HOHMANN.dv2Ms;
  const { best } = grid;
  console.log(
    `hohmann total ${hohmannTotal.toFixed(3)} m/s, best ${best.dvTotalMs.toFixed(3)} m/s, ` +
      `hohmann tof ${HOHMANN.tofS.toFixed(1)} s, best tof ${best.tofS.toFixed(1)} s`,
  );
  assert.ok(best.dvTotalMs >= hohmannTotal - 1, `best ${best.dvTotalMs} below Hohmann ${hohmannTotal}`);
  assert.ok(best.dvTotalMs <= hohmannTotal * 1.03, `best ${best.dvTotalMs} over 3% of ${hohmannTotal}`);
  assert.ok(Math.abs(best.tofS - HOHMANN.tofS) <= 0.15 * HOHMANN.tofS, `best tof ${best.tofS}`);
});

test("porkchop cell v1 matches a direct Lambert solve", () => {
  const grid = hohmannGrid(60);
  const { best } = grid;
  const r1 = stateVectorAtTime(DEP_ORBIT, best.departS).r;
  const r2 = stateVectorAtTime(ARR_ORBIT, best.arriveS).r;
  const direct = lambert(r1, r2, best.tofS);
  for (let k = 0; k < 3; k += 1) {
    assert.ok(Math.abs(best.v1[k] - direct.v1[k]) < 1e-6, `v1 axis ${k}`);
  }
});

test("porkchop records 180-degree cells as infeasible without throwing", () => {
  const period = orbitalPeriod(R_DEP);
  const grid = porkchop({
    departure: { aM: R_DEP },
    arrival: { aM: R_DEP, meanAnomaly0: Math.PI },
    departTimesS: [0],
    tofsS: [period, 2000],
  });
  const cell = grid.cells[0][0];
  assert.equal(cell.feasible, false);
  assert.equal(typeof cell.reason, "string");
  assert.ok(cell.reason.length > 0);
});

test("porkchop with every cell infeasible returns best null and feasibleCount 0", () => {
  const period = orbitalPeriod(R_DEP);
  const grid = porkchop({
    departure: { aM: R_DEP },
    arrival: { aM: R_DEP, meanAnomaly0: Math.PI },
    departTimesS: [0],
    tofsS: [period, 2 * period],
  });
  assert.equal(grid.best, null);
  assert.equal(grid.feasibleCount, 0);
});

test("bestWindow respects the delta-v budget and sorts ascending", () => {
  const grid = hohmannGrid(60);
  const budget = grid.best.dvTotalMs * 1.05;
  const { best, withinBudget } = bestWindow(grid, { maxDvMs: budget });
  assert.ok(withinBudget.length > 0);
  for (const c of withinBudget) assert.ok(c.dvTotalMs <= budget);
  for (let k = 1; k < withinBudget.length; k += 1) {
    assert.ok(withinBudget[k - 1].dvTotalMs <= withinBudget[k].dvTotalMs);
  }
  assert.equal(best, withinBudget[0]);
  assert.equal(best.dvTotalMs, grid.best.dvTotalMs);

  const all = bestWindow(grid);
  assert.equal(all.withinBudget.length, grid.feasibleCount);
  assert.equal(all.best.dvTotalMs, grid.best.dvTotalMs);
});

test("bestWindow with a budget below the minimum returns null and an empty list", () => {
  const grid = hohmannGrid(20);
  const { best, withinBudget } = bestWindow(grid, { maxDvMs: 1 });
  assert.equal(best, null);
  assert.deepEqual(withinBudget, []);
});

test("porkchop rejects an empty tofsS", () => {
  assert.throws(() =>
    porkchop({ departure: DEP_ORBIT, arrival: ARR_ORBIT, departTimesS: [0], tofsS: [] }),
  );
});
