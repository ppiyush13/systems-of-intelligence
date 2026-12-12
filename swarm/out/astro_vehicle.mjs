// Read-only sizing script (astro worker): vehicle optimizer, lunar ascent sim, mass driver, NEA scan.
import { lambert } from "../../ground/astro/lambert.js";
const G0 = 9.80665, MU_M = 4.9048695e12, RM = 1737.4e3;
const PROPS = { kerolox: { isp: 342, tf: 0.042 }, methalox: { isp: 378, tf: 0.048 }, hydrolox: { isp: 455, tf: 0.075 } };
const ispVac = (p, eps) => PROPS[p].isp * (0.91 + 0.13 * Math.min(1, Math.max(0, Math.log(eps / 8) / Math.log(15))));
const slLoss = (eps) => Math.min(0.72, 0.045 + 0.0072 * eps);
const dry = (p, mp, F, eps) => Math.max(0.6, mp * PROPS[p].tf + F / 1150 + 0.004 * (eps - 8) + 0.45);
const FRAME = 6.0, FAIRING = 3.0; // t ESTIMATE (frame_launcher 6.0 catalog; Starter fairing measured 1.5 t)
// dv budgets (m/s)
const DV = { leo: +process.env.DVLEO || 9600, tli_loi: 4050, land: 2000, asc: 1900, tei: 950 };
// stack: array of {p, mp, F, eps}; returns total dv with payload P (S1 uses blended Isp)
function stackDv(st, P, opts = {}) {
  let m = P + FRAME + (opts.noFairing ? 0 : FAIRING) + st.reduce((s, x) => s + x.mp + dry(x.p, x.mp, x.F, x.eps), 0);
  const m0 = m; let dv = 0; const parts = [];
  st.forEach((x, i) => {
    let isp = ispVac(x.p, x.eps); if (i === 0 && !opts.vac) isp *= 1 - 0.35 * slLoss(x.eps); // ESTIMATE: 35% of SL loss averaged over S1 burn
    const d = isp * G0 * Math.log(m / (m - x.mp)); dv += d; parts.push(d);
    m -= x.mp + dry(x.p, x.mp, x.F, x.eps); if (i === 0 && !opts.noFairing) m -= FAIRING;
  });
  return { dv, m0, parts };
}
function maxPayload(st, need, opts) { let lo = 0, hi = 2000; if (stackDv(st, 0, opts).dv < need) return -1;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (stackDv(st, mid, opts).dv >= need) lo = mid; else hi = mid; } return lo; }
function design(nSt, need, p1list = ["hydrolox", "methalox", "kerolox"]) {
  let best = null;
  for (const p1 of p1list) for (const eps1 of [12, 16, 20, 26]) for (const up of ["hydrolox", "methalox"]) {
    const st = [{ p: p1, mp: 650, F: 26000, eps: eps1 }];
    for (let i = 1; i < nSt; i++) st.push({ p: up, mp: 320, F: i === 1 ? 6000 : 700, eps: 120 });
    // iterate thrust sizing: liftoff SL TWR>=1.25, S2 TWR>=0.7 at ignition
    let P = maxPayload(st, need); if (P < 0) continue;
    for (let k = 0; k < 4; k++) {
      const r = stackDv(st, P); const etaSL = 1 - slLoss(eps1);
      st[0].F = Math.min(26000, 1.25 * r.m0 * G0 / etaSL);
      if (nSt > 1) { const m2 = r.m0 - 650 - dry(st[0].p, 650, st[0].F, eps1) - FAIRING; st[1].F = Math.min(12000, 0.7 * m2 * G0); }
      P = maxPayload(st, need);
    }
    const r = stackDv(st, P); const twr = st[0].F * (1 - slLoss(eps1)) / (r.m0 * G0);
    if (twr < 1.2) continue;
    if (!best || P > best.P) best = { P, st: JSON.parse(JSON.stringify(st)), m0: r.m0, twr, parts: r.parts };
  }
  return best;
}
const show = (tag, b) => { if (!b) return console.log(tag, "INFEASIBLE"); const dryTot = b.st.reduce((s, x) => s + dry(x.p, x.mp, x.F, x.eps), 0) + FRAME + FAIRING;
  console.log(`${tag}: payload ${b.P.toFixed(1)} t | liftoff ${b.m0.toFixed(0)} t TWR_SL ${b.twr.toFixed(2)} | dry ${dryTot.toFixed(0)} t | ` +
    b.st.map((x, i) => `S${i + 1} ${x.p} ${x.mp}t F${x.F.toFixed(0)}kN eps${x.eps} Isp${ispVac(x.p, x.eps).toFixed(0)} dry${dry(x.p, x.mp, x.F, x.eps).toFixed(1)} dv${b.parts[i].toFixed(0)}`).join(" ; ")); return dryTot; };
