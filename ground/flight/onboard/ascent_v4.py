# Ascent controller for the onboard Python-subset VM.
#
# Key names and units come from resources/R1.md, sections 4.1, 4.2 and 5. The
# names were documented from the ICDs and have not been observed in flight.
#
# Telemetry keys read (flat keys of the telem dict, R1 4.1):
#   alt_m            altitude above the surface, m
#   r_m              radial distance from the body centre, m
#   body_radius_m    body mean radius, m
#   body_mu_m3_s2    standard gravitational parameter, m^3/s^2
#   v_radial_ms      radial velocity, m/s, positive up
#   v_tangential_ms  inertial horizontal prograde velocity, m/s
#   stage_fuel_t     propellant left in the active stage, t
#   min_throttle     deep-throttle floor when the engine runs, fraction (0.32)
#   target_alt_m     target parking orbit altitude above the surface, m
#   stage_idx        0-indexed active stage, unitless
#   fairing_attached fairing still on, bool
#   dyn_pressure_pa  dynamic pressure Q, Pa
#   max_q_limit_pa   structural Max-Q limit, Pa
#   engine_count     engines on the active stage, count (a float in the schema)
#
# Command keys returned (R1 4.2, phase "ascent"):
#   throttle         0.0, or min_throttle..1.0
#   pitch_deg        -90.0..90.0, degrees
#   stage_sep        bool, commanded on an empty stage
#   fairing_jettison bool
#   active_engines   integer, 1..n_total
#
# Persistent mem keys (read with get, written by index assignment):
#   sep_idx          stage_idx of the last stage_sep command
#   sep_tries        stage_sep commands sent at sep_idx
#
# Orbit rule: bound, periapsis altitude >= 150 km, eccentricity < 0.22, and
# apoapsis altitude < 4 * insert altitude. The 145 km and 150 km floors and the
# 110 km atmosphere top are Earth-only constants, because no telemetry key
# gives them. Insert altitude = max(target_alt_m, 145 km).
#
# Final stage: once stage_sep has been commanded twice at the same stage_idx,
# the controller stops commanding it there and coasts on the empty stage.
#
# Not handled:
#   - angle-of-attack limit near max-Q
#   - booster recovery
#   - non-Earth bodies (the 145/150 km and 110 km constants apply to Earth only)
#   - closed-loop apoapsis targeting; steering comes only from the open-loop
#     pitch switch at 40 km
#   - stage counting: the final stage gets inferred from repeated commands,
#     since no telemetry key gives the stage count
#
# The VM does no auto-SECO and no auto stage separation, so both are commanded
# explicitly below.

