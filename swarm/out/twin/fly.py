"""Runners for booster_landing and powered_descent on the twin."""
import math
from sim import *

S1 = dict(prop="methalox", prop_t=410, n=9, f_kn=890, eps=16, dry_t=31.62721739130435)

def run(sim, step, tmax=4000.0, trace=None, q_lim=None, g_lim=None):
    res = dict(outcome="timeout")
    R = sim.b["R"]; steps = 0
    while sim.t < tmax:
        tl = sim.telem()
        out = step(tl, sim.mem)
        sim.apply(out)
        if trace is not None and steps % trace[0] == 0:
            trace[1].append((sim.t, tl["alt_m"], tl["v_radial_ms"], tl["v_rel_tangential_ms"], tl["stage_fuel_t"],
                             tl["dyn_pressure_pa"], sim.cmd["throttle"], sim.cmd["pitch"], sim.cmd["eng"], sim.g_load, tl["downrange_m"], sim.mem.get("ph")))
        steps += 1
        pr = (sim.r, sim.vr, sim.vt, sim.t)
        sim.rk4()
        if q_lim and sim.peak_q > q_lim:
            res["outcome"] = "rud_q"; break
        if g_lim and sim.peak_g > g_lim:
            res["outcome"] = "rud_g"; break
        if sim.r <= R:
            vrel = sim.vt - sim.v_rot
            v_post = math.hypot(sim.vr, vrel)
            f = (pr[0] - R) / max(1e-9, pr[0] - sim.r)
            v_i = math.hypot(pr[1] + f * (sim.vr - pr[1]), (pr[2] + f * (sim.vt - pr[2])) - sim.v_rot)
            res.update(outcome="touchdown", v_td=max(v_post, v_i), v_td_interp=v_i, v_h=vrel)
            break
    st = sim.stages[sim.si]
    res.update(t=sim.t, fuel_t=st.fuel / 1000.0, downrange_km=sim.th * R / 1000.0, peak_q=sim.peak_q,
               peak_g=sim.peak_g, alt=sim.r - R, events=sim.events[:5])
    return res

def booster(step, fuel_t, v_rot=323.3, elev=90.0, **kw):
    st = Stage(fuel_t=fuel_t, **S1)
    sim = Sim("earth", "booster_landing", [st], elevation=elev, v_rot=v_rot, **kw)
    R = sim.b["R"]
    sim.r = R + 62000.0; sim.th = 95000.0 / R; sim.vr = 380.0; sim.vt = v_rot + 1550.0
    return sim

def lander(step, dry_t, prop_t, n, f_kn, prop="methalox", eps=60, alt=100000.0, vr=0.0, vt=None, **kw):
    st = Stage(prop, prop_t, n, f_kn, eps, dry_t)
    sim = Sim("moon", "powered_descent", [st], **kw)
    R = sim.b["R"]; sim.r = R + alt
    sim.vt = math.sqrt(sim.b["mu"] / sim.r) if vt is None else vt
    sim.vr = vr
    return sim
