# Lifting reentry for the return capsule (L/D 0.3, chutes).
# Lift up while sinking to cap g-load and heating; roll lift down if the capsule starts to climb (skip-out guard).


def step(telem, mem):
    vr = telem["v_radial_ms"]
    alt = telem["alt_m"]
    g = telem["g_load"]
    aoa = 25.0
    bank = 0.0
    if alt > 30000.0:
        if vr > -5.0:
            bank = 180.0
        elif vr > -60.0 and g < 2.5:
            bank = 75.0
    if g > 7.0:
        bank = 0.0
        aoa = 30.0
    return {"aoa_cmd_deg": aoa, "bank_deg": bank, "throttle": 0.0}
