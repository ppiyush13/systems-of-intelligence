# Site autonomy for an orbital compute satellite (compute_cluster payload).
# FDIR: SEU/SEL scrub, conjunction evasion, coolant leak isolation,
# damped proportional thermal throttle (target bus <= 318 K, cluster derates
# above 335 K), cold heater, battery load-shed with hysteresis.


def step_site(telem, mem):
    out = {}

    if telem["sel_latched"] == 1.0 or telem["sel_latched"] == True or telem["edac_seu_count"] > 0.0:
        out["edac_scrub"] = True
        out["avionics_power_cycle"] = True

    if telem["in_conjunction"] or telem["collision_risk_pct"] > 30.0:
        out["evade_conjunction"] = True

    leak = mem.get("leak", 0)
    if telem["anomaly_code"] == "coolant_loop" or (telem["loop_a_kpa"] < 120.0 and telem["loop_b_kpa"] > 60.0):
        leak = 1
    mem["leak"] = leak

    t = telem["bus_temp_k"]
    if leak == 1:
        out["coolant_loop"] = 2
    elif t > 300.0:
        out["coolant_loop"] = "dual"

    # Proportional throttle: full duty to 318 K, linear to 0.15 at 338 K.
    target = 1.0
    if t > 318.0:
        target = 1.0 - (t - 318.0) / 20.0 * 0.85
        if target < 0.0:
            target = 0.0
    if t > 345.0:
        target = 0.0
    # Damping: move at most 0.25 per tick toward target.
    prev = mem.get("duty", 1.0)
    duty = target
    if duty > prev + 0.25:
        duty = prev + 0.25
    if duty < prev - 0.5:
        duty = prev - 0.5
    if t > 345.0:
        duty = 0.0

    if t < 240.0:
        out["heater_kw"] = 25.0
    else:
        out["heater_kw"] = 0.0

    if telem["lh2_ullage_kpa"] > 285.0 or telem["lox_ullage_kpa"] > 285.0 or telem["lch4_ullage_kpa"] > 285.0:
        out["cryocooler_kw"] = 20.0

    shed = mem.get("shed", 0)
    bp = telem["battery_pct"]
    if bp < 0.15:
        shed = 1
    elif bp > 0.50:
        shed = 0
    mem["shed"] = shed
    if shed == 1 and duty > 0.5:
        duty = 0.5

    mem["duty"] = duty
    out["enabled"] = True
    out["auto_repair"] = True
    out["duty_cycle"] = duty
    return out
