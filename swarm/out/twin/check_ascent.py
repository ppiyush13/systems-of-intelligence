"""Twin validation: fly ground/flight/onboard/ascent_v2.py and compare with the paid stand trace
runtime/ops/stand-flight-1797107853996.json (13.5 t payload, az 63.4, wind 6.52)."""
import json, math, sys
from sim import *
ROOT = "../../../"
ref = json.load(open(ROOT + "runtime/ops/stand-flight-1797107853996.json"))
step = load_program(ROOT + "ground/flight/onboard/ascent_v2.py")
s1 = Stage("methalox", 410, 9, 890, 16, 31.62721739130435)
s2 = Stage("hydrolox", 110, 2, 580, 78, 9.988695652173911)
fair = dict(diameter_m=4.8, length_m=12.5, mass_t=1.6153846153846154, max_q_pa=54000)
extra = 47.443297658862875 - 31.62721739130435 - 9.988695652173911 - 1.6153846153846154
sim = Sim("earth", "ascent", [s1, s2], payload_t=13.5, extra_t=extra, fairing=fair, elevation=90.0,
          v_rot=289.07105339391546, wind_shear=6.52, target_alt=400000.0)
rows = {}
while sim.t < 700:
    tl = sim.telem()
    if abs(sim.t % 15.0) < 1e-9:
        rows[sim.t] = (tl["alt_m"], tl["v_radial_ms"], tl["v_tangential_ms"], tl["mass_t"], tl["dyn_pressure_pa"])
    out = step(tl, sim.mem)
    sim.apply(out)
    if out.get("stage_sep") and sim.si + 1 < len(sim.stages):
        print("sep T+%.1f alt %.1f km v %.0f" % (sim.t, tl["alt_m"] / 1e3, tl["orbital_speed_ms"])); sim.si += 1
        continue
    if out.get("fairing_jettison") and sim.fairing_on:
        sim.fairing_on = False; print("fairing T+%.1f alt %.1f" % (sim.t, tl["alt_m"] / 1e3))
    if sim.cmd["throttle"] == 0.0 and sim.t > 300:
        print("SECO T+%.1f fuel %.2f t" % (sim.t, sim.stages[1].fuel / 1e3)); break
    sim.rk4()
print("peak q %.0f peak g %.2f" % (sim.peak_q, sim.peak_g))
print("t  alt_twin alt_ref | vr | vt | mass | q")
for r in ref["telemetry"]:
    t = r["t_s"]
    if t in rows and t % 45 == 0:
        a = rows[t]
        print("%5.0f %9.0f %9.0f | %7.1f %7.1f | %7.1f %7.1f | %6.2f %6.2f | %6.0f %6.0f" % (
            t, a[0], r["alt_m"], a[1], r["v_radial_ms"], a[2], r["v_tangential_ms"], a[3], r["mass_t"], a[4], r["dyn_pressure_pa"]))
