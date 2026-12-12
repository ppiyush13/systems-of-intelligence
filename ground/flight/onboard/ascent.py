"""Ascent controller for the onboard Python-subset VM.

Key names and units come from resources/R1.md, sections 4.1 and 4.2. That
file was documented from the ICDs. The names have not been observed in flight.

Telemetry keys read (flat keys of the telem dict, R1 4.1):
  alt_m            altitude above the surface, m
  r_m              radial distance from the body centre, m
  body_radius_m    body mean radius, m
  body_mu_m3_s2    standard gravitational parameter of the body, m^3/s^2
  v_radial_ms      radial velocity, m/s, +up (inertial during ascent)
  v_tangential_ms  inertial horizontal prograde velocity, m/s
  stage_fuel_t     propellant left in the active stage, t
  min_throttle     deep-throttle floor when the engine runs, fraction (0.32)

Command keys returned (R1 4.2, phase "ascent"):
  throttle         0.0, or min_throttle..1.0
  pitch_deg        -90.0..90.0, degrees
  stage_sep        bool
  fairing_jettison bool, always False

Intentionally omitted: active_engines. It stays optional in R1 4.2. engine_count
is a float in the schema and the VM grammar gives no documented conversion to
the integer that active_engines needs, so this module neither reads
engine_count nor returns active_engines.

Not handled:
  - fairing jettison (fairing_jettison always stays False)
  - final-stage detection (stage separation gets commanded whenever the active
    stage has no fuel and the vehicle lacks a valid orbit)
  - max-Q throttling
  - steering toward the eccentricity < 0.22 and apoapsis < 4 * target_alt limits
  - non-Earth bodies (the periapsis floor below applies to Earth only)

Per R1 4.2, the VM does no auto-SECO and no auto stage separation, so both
are commanded explicitly below.
"""


def step(telem, mem):
    alt = telem["alt_m"]
    r = telem["r_m"]
    body_radius = telem["body_radius_m"]
    mu = telem["body_mu_m3_s2"]
    vr = telem["v_radial_ms"]
    vt = telem["v_tangential_ms"]
    fuel_t = telem["stage_fuel_t"]
    min_throttle = telem["min_throttle"]

    # Periapsis floor for a valid orbit: 145 km periapsis altitude (Earth
    # atm_top 110 km + 35 km, ICD:physics 4.3, R1 section 5) plus a 5 km
    # margin. Earth-specific, because atm_top has no telemetry key.
    min_peri_alt_m = 150000.0

    # Open-loop pitch program (unchanged from the prototype).
    if alt < 1000.0:
        pitch = 90.0
    elif alt < 40000.0:
        pitch = 90.0 - (alt / 40000.0) * 60.0
    else:
        pitch = 30.0

    # Orbit check derived from the state vector. Guarded against r <= 0 and
    # mu <= 0; an unbound (escape) trajectory never counts as an orbit.
    in_orbit = False
    if r > 0.0 and mu > 0.0:
        v2 = vr * vr + vt * vt
        energy = v2 / 2.0 - mu / r
        if energy < 0.0:
            a = -mu / (2.0 * energy)
            h = r * vt
            ecc2 = 1.0 + 2.0 * energy * h * h / (mu * mu)
            if ecc2 < 0.0:
                ecc2 = 0.0
            ecc = ecc2 ** 0.5
            peri_alt = a * (1.0 - ecc) - body_radius
            if peri_alt >= min_peri_alt_m:
                in_orbit = True

    # Decision order: SECO in a valid orbit, then stage separation when the
    # active stage has no fuel, otherwise full engine on.
    if in_orbit:
        throttle = 0.0
        stage_sep = False
    elif fuel_t <= 0.0:
        throttle = 0.0
        stage_sep = True
    else:
        throttle = 1.0
        stage_sep = False

    # Throttle floor: when the engine runs it may not go below min_throttle.
    if throttle > 0.0 and throttle < min_throttle:
        throttle = min_throttle

    return {"throttle": throttle, "pitch_deg": pitch, "stage_sep": stage_sep, "fairing_jettison": False}
