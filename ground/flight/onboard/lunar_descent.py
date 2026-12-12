# lunar_descent.py - powered descent from low orbit on an airless body.
# Phase "powered_descent". Pitch: +90 radial up, 0 prograde, +/-180 retrograde.
#
# ph 0  deorbit burn: retrograde until periapsis <= PERI_TGT_M (skipped if the
#       start orbit already dips below PERI_SKIP_M, or the start is not orbital).
# ph 1  coast, engine off, until the braking burn is due.
# ph 2  braking at full throttle. Horizontal part kills surface-relative speed;
#       the vertical part follows a linear-acceleration law that reaches
#       H_GATE_M at V_GATE_MS when the horizontal speed is gone.
# ph 3  terminal: null the horizontal residual, follow a speed-vs-height
#       curve down to V_TD_MS, hold V_TD_MS over the last H_FLAT_M.
#
# mu is derived as local_g_ms2 * r_m^2 (live telem has no body_mu_m3_s2).
# Telemetry used: alt_m, r_m, body_radius_m, local_g_ms2, v_radial_ms,
# v_tangential_ms, v_rel_tangential_ms, mass_t, stage_fuel_t, engine_count,
# max_thrust_kn, isp_eff_s, terrain_slope_deg, body_g_ms2.
# mem keys: ph, cp (cosine of last braking pitch).


def step(telem, mem):
    PERI_TGT_M = -200000.0
    PERI_SKIP_M = 20000.0
    H_GATE_M = 600.0
    V_GATE_MS = -15.0
    V_H_TERM = 20.0
    V_TD_MS = 1.5
    H_FLAT_M = 3.0

    alt = telem["alt_m"]
    r = telem["r_m"]
    rb = telem["body_radius_m"]
    g = telem["local_g_ms2"]
    vr = telem["v_radial_ms"]
    vt = telem["v_tangential_ms"]
    vh = telem.get("v_rel_tangential_ms", vt)
    m = telem["mass_t"] * 1000.0
    fuel = telem["stage_fuel_t"]
    n = int(telem["engine_count"] + 0.5)
    if n < 1:
        n = 1
    f_all = telem["max_thrust_kn"] * 1000.0
    if m < 1.0:
        m = 1.0
    a_max = f_all / m
    a_one = a_max / n
    ve = telem.get("isp_eff_s", 320.0) * 9.80665
    if ve < 1500.0:
        ve = 1500.0
    mu = g * r * r
    g_eff = g - vt * vt / r
    vha = abs(vh)
    sgn = 1.0
    if vh < 0.0:
        sgn = -1.0

    # Periapsis altitude from the state vector.
    peri = -rb
    v2 = vr * vr + vt * vt
    en = 0.5 * v2 - mu / r
    if en < 0.0:
        sma = -mu / (2.0 * en)
        hh = r * vt
        e2 = 1.0 + 2.0 * en * hh * hh / (mu * mu)
        if e2 < 0.0:
            e2 = 0.0
        peri = sma * (1.0 - sqrt(e2)) - rb
    else:
        peri = alt

    ph = mem.get("ph", -1)
    if ph < 0:
        if vha < V_H_TERM:
            ph = 3
        elif peri > PERI_SKIP_M and en < 0.0:
            ph = 0
        else:
            ph = 1

    thr = 0.0
    eng = n
    pitch = 90.0
    divert = 0.0
    out_of_fuel = fuel <= 0.0

    if ph == 0:
        if peri <= PERI_TGT_M + 1500.0:
            ph = 1
        else:
            pitch = degrees(atan2(-vr, -vt))
            if peri > PERI_TGT_M + 30000.0:
                thr = 1.0
            else:
                thr = 0.32
                eng = 1

    # Time to kill the horizontal speed at full thrust (rocket equation).
    cp = mem.get("cp", 0.97)
    t_go = (m * ve / f_all) * (1.0 - exp(-vha / (ve * cp)))
    if t_go < 8.0:
        t_go = 8.0
    a_v = 6.0 * (H_GATE_M - alt) / (t_go * t_go) - (4.0 * vr + 2.0 * V_GATE_MS) / t_go
    s_req = (a_v + g_eff) / a_max

    # Vertical emergency: braking height nearly used up -> terminal law now.
    a_lo = 0.5 * (a_max - g)
    if a_lo < 0.2:
        a_lo = 0.2
    if ph < 3 and vr < 0.0 and vha < 200.0 and vr * vr >= 1.6 * a_lo * max(alt - H_FLAT_M, 0.0):
        ph = 3

    if ph == 1:
        if vha < V_H_TERM:
            ph = 3
        elif s_req >= -0.12 or (alt < 30000.0 and vr > -0.5):
            ph = 2

    if ph == 2:
        if vha < V_H_TERM:
            ph = 3
        else:
            s = clamp(s_req, -0.35, 0.85)
            c = sqrt(1.0 - s * s)
            mem["cp"] = clamp(0.5 * cp + 0.5 * c, 0.6, 1.0)
            pitch = degrees(atan2(s, -sgn * c))
            thr = 1.0
            eng = n

    if ph == 3:
        h = alt + 0.25 * vr - H_FLAT_M
        if h > 0.0:
            vref = sqrt(V_TD_MS * V_TD_MS + 2.0 * a_lo * h)
            a_need = max(0.0, vr * vr - V_TD_MS * V_TD_MS) / (2.0 * max(h, 0.5))
            if vr > 0.0:
                a_need = 0.0
            a_r = g + min(a_need, 1.9 * a_lo) + 0.5 * (-vr - vref)
        else:
            a_r = g + 1.5 * (-vr - V_TD_MS)
        a_t = clamp(-0.5 * vh, -0.5 * a_max, 0.5 * a_max)
        if a_r < 0.2 * g:
            # Above the curve: coast unless a horizontal residual needs work.
            a_r = 0.2 * g
            if vha < 2.0:
                a_t = 0.0
                a_r = 0.0
        a_c = hypot(a_r, a_t)
        if a_c > a_max:
            a_t = a_t * 0.5
            a_c = min(a_max, hypot(a_r, a_t))
        if a_c > 0.0:
            pitch = degrees(atan2(a_r, a_t))
        eng = 1
        while eng < n and a_c > 0.95 * eng * a_one:
            eng += 1
        a_e = eng * a_one
        if a_c >= 0.32 * a_e:
            thr = min(1.0, a_c / a_e)
        elif a_c > 0.16 * a_e:
            thr = 0.32
        else:
            thr = 0.0
        if alt < 800.0 and telem.get("terrain_slope_deg", 0.0) > 24.0:
            divert = 12.0

    if out_of_fuel:
        thr = 0.0
    mem["ph"] = ph
    out = {"throttle": thr, "pitch_deg": pitch, "active_engines": eng}
    if divert > 0.0:
        out["divert_cmd_ms"] = divert
    if telem.get("body_g_ms2", 1.0) < 0.05 and alt < 40.0:
        out["anchor_grapple"] = True
    return out
