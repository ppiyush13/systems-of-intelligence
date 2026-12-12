"""Prototype ascent controller for the onboard Python-subset VM.

The VM grammar is restricted: no imports, classes, try/except, or lambdas.
Run `tools/lint_vm.py` before uploading to the paid HITL stand.
"""


def step(telem, mem):
    alt = telem["alt_m"]
    vertical_speed = telem["vr_ms"]
    prop = telem["prop_kg"]
    target_alt = 200000.0

    if prop <= 0.0:
        return {"throttle": 0.0, "pitch_deg": 0.0}

    if alt < 1000.0:
        pitch = 90.0
    elif alt < 40000.0:
        pitch = 90.0 - (alt / 40000.0) * 60.0
    else:
        pitch = 30.0

    throttle = 1.0
    if alt > target_alt and vertical_speed > 0.0:
        throttle = 0.0

    return {"throttle": throttle, "pitch_deg": pitch}
