"""Robustness matrix for booster_landing.py on the twin (drag area = capacity-based 24.95 m^2 unless noted)."""
from test_booster import *
import sim
def flown(fuel, telem_patch=None, state=None, **kw):
    step0 = load_program(P)
    def step(t, m):
        if telem_patch: telem_patch(t)
        return step0(t, m)
    s = booster(step, fuel, **kw)
    if state:
        R = s.b["R"]; s.r = R + state[0]; s.th = state[1] / R; s.vr = state[2]; s.vt = s.v_rot + state[3]
    r = run(s, step, tmax=2500)
    ok = r["outcome"] == "touchdown" and r["v_td"] <= 3.5 and r["peak_q"] <= 72000 and r["peak_g"] <= 14.5 and 20 <= r["downrange_km"] <= 680
    return ok, r
def nog(t): t["g_load"] = 0.0
def delg(t): t.pop("g_load", None); t.pop("isp_eff_s", None); t.pop("max_q_limit_pa", None)
cases = []
for fuel in (4, 8, 20, 41):
    cases += [
     ("nominal", fuel, {}),
     ("atm_disp 0.985", fuel, dict(atm_disp=0.985)),
     ("atm_disp 1.015", fuel, dict(atm_disp=1.015)),
     ("thrust_disp 0.99", fuel, dict(thrust_disp=0.99)),
     ("thrust_disp 1.01", fuel, dict(thrust_disp=1.01)),
     ("telem max_thrust is vacuum value", fuel, dict(telem_thrust_vac=True)),
     ("v_rot 0 (polar az)", fuel, dict(v_rot=0.0)),
     ("v_rot 465 (equator)", fuel, dict(v_rot=465.1)),
     ("pad elevation 0 m", fuel, dict(elev=0.0)),
     ("pad elevation 1500 m", fuel, dict(elev=1500.0)),
     ("g_load telem always 0", fuel, dict(telem_patch=nog)),
     ("g_load/isp_eff/max_q keys absent", fuel, dict(telem_patch=delg)),
    ]
n = 0
for name, fuel, kw in cases:
    ok, r = flown(fuel, **kw); n += ok
    print("%-4s fuel0=%4.1f %-34s %s" % ("PASS" if ok else "FAIL", fuel, name, fmt(r)))
print("%d/%d pass" % (n, len(cases)))
print("== real-flight separation state (stand ascent trace t1797107853996: MECO T+179 s, 87.9 km, vr~1211, vt_rel~2598-289, downrange ~92 km) ==")
for fuel in (10, 20, 30, 40, 50, 60):
    ok, r = flown(fuel, state=(87900.0, 92000.0, 1205.0, 2598.0 - 289.07), v_rot=289.07)
    print("%-4s reserve=%4.1f t  %s" % ("PASS" if ok else "FAIL", fuel, fmt(r)))
