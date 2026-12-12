"""Robustness matrix for lunar_descent.py on the twin."""
import math, sys, re
from test_lunar import *
from sim import BODIES
R = BODIES["moon"]["R"]; MU = BODIES["moon"]["mu"]
def vis(ra, rp, at):  # speed at radius `at` on orbit with apo/peri radii
    a = (ra + rp) / 2; return math.sqrt(MU * (2 / at - 1 / a))
cases = [
 ("LLO 100 km circ, TWR 2.6", dict()),
 ("LLO 100 km circ, retrograde orbit", dict(vt=-math.sqrt(MU / (R + 1e5)))),
 ("15 km circular", dict(alt=15000.0)),
 ("50 km circular", dict(alt=50000.0)),
 ("100x15 km at apoapsis", dict(vt=vis(R + 1e5, R + 15e3, R + 1e5))),
 ("100x15 km at periapsis", dict(alt=15000.0, vt=vis(R + 1e5, R + 15e3, R + 15e3))),
 ("100x8 km at periapsis", dict(alt=8000.0, vt=vis(R + 1e5, R + 8e3, R + 8e3))),
 ("suborbital 20 km, vr -60, vt 1500", dict(alt=20000.0, vr=-60.0, vt=1500.0)),
 ("hover start 5 km, v=0", dict(alt=5000.0, vt=4.62)),
 ("fall start 2 km, vr -80, vh 30", dict(alt=2000.0, vr=-80.0, vt=34.62)),
 ("thrust_disp 0.99", dict(thrust_disp=0.99)),
 ("thrust_disp 1.01", dict(thrust_disp=1.01)),
 ("hydrolox eps 80, F=45", dict(prop="hydrolox", eps=80, f=45.0)),
 ("heavy: dry 20 t prop 24 t, 3x60 kN", dict(dry=20.0, prop_t=24.0, n=3, f=60.0)),
 ("light: dry 2 t prop 2.6 t, 1x20 kN", dict(dry=2.0, prop_t=2.6, n=1, f=20.0)),
 ("TWR0 1.15 (F=26 kN)", dict(f=26.0)),
]
npass = 0
for name, kw in cases:
    ok, r = one(**kw); npass += ok
    print("%-4s %-38s %s" % ("PASS" if ok else "FAIL", name, fmt(r)))
print("%d/%d pass" % (npass, len(cases)))
