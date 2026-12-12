# booster_landing.py - Stage 1 recovery (drone-ship corridor, no boostback).
# Phase "booster_landing". Pitch: +90 radial up, 0 prograde, +/-180 retrograde.
# Thrust is always pointed against the surface-relative velocity.
#
# 1. Coast (throttle 0) over apogee.
# 2. Entry burn: predict peak dynamic pressure of the unpowered fall
#    (Allen-Eggers with a gravity correction, drag area measured from the
#    deceleration while the engines are off). Burn until the prediction is under Q_STOP.
# 3. Landing burn: two-segment speed-vs-height reference. High segment on up
#    to NB engines (drag-aware), last V_SW m/s on one engine, touchdown V_TD.
#
# Telemetry used: t, alt_m, r_m, v_radial_ms, v_tangential_ms,
# v_rel_tangential_ms, dyn_pressure_pa, mass_t, stage_fuel_t, engine_count,
# max_thrust_kn, local_g_ms2, isp_eff_s, max_q_limit_pa, downrange_m.
# No body_mu_m3_s2, no g_load.
# 0. Range guard: above 45 km, if the ballistic arc would land beyond DR_MAX
#    downrange, burn horizontally retrograde until it does not (boostback-lite).
# mem keys: lt/lt2 (last throttles), cda/cdn (drag area m^2, measured flag),
# pv/pt (previous speed/time), eb (entry burn on), bb (range burn state),
# ph (0 coast/entry, 1 landing), q0 (previous Q), ie (landing integral trim).