console.log(`dv budgets: LEO ${DV.leo}, LEO->LLO ${DV.tli_loi}, landing ${DV.land}`);
for (const n of [2, 3, 4]) {
  show(`[${n}-stage] to LEO      `, design(n, DV.leo));
  show(`[${n}-stage] to LLO      `, design(n, DV.leo + DV.tli_loi));
  show(`[${n}-stage] to Moon surf`, design(n, DV.leo + DV.tli_loi + DV.land));
}
show("[3-stage, methalox S1] Moon surf", design(3, DV.leo + DV.tli_loi + DV.land, ["methalox"]));
// --- LEO-refuelled upper stacks (vacuum, no fairing) ---
console.log("\n== LEO-refuelled stacks (vac Isp, eps120 hydrolox Isp " + ispVac("hydrolox", 120).toFixed(1) + ")");
const S3 = { p: "hydrolox", mp: 320, F: 700, eps: 120 }, S2 = { p: "hydrolox", mp: 320, F: 6000, eps: 120 };
for (const [tag, st] of [["S3 only (320 t)", [S3]], ["S2+S3 (640 t)", [S2, S3]]]) for (const [dn, need] of [["LLO", DV.tli_loi], ["Moon surface", DV.tli_loi + DV.land], ["surface+ascent to LLO (same P)", DV.tli_loi + DV.land + DV.asc]])
  console.log(`  ${tag} -> ${dn}: payload ${maxPayload(st, need, { vac: true, noFairing: true }).toFixed(1)} t`);
// Starter Lifter S2 measured: Isp 455.1, dry+frame 14.1 t, tank 110 t, thrust 1163 kN
console.log("\n== Starter Lifter S2 refuelled in LEO (MEASURED: Isp 455.1 s, S2 dry+frame 14.1 t, 110 t tank, 1163 kN)");
const ve = 455.1 * G0;
for (const [dn, need] of [["LLO", 4050], ["Moon surface", 6050], ["Moon surface (dv 6300)", 6300]]) {
  const R = Math.exp(need / ve); const P = 110 / (R - 1) - 14.1; console.log(`  full 110 t -> ${dn}: payload ${P.toFixed(1)} t`);
  for (const Pfix of [13.5, 20]) { const prop = (R - 1) * (14.1 + Pfix); console.log(`     P=${Pfix} t needs ${prop.toFixed(1)} t hydrolox in tank (tanker loads @25.2 t: ${Math.max(0, Math.ceil((prop - 11.7) / 25.2))})`); }
}
// --- lunar ascent sim: single burn, linear-tangent steering, criteria peri>=45 km, e<0.22 ---
function ascent(twr0, isp) {
  let best = null; const g0m = MU_M / RM ** 2;
  for (let tv = 2; tv <= 12; tv += 2) for (let a = 0.2; a <= 3; a += 0.1) for (let b = 0.0; b <= 0.02; b += 0.0005) {
    let r = RM, th = 0, vr = 0, vt = 4.62, m = 1, t = 0, dv = 0; const F = twr0 * g0m, mdot = F / (isp * G0), dt = 0.5; let ok = false;
    while (t < 900 && m > 0.3) {
      const pitch = t < tv ? Math.PI / 2 : Math.atan(Math.max(a - b * (t - tv), -0.3));
      const ar = F / m * Math.sin(pitch) - MU_M / r ** 2 + vt * vt / r, at = F / m * Math.cos(pitch) - vr * vt / r;
      vr += ar * dt; vt += at * dt; r += vr * dt; dv += F / m * dt; m -= mdot * dt; t += dt;
      if (r < RM) break;
      const E = 0.5 * (vr * vr + vt * vt) - MU_M / r, h = r * vt; if (E >= 0) break;
      const e = Math.sqrt(Math.max(0, 1 + 2 * E * h * h / MU_M ** 2)), sma = -MU_M / (2 * E), peri = sma * (1 - e) - RM, apo = sma * (1 + e) - RM;
      if (peri >= 45e3 && e < 0.22 && apo < 400e3) { ok = true; if (!best || dv < best.dv) best = { dv, t, peri, apo, tv, a, b }; break; }
    }
  }
  return best;
}
console.log("\n== Lunar ascent RK-lite sim (surface -> peri>=45 km orbit), dv incl. gravity loss");
for (const twr of [1.5, 2.5, 4]) { const r = ascent(twr, 455); if(r) console.log(`  lunar TWR0 ${twr}: dv ${r.dv.toFixed(0)} m/s, burn ${r.t}s, orbit ${(r.peri / 1e3).toFixed(0)}x${(r.apo / 1e3).toFixed(0)} km`); }
// --- mass driver ---
console.log("\n== mass_driver energy E_kWh = 0.5*m*1000*v^2/(3.6e6*0.62)");
const vsurf = Math.sqrt(MU_M * (2 / RM - 2 / (RM + RM + 100e3))), vc = Math.sqrt(MU_M / (RM + 100e3)), vesc = Math.sqrt(2 * MU_M / RM);
for (const [n, v] of [["LLO v_circ 1634", vc], ["surface->100km apo 1704", vsurf], ["v_circ@surface 1680", Math.sqrt(MU_M / RM)], ["escape 2376", vesc]])
  console.log(`  v=${v.toFixed(0)} (${n}): ${(0.5 * 1000 * v * v / (3.6e6 * 0.62)).toFixed(0)} kWh/t ; 7 t ${(7 * 0.5 * 1000 * v * v / (3.6e6 * 0.62)).toFixed(0)} kWh ; 25 t ${(25 * 0.5 * 1000 * v * v / (3.6e6 * 0.62)).toFixed(0)} kWh`);
