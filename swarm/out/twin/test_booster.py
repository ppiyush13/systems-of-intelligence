import sys
from fly import *
P = "../../../ground/flight/onboard/booster_landing.py"
def one(fuel, show=False, state=None, **kw):
    step = load_program(P)
    s = booster(step, fuel, **kw)
    if state:
        R = s.b["R"]; s.r = R + state[0]; s.th = state[1] / R; s.vr = state[2]; s.vt = s.v_rot + state[3]
    tr = []
    r = run(s, step, trace=(10, tr), tmax=1500)
    ok = r["outcome"] == "touchdown" and r["v_td"] <= 3.5 and r["peak_q"] <= 72000 and r["peak_g"] <= 14.5 and 20 <= r["downrange_km"] <= 680
    if show:
        for x in tr: print("%6.1f alt %8.0f vr %7.1f vh %7.1f fuel %6.2f q %6.0f thr %.2f p %6.1f n %d g %.2f dr %.0f ph %s" % x)
    return ok, r
def fmt(r): return "%s v_td=%.2f fuel_left=%.2f t peakQ=%.1f kPa peak_g=%.1f dr=%.0f km t=%.0f %s" % (r["outcome"], r.get("v_td", -1), r["fuel_t"], r["peak_q"]/1e3, r["peak_g"], r["downrange_km"], r["t"], r["events"])
if __name__ == "__main__":
    for kw in ({}, {"booster_area_fuel_based": True}):
        for fuel in (2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 41, 82):
            ok, r = one(fuel, **kw)
            print("PASS" if ok else "FAIL", "fuel0=%5.1f" % fuel, "A_fuel_based=%d" % bool(kw), fmt(r))
