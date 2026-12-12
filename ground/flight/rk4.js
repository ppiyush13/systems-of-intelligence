// One-dimensional vertical flight twin. The server uses a 0.5 s polar RK4;
// this is the cheap local model for iterating without paying for HITL runs.

export const G0 = 9.80665;

export function derivatives(v, thrustN, massKg, cd = 0, areaM2 = 0, rho = 1.225) {
  const drag = 0.5 * rho * cd * areaM2 * v * Math.abs(v);
  return thrustN / massKg - G0 - drag / massKg;
}

export function step(h, v, dt, thrustN, massKg, cd = 0, areaM2 = 0) {
  const k1h = v;
  const k1v = derivatives(v, thrustN, massKg, cd, areaM2);
  const k2h = v + 0.5 * dt * k1v;
  const k2v = derivatives(v + 0.5 * dt * k1v, thrustN, massKg, cd, areaM2);
  const k3h = v + 0.5 * dt * k2v;
  const k3v = derivatives(v + 0.5 * dt * k2v, thrustN, massKg, cd, areaM2);
  const k4h = v + dt * k3v;
  const k4v = derivatives(v + dt * k3v, thrustN, massKg, cd, areaM2);
  const hNext = h + (dt / 6) * (k1h + 2 * k2h + 2 * k3h + k4h);
  const vNext = v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  return [hNext, vNext];
}

export function simulate({ seconds, dt = 0.5, thrustN = 0, massKg = 1000, cd = 0, areaM2 = 0 }) {
  let h = 0;
  let v = 0;
  let t = 0;
  while (t < seconds) {
    [h, v] = step(h, v, dt, thrustN, massKg, cd, areaM2);
    t += dt;
    if (h < 0) {
      return [0, 0];
    }
  }
  return [h, v];
}
