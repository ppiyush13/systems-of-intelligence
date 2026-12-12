# Stage-1 recovery for the Starter Lifter: brake burn -> entry burn -> single-engine landing burn on the downrange drone ship.
# Pitch convention: +90 radial up, 0 prograde, 180 retrograde horizontal. Thrust is pointed against surface-relative velocity.
import math


def step(telem, mem):
    alt = telem["alt_m"]
    vr = telem["v_radial_ms"]
    vt = telem["v_rel_tangential_ms"]
    fuel = telem["stage_fuel_t"]
    mass = telem["mass_t"]
    g = telem["local_g_ms2"]
    f1 = telem["single_engine_thrust_kn"]
    spd = math.sqrt(vr * vr + vt * vt)
    retro = math.degrees(math.atan2(-vr, -vt))
    phase = mem.get("ph", 0)
    thr = 0.0
    eng = 1
    pitch = retro

    LAND_RESERVE = 7.0
    BRAKE_TO = 1250.0
    q = telem["dyn_pressure_pa"]
    if phase == 0:
        # brake: kill horizontal speed early (vacuum, best Isp), keeps range short and entry gentle
        if abs(vt) > BRAKE_TO and fuel > LAND_RESERVE:
            thr = 1.0
            eng = 3
            pitch = 180.0 if vt > 0.0 else 0.0
        else:
            phase = 1
    if phase == 1:
        # entry burn: bound dynamic pressure before the dense air
        if vr < 0.0 and alt < 48000.0:
            if q > 42000.0 and fuel > LAND_RESERVE:
                thr = 1.0
                eng = 3
            if alt < 9000.0:
                phase = 2
    if phase == 2:
        # landing burn, one engine: track v = sqrt(2 * a * h) with a at 70% of available net deceleration
        a_max = f1 / mass - g
        if a_max < 1.0:
            a_max = 1.0
        h = alt
        if h < 0.0:
            h = 0.0
        hh = h - 15.0
        if hh < 0.0:
            hh = 0.0
        v_ref = math.sqrt(2.0 * 0.5 * a_max * hh) + 1.5
        lit = mem.get("lit", 0)
        if lit == 0 and spd >= v_ref and alt < 9000.0:
            lit = 1
        mem["lit"] = lit
        if lit == 1 and fuel > 0.05:
            down = -vr
            a_cmd = g + (0.5 * a_max if hh > 0.0 else 0.0) + (down - v_ref) * 2.0
            thr = a_cmd * mass / f1
            if thr > 1.0:
                thr = 1.0
            if thr < 0.32:
                thr = 0.32
            if down < 0.8 * v_ref and alt > 120.0:
                thr = 0.0
        if alt < 40.0 or spd < 12.0:
            pitch = 90.0
    mem["ph"] = phase
    return {"throttle": thr, "active_engines": eng, "pitch_deg": pitch}
