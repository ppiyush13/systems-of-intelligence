// leo_return -> target ring Lambert window scan (PHYSICS_SPEC s3: M = M0 + 2pi t/T, t = tick * 8.64 h).
// usage: node ground/astro/meo_window.mjs <start_tick> [n_ticks] [meo|geo]
import { lambert } from "./lambert.js";
const MU = 3.986004418e14, D2R = Math.PI / 180, TICK = 8.64;
const norm = (v) => Math.hypot(...v), sub = (a, b) => a.map((x, i) => x - b[i]);
function rot(xp, yp, O, I, W) {
  const cO=Math.cos(O), sO=Math.sin(O), cI=Math.cos(I), sI=Math.sin(I), cW=Math.cos(W), sW=Math.sin(W);
  return [(cO*cW-sO*sW*cI)*xp+(-cO*sW-sO*cW*cI)*yp, (sO*cW+cO*sW*cI)*xp+(-sO*sW+cO*cW*cI)*yp, sW*sI*xp+cW*sI*yp];
}
function state(el, tH) {
  const n = 2*Math.PI/(el.T*3600), M = el.M0*D2R + 2*Math.PI*tH/el.T, a = el.a*1000;
  return { r: rot(a*Math.cos(M), a*Math.sin(M), el.O*D2R, el.i*D2R, el.w*D2R), v: rot(-a*n*Math.sin(M), a*n*Math.cos(M), el.O*D2R, el.i*D2R, el.w*D2R) };
}
const LEO = { a: 6778, i: 51.64, O: 112, w: 40, M0: 180, T: 1.544 };
const TG = { meo: { a: 26578, i: 55, O: 45, w: 15, M0: 210, T: 11.967 }, geo: { a: 42164, i: 0.2, O: 0, w: 0, M0: 65, T: 23.934 } }[process.argv[4] ?? "meo"];
const t0 = +process.argv[2], n = +(process.argv[3] ?? 40), rows = [];
for (let tick = t0; tick < t0 + n; tick++) {
  const dep = state(LEO, tick * TICK); let best = null;
  for (let tof = 1.5; tof <= 16; tof += 0.05) for (const pro of [true, false]) {
    const arr = state(TG, tick * TICK + tof);
    let s; try { s = lambert(dep.r, arr.r, tof * 3600, { mu: MU, prograde: pro }); } catch { continue; }
    if (!s || !isFinite(s.v1[0])) continue;
    const tot = norm(sub(s.v1, dep.v)) + norm(sub(s.v2, arr.v));
    if (!best || tot < best.tot) best = { tick, tof: +tof.toFixed(2), tot: Math.round(tot) };
  }
  if (best) rows.push(best);
}
rows.sort((a, b) => a.tot - b.tot);
console.log("best:", JSON.stringify(rows.slice(0, 8)));
console.log("median dv:", rows[Math.floor(rows.length / 2)]?.tot, "worst:", rows.at(-1)?.tot);
const at = rows.find((r) => r.tick === t0); if (at) console.log("at start tick:", JSON.stringify(at));
