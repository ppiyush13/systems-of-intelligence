"""Prototype ascent controller for the onboard Python-subset VM.

Keys expected in telem: alt_m, speed_ms, radius_m, prop_kg.
No imports, classes, try/except, or lambdas: the VM rejects them.
"""


def step(telem, mem):
    alt = telem["alt_m"]
    speed = telem["speed_ms"]
    radius = telem["radius_m"]
    prop = telem["prop_kg"]
    mu = 3.986004418e14
    target_alt = 200000.0

    if prop <= 0.0:
        return {"throttle": 0.0, "pitch_deg": 0.0}

    if alt < 1000.0:
        pitch = 90.0
    elif alt < 40000.0:
        pitch = 90.0 - (alt / 40000.0) * 60.0
    else:
        pitch = 30.0

    # Explicit engine cutoff: circular speed at the current radius.
    v_circ = (mu / radius) ** 0.5
    throttle = 1.0
    if alt > target_alt and speed >= 0.995 * v_circ:
        throttle = 0.0

    return {"throttle": throttle, "pitch_deg": pitch}