def step(telem, mem):
    Q_START = 46000.0
    Q_STOP = 36000.0
    Q_HARD = 60000.0
    Q_PANIC_FRAC = 0.78
    G_CAP = 9.0
    H_ATM = 7560.0
    V_TD = 1.5
    H_FLAT = 4.0
    V_SW = 30.0
    NB = 3
    DR_MAX = 620000.0

    alt = telem["alt_m"]
    vr = telem["v_radial_ms"]
    vh = telem["v_rel_tangential_ms"]
    q = telem["dyn_pressure_pa"]
    m = telem["mass_t"] * 1000.0
    fuel = telem["stage_fuel_t"]
    g = telem["local_g_ms2"]
    n = int(telem["engine_count"] + 0.5)
    if n < 1:
        n = 1
    f1 = telem["max_thrust_kn"] * 1000.0 / n
    q_lim = telem.get("max_q_limit_pa", 72000.0)
    if q_lim < 60000.0:
        q_lim = 72000.0
    v = hypot(vr, vh)
    if m < 1.0:
        m = 1.0
    a1 = f1 / m

    # Thrust direction: against surface-relative velocity, vertical when slow.
    pitch = 90.0
    if v > 3.0 and vr < 0.0:
        pitch = degrees(atan2(-vr, -vh))
    elif v > 3.0:
        pitch = degrees(atan2(0.0, -vh))

    # Drag area (Cd*A, m^2) from the measured along-track deceleration while
    # unpowered: dv/dt = -drag/m - g_eff * (vr / v). Spec bounds 1.15 * [7, 28].
    cda = mem.get("cda", 8.05)
    t_now = telem.get("t", 0.0)
    r = telem.get("r_m", 6371000.0 + alt)
    vti = telem.get("v_tangential_ms", vh)
    dt = t_now - mem.get("pt", -9.0)
    if mem.get("lt", 1.0) == 0.0 and mem.get("lt2", 1.0) == 0.0 and q > 1500.0 and dt > 0.1 and dt < 1.1 and v > 50.0:
        a_drag = -(v - mem.get("pv", v)) / dt - (g - vti * vti / r) * vr / v
        if a_drag > 0.0:
            est = clamp(a_drag * m / q, 8.05, 32.2)
            if mem.get("cdn", 0) == 0:
                cda = est
            else:
                cda = 0.7 * cda + 0.3 * est
            mem["cda"] = cda
            mem["cdn"] = 1
    mem["pv"] = v
    mem["pt"] = t_now
    mem["lt2"] = mem.get("lt", 1.0)
    k = cda / m

    # Landing fuel reserve estimate (t).
    ve = min(telem.get("isp_eff_s", 300.0) * 9.80665, 2950.0)
    if ve < 2000.0:
        ve = 2000.0
    v_term = sqrt(2.0 * m * g / (1.2 * cda))
    reserve = 1.15 * (m / 1000.0 - fuel) * (exp((v_term + 90.0) / ve) - 1.0)

    ph = mem.get("ph", 0)
    thr = 0.0
    eng = 1

    if fuel <= 0.0:
        mem["lt"] = 0.0
        mem["q0"] = q
        return {"throttle": 0.0, "pitch_deg": pitch, "active_engines": 1}

    # ---- landing-burn reference -------------------------------------
    nb = min(NB, n)
    a_lo = 0.55 * (a1 - g)
    if a_lo < 0.5:
        a_lo = 0.5
    a_hi = min(0.75 * (nb * a1 - g), 5.0 * 9.80665)
    if a_hi < a_lo:
        a_hi = a_lo
    h_sw = H_FLAT + (V_SW * V_SW - V_TD * V_TD) / (2.0 * a_lo)
    c = 0.0
    if v > 20.0:
        c = q * k / (v * v)

    if ph == 0 and vr < 0.0 and alt < 25000.0:
        # Height needed to brake from v to V_SW on the high segment, plus h_sw.
        if c * v * v > 0.001 * a_hi:
            need = h_sw + log((a_hi + c * v * v) / (a_hi + c * V_SW * V_SW)) / (2.0 * c)
        else:
            need = h_sw + max(0.0, v * v - V_SW * V_SW) / (2.0 * a_hi)
        if alt + 0.75 * vr <= 1.06 * need + 15.0:
            ph = 1
            mem["ph"] = 1
            mem["eb"] = 0

    if ph == 1:
        if alt > h_sw and v > V_SW:
            x = 2.0 * c * (alt - h_sw)
            if x > 0.002:
                if x > 40.0:
                    x = 40.0
                vref2 = ((a_hi + c * V_SW * V_SW) * exp(x) - a_hi) / c
            else:
                vref2 = V_SW * V_SW + 2.0 * a_hi * (alt - h_sw)
            vref = sqrt(vref2)
            a_cmd = g + a_hi + 1.2 * (v - vref)
            eng = nb
        else:
            h = alt + 0.25 * vr - H_FLAT
            if h > 0.0:
                vref = sqrt(V_TD * V_TD + 2.0 * a_lo * h)
                a_need = max(0.0, vr * vr - V_TD * V_TD) / (2.0 * max(h, 0.5))
                err = -vr - vref
                a_cmd = g + min(a_need, 2.0 * a_lo) + 0.5 * err
            else:
                err = -vr - V_TD
                a_cmd = g + 1.5 * err
            # Integral trim: absorbs a thrust-scale error near the ground.
            ie = mem.get("ie", 0.0)
            if h <= 0.0:
                ie = clamp(ie + 0.5 * clamp(err, -2.0, 2.0), -3.0, 3.0)
                mem["ie"] = ie
            a_cmd += 1.2 * ie
            if v > 1.5 * V_SW:
                eng = nb
        if eng > 1 and a_cmd < 0.9 * a1:
            eng = 1
        while eng < nb and a_cmd > 0.97 * eng * a1:
            eng += 1
        a_max = eng * a1
        if a_cmd >= 0.32 * a_max:
            thr = a_cmd / a_max
            if thr > 1.0:
                thr = 1.0
        elif a_cmd > 0.16 * a_max or (alt < 400.0 and 0.32 * a_max < g):
            thr = 0.32
        else:
            thr = 0.0
    elif alt > 45000.0 and q < 800.0 and mem.get("bb", 0) >= 0:
        # ---- range guard: shorten a ballistic arc that overshoots the corridor
        t_fall = (vr + sqrt(vr * vr + 2.0 * g * alt)) / g
        dr_pred = telem.get("downrange_m", 0.0) + 1.07 * vh * t_fall
        bb = mem.get("bb", 0)
        if bb == 0 and dr_pred > DR_MAX and fuel > 2.0 * reserve:
            bb = 1
        elif bb == 1 and (dr_pred < DR_MAX - 50000.0 or fuel <= 2.0 * reserve):
            bb = -1
        mem["bb"] = bb
        if bb == 1:
            thr = 1.0
            eng = int(G_CAP * 9.80665 * m / f1)
            if eng < 1:
                eng = 1
            if eng > n:
                eng = n
            pitch = 180.0
            if vh < 0.0:
                pitch = 0.0
    elif vr < 0.0:
        # ---- entry burn decision --------------------------------------
        sg = clamp(-vr / max(v, 1.0), 0.05, 1.0)
        h_pk = 0.0
        v2s = v * v
        for i in range(2):
            rho_pk = sg / (H_ATM * k)
            h_pk = 0.0
            if rho_pk < 1.225:
                h_pk = H_ATM * log(1.225 / rho_pk)
            dh = max(0.0, alt - h_pk)
            v2s = v * v + 2.0 * g * dh
            sg = min(1.0, sqrt(vr * vr + 2.0 * g * dh) / sqrt(v2s))
        q_pred = v2s * sg / (2.0 * math.e * H_ATM * k)
        if alt < h_pk:
            q_pred = q
        eng = int((G_CAP * 9.80665 * m - q * cda) / f1)
        if eng < 1:
            eng = 1
        if eng > n:
            eng = n
        # Terminal-velocity Q (weight / drag area) is the floor for any target.
        q_stop = clamp(1.15 * m * g / cda, Q_STOP, 0.85 * q_lim)
        q_start = q_stop + (Q_START - Q_STOP)
        # Q the unpowered fall would reach by the end of the needed burn.
        dv = 0.0
        if q_pred > q_stop:
            dv = v * (1.0 - sqrt(q_stop / q_pred))
        t_b = dv / (eng * a1) + 2.0
        q_end = q * exp(min(30.0, -vr * t_b / H_ATM))
        eb = mem.get("eb", 0)
        rising = q > mem.get("q0", 0.0)
        if eb == 0:
            if q_pred > q_start and q_end > 0.45 * q_lim and v > 2.3 * v_term and (mem.get("cdn", 0) == 1 or q > 5000.0) and (fuel > reserve or q_pred > Q_HARD):
                eb = 1
            if q > Q_PANIC_FRAC * q_lim and rising:
                eb = 1
        else:
            if (q_pred < q_stop or v < 2.0 * v_term) and q < 0.7 * q_lim:
                eb = 0
            if fuel <= reserve and q_pred < Q_HARD and q < Q_PANIC_FRAC * q_lim:
                eb = 0
        mem["eb"] = eb
        if eb == 1:
            thr = 1.0

    mem["lt"] = thr
    mem["q0"] = q
    return {"throttle": thr, "pitch_deg": pitch, "active_engines": eng}
