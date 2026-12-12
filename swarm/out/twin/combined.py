"""ESTIMATE study: ascent_v2 with an early MECO (wrapper forces stage_sep at S1 fuel <= reserve),
then booster_landing.py flown from the twin's separation state. Does S2 still reach orbit with 13.5 t?"""
import math, sys
from sim import *
import fly
ROOT = "../../../"
def go(reserve, payload=13.5, target_alt=188000.0):
    asc = load_program(ROOT + "ground/flight/onboard/ascent_v2.py")
    s1 = Stage("methalox", 410, 9, 890, 16, 31.62721739130435)
    s2 = Stage("hydrolox", 110, 2, 580, 78, 9.988695652173911)
    fair = dict(diameter_m=4.8, length_m=12.5, mass_t=1.6153846153846154, max_q_pa=54000)
    extra = 47.443297658862875 - 31.62721739130435 - 9.988695652173911 - 1.6153846153846154
    sim = Sim("earth", "ascent", [s1, s2], payload_t=payload, extra_t=extra, fairing=fair, elevation=90.0,
              v_rot=289.07105339391546, wind_shear=6.52, target_alt=target_alt)
    sep = None; orbit = None
    while sim.t < 900:
        tl = sim.telem(); out = asc(tl, sim.mem)
        if sim.si == 0 and tl["stage_fuel_t"] <= reserve: out["stage_sep"] = True
        sim.apply(out)
        if out.get("stage_sep") and sim.si == 0:
            sep = (tl["alt_m"], tl["downrange_m"], tl["v_radial_ms"], tl["v_rel_tangential_ms"], sim.t, s1.fuel / 1000.0); sim.si = 1; continue
        if out.get("fairing_jettison"): sim.fairing_on = False
        if sim.si == 1 and sim.cmd["throttle"] == 0.0:
            b = sim.b; E = 0.5 * (sim.vr ** 2 + sim.vt ** 2) - b["mu"] / sim.r; h = sim.r * sim.vt
            if E < 0:
                a = -b["mu"] / (2 * E); e = math.sqrt(max(0, 1 + 2 * E * h * h / b["mu"] ** 2))
                orbit = ((a * (1 - e) - b["R"]) / 1e3, (a * (1 + e) - b["R"]) / 1e3, s2.fuel / 1000.0, sim.t)
            break
        sim.rk4()
    bl = load_program(ROOT + "ground/flight/onboard/booster_landing.py")
    bs = fly.booster(bl, sep[5], v_rot=289.07105339391546)
    R = bs.b["R"]; bs.r = R + sep[0]; bs.th = sep[1] / R; bs.vr = sep[2]; bs.vt = bs.v_rot * (bs.r / R) + sep[3]
    r = fly.run(bs, bl, tmax=2500)
    ok = r["outcome"] == "touchdown" and r["v_td"] <= 3.5 and r["peak_q"] <= 72000 and r["peak_g"] <= 14.5 and 20 <= r["downrange_km"] <= 680
    print("reserve %4.1f t | sep T+%.0f s alt %.1f km vr %.0f vh %.0f | S2: %s | booster: %s v_td %.2f dr %.0f km peakQ %.1f kPa fuel_left %.2f t" % (
        reserve, sep[4], sep[0] / 1e3, sep[2], sep[3],
        ("orbit %.0f x %.0f km, S2 fuel left %.1f t, SECO T+%.0f" % orbit) if orbit else "NO ORBIT (S2 fuel %.1f t)" % (s2.fuel / 1e3),
        "PASS" if ok else "FAIL", r.get("v_td", -1), r["downrange_km"], r["peak_q"] / 1e3, r["fuel_t"]))
for res in (0.0, 15.0, 20.0, 25.0, 30.0, 40.0):
    go(res)
