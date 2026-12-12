// J2000 two-body propagation and simple transfer math.
// Scaffolding: enough for positions, periods, and Hohmann transfers. A real
// Lambert/porkchop solver plugs in behind these exports.

export const MU_EARTH = 3.986004418e14;
export const R_EARTH = 6378137.0;

export function orbitalPeriod(aM, mu = MU_EARTH) {
  return 2 * Math.PI * Math.sqrt(aM ** 3 / mu);
}

export function meanMotion(aM, mu = MU_EARTH) {
  return Math.sqrt(mu / aM ** 3);
}

export function solveKepler(meanAnomaly, eccentricity, tol = 1e-11, maxIter = 60) {
  const m = ((meanAnomaly % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const e = eccentricity;
  let ecc = e < 0.8 ? m : Math.PI;
  for (let i = 0; i < maxIter; i += 1) {
    const f = ecc - e * Math.sin(ecc) - m;
    const fp = 1 - e * Math.cos(ecc);
    const step = f / fp;
    ecc -= step;
    if (Math.abs(step) < tol) break;
  }
  return ecc;
}

export function trueAnomaly(eccAnom, eccentricity) {
  const e = eccentricity;
  return 2 * Math.atan2(
    Math.sqrt(1 + e) * Math.sin(eccAnom / 2),
    Math.sqrt(1 - e) * Math.cos(eccAnom / 2),
  );
}

export function positionEci(aM, eccentricity, incRad, raanRad, argpRad, eccAnom) {
  const nu = trueAnomaly(eccAnom, eccentricity);
  const r = aM * (1 - eccentricity * Math.cos(eccAnom));
  const u = argpRad + nu;
  const x = r * (Math.cos(raanRad) * Math.cos(u) - Math.sin(raanRad) * Math.sin(u) * Math.cos(incRad));
  const y = r * (Math.sin(raanRad) * Math.cos(u) + Math.cos(raanRad) * Math.sin(u) * Math.cos(incRad));
  const z = r * (Math.sin(u) * Math.sin(incRad));
  return [x, y, z];
}

export function stateAtTime(aM, e, incRad, raanRad, argpRad, meanAnomaly0, tS, mu = MU_EARTH) {
  const m = meanAnomaly0 + meanMotion(aM, mu) * tS;
  const ecc = solveKepler(m, e);
  return positionEci(aM, e, incRad, raanRad, argpRad, ecc);
}

// Perifocal (xp, yp) -> ECI rotation: R3(-raan) R1(-inc) R3(-argp).
function perifocalToEci(xp, yp, raanRad, incRad, argpRad) {
  const cO = Math.cos(raanRad);
  const sO = Math.sin(raanRad);
  const cI = Math.cos(incRad);
  const sI = Math.sin(incRad);
  const cW = Math.cos(argpRad);
  const sW = Math.sin(argpRad);
  return [
    (cO * cW - sO * sW * cI) * xp + (-cO * sW - sO * cW * cI) * yp,
    (sO * cW + cO * sW * cI) * xp + (-sO * sW + cO * cW * cI) * yp,
    sW * sI * xp + cW * sI * yp,
  ];
}

// Position and velocity in ECI. Same inputs as stateAtTime; r agrees with it.
export function stateVectorAtTime(elements, tS, mu = MU_EARTH) {
  const { aM, e = 0, incRad = 0, raanRad = 0, argpRad = 0, meanAnomaly0 = 0 } = elements;
  const ecc = solveKepler(meanAnomaly0 + meanMotion(aM, mu) * tS, e);
  const sqrtOneMinusE2 = Math.sqrt(1 - e * e);
  const rMag = aM * (1 - e * Math.cos(ecc));
  const xp = aM * (Math.cos(ecc) - e);
  const yp = aM * sqrtOneMinusE2 * Math.sin(ecc);
  const vScale = Math.sqrt(mu * aM) / rMag;
  const vxp = -vScale * Math.sin(ecc);
  const vyp = vScale * sqrtOneMinusE2 * Math.cos(ecc);
  return {
    r: perifocalToEci(xp, yp, raanRad, incRad, argpRad),
    v: perifocalToEci(vxp, vyp, raanRad, incRad, argpRad),
  };
}

export function hohmannTransfer(r1M, r2M, mu = MU_EARTH) {
  const a = 0.5 * (r1M + r2M);
  const tof = Math.PI * Math.sqrt(a ** 3 / mu);
  const dv1 = Math.sqrt(mu / r1M) * (Math.sqrt((2 * r2M) / (r1M + r2M)) - 1);
  const dv2 = Math.sqrt(mu / r2M) * (1 - Math.sqrt((2 * r1M) / (r1M + r2M)));
  return { aM: a, tofS: tof, tofHours: tof / 3600, dv1Ms: dv1, dv2Ms: dv2 };
}