console.log("  solar_array 120 kW x 8.64 h = 1036.8 kWh/tick lit; battery_bank 850 kWh; mass_driver own storage 320 kWh");
// --- NEA quick scan (heliocentric, Earth J2000 elements ASSUMED) ---
const AU = 1.495978707e11, MU_S = 1.32712440018e20, D2R = Math.PI / 180;
function rot(xp, yp, O, I, W) { const cO = Math.cos(O), sO = Math.sin(O), cI = Math.cos(I), sI = Math.sin(I), cW = Math.cos(W), sW = Math.sin(W);
  return [(cO * cW - sO * sW * cI) * xp + (-cO * sW - sO * cW * cI) * yp, (sO * cW + cO * sW * cI) * xp + (-sO * sW + cO * cW * cI) * yp, sW * sI * xp + cW * sI * yp]; }
function hstate(el, tH) { const n = 2 * Math.PI / (el.T * 3600); let M = el.M0 * D2R + 2 * Math.PI * tH / el.T, E = M; for (let i = 0; i < 50; i++) E -= (E - el.e * Math.sin(E) - M) / (1 - el.e * Math.cos(E));
  const a = el.a * AU, q = Math.sqrt(1 - el.e ** 2), rr = 1 - el.e * Math.cos(E);
  return { r: rot(a * (Math.cos(E) - el.e), a * q * Math.sin(E), el.O * D2R, el.i * D2R, el.w * D2R), v: rot(-a * n * Math.sin(E) / rr, a * n * q * Math.cos(E) / rr, el.O * D2R, el.i * D2R, el.w * D2R) }; }
const EARTH = { a: 1.00000261, e: 0.01671123, i: 0.0, O: 0, w: 102.93768, M0: 357.52689, T: 8766.0 };
const NEAS = { nea_kamooalewa: { a: 1.0012, e: 0.1045, i: 7.771, O: 66.51, w: 307.23, M0: 128.4, T: 8782 }, nea_apophis: { a: 0.9224, e: 0.1912, i: 3.331, O: 204.45, w: 126.4, M0: 215.5, T: 7771 },
  nea_bennu: { a: 1.1264, e: 0.2037, i: 6.035, O: 2.061, w: 66.223, M0: 101.7, T: 10488 }, nea_ryugu: { a: 1.1896, e: 0.1902, i: 5.884, O: 251.62, w: 211.43, M0: 312.8, T: 11376 } };
const nrm = (v) => Math.hypot(...v), sub = (a, b) => a.map((x, i) => x - b[i]);
const vcE = Math.sqrt(3.986004418e14 / 6778e3), veE = Math.SQRT2 * vcE;
console.log("\n== NEA one-way minimum (depart ticks 4200..7000 step 20, tof 60..500 d): LEO Oberth departure + rendezvous |vinf|");
for (const [id, el] of Object.entries(NEAS)) { let best = null;
  for (let tk = 4200; tk <= 7000; tk += 20) for (let tofD = 60; tofD <= 500; tofD += 10) { const d = hstate(EARTH, tk * 8.64), a = hstate(el, tk * 8.64 + tofD * 24); let s;
    try { s = lambert(d.r, a.r, tofD * 86400, { mu: MU_S, prograde: true }); } catch { continue; } if (!s || !isFinite(s.v1[0])) continue;
    const vi1 = nrm(sub(s.v1, d.v)), vi2 = nrm(sub(s.v2, a.v)); const dv1 = Math.sqrt(vi1 * vi1 + veE * veE) - vcE, tot = dv1 + vi2;
    if (!best || tot < best.tot) best = { tk, tofD, dv1, vi2, tot, arrive: tk + tofD * 24 / 8.64 }; }
  console.log(`  ${id}: depart tick ${best.tk} tof ${best.tofD} d (${(best.tofD * 24 / 8.64).toFixed(0)} ticks, arrive ${best.arrive.toFixed(0)}) dv_dep ${best.dv1.toFixed(0)} + rendezvous ${best.vi2.toFixed(0)} = ${best.tot.toFixed(0)} m/s`); }