def step(telem, mem):
    alt = telem["alt_m"]
    r = telem["r_m"]
    body_radius = telem["body_radius_m"]
    # v18.4 live telem no longer exposes body_mu_m3_s2; derive mu = g_local * r^2.
    mu = telem["local_g_ms2"] * r * r
    vr = telem["v_radial_ms"]
    vt = telem["v_tangential_ms"]
    fuel_t = telem["stage_fuel_t"]
    min_throttle = telem["min_throttle"]
    target_alt = telem["target_alt_m"]
    stage_idx = telem["stage_idx"]
    fairing_on = telem["fairing_attached"]
    q = telem["dyn_pressure_pa"]
    q_limit = telem["max_q_limit_pa"]
    engine_count = telem["engine_count"]

    # Earth-only constants. The atmosphere top has no telemetry key, so these
    # values are fixed here and apply to Earth only.
    EARTH_ATM_TOP_M = 110000.0
    MIN_SAFE_PERI_ALT_M = EARTH_ATM_TOP_M + 35000.0
    CUTOFF_PERI_ALT_M = 150000.0
    MAX_SEP_ATTEMPTS = 2
    # Stage 1 separates with this much propellant left for the recovery burns (booster_rtls.py).
    S1_RESERVE_T = 38.0

    # Insert altitude: the target, but never below the minimum safe periapsis.
    insert_alt = max(target_alt, MIN_SAFE_PERI_ALT_M)

    # Orbit elements from the state vector. Guarded against r <= 0 and mu <= 0.
    # An unbound (escape) trajectory counts as not bound, so never in orbit.
    bound = False
    ecc = 1.0
    peri_alt = 0.0
    apo_alt = 0.0
    if r > 0.0 and mu > 0.0:
        v2 = vr * vr + vt * vt
        energy = v2 / 2.0 - mu / r
        if energy < 0.0:
            bound = True
            a = -mu / (2.0 * energy)
            h = r * vt
            ecc2 = 1.0 + 2.0 * energy * h * h / (mu * mu)
            if ecc2 < 0.0:
                ecc2 = 0.0
            ecc = ecc2 ** 0.5
            peri_alt = a * (1.0 - ecc) - body_radius
            apo_alt = a * (1.0 + ecc) - body_radius

    # SECO: stop when the state is already a usable orbit, or when the
    # horizontal speed reaches circular speed at the target altitude. The
    # speed test prevents an overshoot into a hyperbolic escape when the
    # eccentricity test is not yet satisfied.
    v_circ = 0.0
    if r > 0.0 and mu > 0.0:
        v_circ = (mu / r) ** 0.5
    speed_cutoff = alt >= insert_alt - 10000.0 and v_circ > 0.0 and vt >= 0.995 * v_circ and abs(vr) < 150.0
    orbit_cutoff = bound and peri_alt >= CUTOFF_PERI_ALT_M and abs(apo_alt - insert_alt) <= 60000.0
    # t4842 RUD: with the Stage-1 reserve the upper stage lofts; a 13.4 t flight never met either cutoff and burned to
    # 160 x 3136 km. Cut as soon as ANY valid orbit exists (periapsis safe, apoapsis under the 4x-target limit).
    valid_cutoff = bound and peri_alt >= 148000.0 and apo_alt < 3.6 * insert_alt and ecc < 0.2
    in_orbit = speed_cutoff or orbit_cutoff or valid_cutoff

    # Pitch: vertical initially, then a gravity turn to 30 deg, then hold the
    # target altitude with a proportional vertical correction.
    if alt < 1000.0:
        pitch = 90.0
    elif alt < 40000.0:
        pitch = 90.0 - (alt / 40000.0) * 60.0
    elif alt < 150000.0:
        pitch = 30.0
    else:
        pitch = (insert_alt - alt) / 2000.0 - vr / 5.0
        if pitch > 30.0:
            pitch = 30.0
        if pitch < -30.0:
            pitch = -30.0

    # Staging and thrust decision. Outside a valid orbit, an empty stage gets
    # stage_sep, up to MAX_SEP_ATTEMPTS times at the same stage_idx.
    throttle = 0.0
    stage_sep = False
    thrusting = False
    if in_orbit:
        stage_sep = False
    elif fuel_t <= (S1_RESERVE_T if stage_idx < 0.5 else 0.0):
        tries = mem.get("sep_tries", 0) if mem.get("sep_idx", -1) == stage_idx else 0
        if tries < MAX_SEP_ATTEMPTS:
            stage_sep = True
            mem["sep_idx"] = stage_idx
            mem["sep_tries"] = tries + 1
    else:
        thrusting = True

    # Engine count: at least one engine, rounded from the float schema value.
    n_total = int(engine_count + 0.5)
    if n_total < 1:
        n_total = 1
    active = n_total

    # Max-Q throttling, only while thrusting. Desired thrust fraction f comes
    # from the dynamic-pressure ratio. Below the floor, fewer engines run.
    if thrusting:
        f = 1.0
        if q_limit > 0.0:
            ratio = q / q_limit
            f_min = min_throttle / n_total
            if ratio <= 0.70:
                f = 1.0
            elif ratio >= 0.95:
                f = f_min
            else:
                f = 1.0 - (ratio - 0.70) / 0.25 * (1.0 - f_min)
        if f >= min_throttle:
            throttle = f
        else:
            n = int(f * n_total / min_throttle)
            if n < 1:
                n = 1
            if n > n_total:
                n = n_total
            active = n
            throttle = f * n_total / n
            if throttle < min_throttle:
                throttle = min_throttle
            if throttle > 1.0:
                throttle = 1.0

    # Fairing jettison: above the atmosphere top, with Q low enough.
    fairing_jettison = False
    if fairing_on and alt >= EARTH_ATM_TOP_M and q < 100.0:
        fairing_jettison = True

    return {"throttle": throttle, "pitch_deg": pitch, "stage_sep": stage_sep, "fairing_jettison": fairing_jettison, "active_engines": active}
