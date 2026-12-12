"""Extra twin studies: deorbit-depth knob for lunar_descent, ops/step estimate, source sizes."""
import sys, math, ast, os
import sim, fly
from fly import *
LP = "../../../ground/flight/onboard/lunar_descent.py"
BP = "../../../ground/flight/onboard/booster_landing.py"

def load_src(src, name):
    env = {"__builtins__": {}, "math": math}
    for n in ("sqrt sin cos tan asin acos atan atan2 hypot exp log log10 pow floor ceil radians degrees fabs").split():
        env[n] = getattr(math, n)
    env.update(abs=abs, round=round, min=min, max=max, sum=sum, len=len, int=int, float=float, bool=bool, range=range, clamp=clamp)
    exec(compile(src, name, "exec"), env); return env["step"]

print("== lunar deorbit-depth knob (LLO 100 km circ, 6 t dry + 8 t methalox, 60 kN) ==")
for tgt in (10000.0, 0.0, -50000.0, -200000.0, -600000.0, -1500000.0):
    src = open(LP).read().replace("PERI_TGT_M = -200000.0", "PERI_TGT_M = %r" % tgt)
    step = load_src(src, "lunar")
    s = lander(step, 6.0, 8.0, 1, 60.0); m0 = s.mass()
    r = run(s, step, tmax=9000)
    print("PERI_TGT_M=%9.0f  %s v_td=%.2f t=%.0f s dv=%.0f m/s fuel_left=%.2f" % (tgt, r["outcome"], r.get("v_td", -1), r["t"], s.stages[0].isp_vac * G0 * math.log(m0 / s.mass()), r["fuel_t"]))

def ops_estimate(path, mk):
    """Count AST nodes on executed lines per step() call (rough proxy for VM ops)."""
    src = open(path).read(); tree = ast.parse(src)
    per_line = {}
    for node in ast.walk(tree):
        if hasattr(node, "lineno"):
            per_line[node.lineno] = per_line.get(node.lineno, 0) + 1
    step = sim.load_program(path)
    code = step.__code__
    worst = [0]; cur = [0]
    def tracer(frame, event, arg):
        if frame.f_code is code:
            if event == "line":
                cur[0] += per_line.get(frame.f_lineno, 1)
            return tracer
        return None
    def wrapped(t, m):
        cur[0] = 0; sys.settrace(tracer)
        o = step(t, m); sys.settrace(None)
        worst[0] = max(worst[0], cur[0]); tot[0] += cur[0]
        return o
    tot = [0]
    s = mk(wrapped); r = run(s, wrapped, tmax=9000)
    print("%s: %d bytes, worst AST-nodes/step ~%d (budget 4000 ops), total ~%.2fM (budget 12M), steps %d" % (
        os.path.basename(path), len(src.encode()), worst[0], tot[0] / 1e6, int(r["t"] * 2)))
print("== size and op-count proxy ==")
ops_estimate(LP, lambda st: lander(st, 6.0, 8.0, 3, 20.0))
ops_estimate(BP, lambda st: booster(st, 20.0))
