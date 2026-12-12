import sys, math
from fly import *
P = "../../../ground/flight/onboard/lunar_descent.py"
def one(dry=6.0, prop_t=8.0, n=1, f=60.0, show=0, **kw):
    step = load_program(P)
    s = lander(step, dry, prop_t, n, f, **kw)
    m0 = s.mass()
    tr = []
    r = run(s, step, trace=(show or 1, tr), tmax=9000)
    isp = s.stages[0].isp_vac
    r["dv"] = isp * G0 * math.log(m0 / s.mass())
    r["twr0"] = n * f * 1000 / m0 / 1.625
    ok = r["outcome"] == "touchdown" and r["v_td"] <= 3.0
    if show:
        for x in tr: print("%7.1f alt %8.0f vr %7.1f vh %7.1f fuel %6.2f thr %.2f p %6.1f n %d ph %s" % (x[0], x[1], x[2], x[3], x[4], x[6], x[7], x[8], x[11]))
    return ok, r
def fmt(r): return "%s v_td=%.2f vh=%.2f fuel_left=%.2f t dv=%.0f m/s twr0=%.1f t=%.0f s %s" % (r["outcome"], r.get("v_td", -1), r.get("v_h", 0), r["fuel_t"], r["dv"], r["twr0"], r["t"], r["events"])
if __name__ == "__main__":
    for f in (30, 45, 60, 90, 150, 300):
        for n in (1, 3):
            ok, r = one(f=f / n, n=n)
            print("PASS" if ok else "FAIL", "F=%d n=%d" % (f, n), fmt(r))
