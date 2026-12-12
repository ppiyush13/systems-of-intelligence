// Read-only planning script (astro worker). Earth-Moon porkchop per PHYSICS_SPEC s3.
import { lambert } from "../../ground/astro/lambert.js";
const MU_E = 3.986004418e14, MU_M = 4.9048695e12, D2R = Math.PI / 180;
const norm = (v) => Math.hypot(...v), sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function rot(xp, yp, O, I, W) {
  const cO=Math.cos(O), sO=Math.sin(O), cI=Math.cos(I), sI=Math.sin(I), cW=Math.cos(W), sW=Math.sin(W);
  return [(cO*cW-sO*sW*cI)*xp+(-cO*sW-sO*cW*cI)*yp, (sO*cW+cO*sW*cI)*xp+(-sO*sW+cO*cW*cI)*yp, sW*sI*xp+cW*sI*yp];
}
// spec: M = M0 + 2pi t/T (catalog period), circular enough to treat E=M (e<=0.002)
function state(el, tH) {
  const n = 2*Math.PI/(el.T*3600), M = el.M0*D2R + 2*Math.PI*tH/el.T, a = el.a*1000;
  return { r: rot(a*Math.cos(M), a*Math.sin(M), el.O*D2R, el.i*D2R, el.w*D2R),
           v: rot(-a*n*Math.sin(M), a*n*Math.cos(M), el.O*D2R, el.i*D2R, el.w*D2R) };
}
const LEO = { a: 6778, i: 51.64, O: 112, w: 40, M0: 180, T: 1.544 };
const MOON = { a: 384400, i: 5.145, O: 125.08, w: 318.15, M0: 135.27, T: 655.728 }; // = gateway/eml4 elements, a=384400
const GW = { ...MOON, a: 326400 };
const rLLO = 1837.4e3, vcL = Math.sqrt(MU_M/rLLO), veL = Math.SQRT2*vcL;
const capLLO = (vinf) => Math.sqrt(vinf*vinf + veL*veL) - vcL;
const TICK = 8.64;
function scan(target, t0, t1, mode) {
  const rows = [];
  for (let tick = t0; tick <= t1; tick++) {
    const dep = state(LEO, tick*TICK); let best = null;
    for (let tof = 30; tof <= 200; tof += 0.25) for (const pro of [true, false]) {
      const arr = state(target, tick*TICK + tof);
      let s; try { s = lambert(dep.r, arr.r, tof*3600, { mu: MU_E, prograde: pro }); } catch { continue; }
      if (!s || !isFinite(s.v1[0])) continue;
      const dv1 = norm(sub(s.v1, dep.v)), vinf = norm(sub(s.v2, arr.v));
      const dv2 = mode === "llo" ? capLLO(vinf) : vinf;
      const tot = dv1 + dv2;
      if (!best || tot < best.tot) best = { tick, tof, dv1, dv2, vinf, tot };
    }
    if (best) rows.push(best);
  }
  return rows;
}
const T0 = +process.argv[2] || 4100, T1 = T0 + 160;
for (const [name, tgt, mode] of [["llo_depot", MOON, "llo"], ["lunar_gateway", GW, "gw"]]) {
  const rows = scan(tgt, T0, T1, mode);
  const sorted = [...rows].sort((a, b) => a.tot - b.tot);
  const q = (p) => sorted[Math.floor(p*(sorted.length-1))].tot;
  console.log(`\n== leo_return -> ${name}: ticks ${T0}..${T1}, model M1 (3D Lambert from node state, dv1=|v1-v_leo|)`);
  console.log(`best/10%/median/90%/worst total dv m/s: ${[0,0.1,0.5,0.9,1].map(p=>q(p).toFixed(0)).join(" / ")}`);
  console.log("top 12:"); for (const r of sorted.slice(0, 12)) console.log(`  tick ${r.tick} tof ${r.tof.toFixed(2)}h dv1 ${r.dv1.toFixed(0)} dv2 ${r.dv2.toFixed(0)} (vinf ${r.vinf.toFixed(0)}) total ${r.tot.toFixed(0)}`);
  const lim = sorted[0].tot + 150; const good = rows.filter(r => r.tot <= lim).map(r => r.tick);
  console.log(`ticks within +150 m/s of best (${good.length}): ${good.join(",")}`);
  const lim2 = 4300; console.log(`ticks with total <= ${lim2}: ${rows.filter(r=>r.tot<=lim2).length} of ${rows.length}`);
}
// plane geometry
const hL = rot(0,0,0,0,0); const nrm = (el)=>{const O=el.O*D2R,I=el.i*D2R;return [Math.sin(O)*Math.sin(I),-Math.cos(O)*Math.sin(I),Math.cos(I)];};
console.log("\nrelative inclination LEO plane vs Moon plane deg:", (Math.acos(dot(nrm(LEO), nrm(MOON)))/D2R).toFixed(2));
// Moon crossing of LEO plane
let prev=null; const cross=[]; for (let tk=T0; tk<=T1+20; tk+=0.05){const s=dot(state(MOON,tk*TICK).r,nrm(LEO)); if(prev!==null&&Math.sign(s)!==Math.sign(prev)) cross.push(tk.toFixed(1)); prev=s;}
console.log("Moon crosses leo_return plane at ticks:", cross.join(", "));
// ideal coplanar references
const hoh=(r1,r2,mu)=>{const a=(r1+r2)/2;return{dv1:Math.sqrt(mu/r1)*(Math.sqrt(2*r2/(r1+r2))-1),va:Math.sqrt(mu*(2/r2-1/a)),tof:Math.PI*Math.sqrt(a**3/mu)/3600};};
const h1=hoh(6778e3,384400e3,MU_E), vm=2*Math.PI*384400e3/(655.728*3600);
console.log(`ideal Hohmann LEO->Moon: TLI ${h1.dv1.toFixed(0)} tof ${h1.tof.toFixed(1)}h, vinf ${(vm-h1.va).toFixed(0)}, LOI ${capLLO(vm-h1.va).toFixed(0)}, total ${(h1.dv1+capLLO(vm-h1.va)).toFixed(0)}`);
const h2=hoh(6778e3,326400e3,MU_E), vg=2*Math.PI*326400e3/(655.728*3600);
console.log(`ideal Hohmann LEO->gateway: TLI ${h2.dv1.toFixed(0)} tof ${h2.tof.toFixed(1)}h, arrival ${(vg-h2.va).toFixed(0)}, total ${(h2.dv1+vg-h2.va).toFixed(0)}`);
// gateway -> LLO (Moon-centred ellipse 58000 km -> 1837.4 km), gateway speed rel Moon = omega*58000km
const ra=58000e3, hm=hoh(rLLO,ra,MU_M), vrel=2*Math.PI/(655.728*3600)*ra;
const vperi=Math.sqrt(MU_M*(2/rLLO-2/(rLLO+ra)));
console.log(`gateway->llo: depart ${Math.abs(vrel-hm.va).toFixed(0)}..${(vrel+hm.va).toFixed(0)} (v_rel ${vrel.toFixed(0)}, v_apo ${hm.va.toFixed(0)}), LOI ${(vperi-vcL).toFixed(0)}, tof ${hm.tof.toFixed(1)}h`);
// TEI: LLO -> Earth entry. return ellipse apogee at Moon, perigee 6371+60 km
for (const rp of [6431e3]) { const a=(rp+384400e3)/2, va=Math.sqrt(MU_E*(2/384400e3-1/a)), vinf=vm-va, vent=Math.sqrt(MU_E*(2/(6371e3+110e3)-1/a));
  console.log(`TEI ideal: vinf ${vinf.toFixed(0)} dv ${capLLO(vinf).toFixed(0)} ; entry speed at 110 km ${vent.toFixed(0)} m/s ; tof ${(Math.PI*Math.sqrt(a**3/MU_E)/3600).toFixed(1)}h`);
  for (const k of [1.1,1.3,1.6]) console.log(`  vinf x${k}: TEI ${capLLO(vinf*k).toFixed(0)}`); }
console.log(`LLO v_circ ${vcL.toFixed(1)} v_esc ${veL.toFixed(1)}; LLO->LEO propulsive capture (no aerobrake) ~ ${(capLLO(vm-h1.va)+h1.dv1).toFixed(0)}`);
