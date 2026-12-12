# Site autonomy for an orbital power-beaming satellite.
# SEU latchup, thermal runaway, coolant-loop leaks, cryo ullage,
# debris/conjunction avoidance, and low-battery load shed with hysteresis.


def step_site(telem, mem):
    out = {}

    # 1. SEU / single-event latchup: clear immediately, every tick.
    if telem["sel_latched"] == 1.0 or telem["edac_seu_count"] > 0.0:
        out["edac_scrub"] = True
        out["avionics_power_cycle"] = True

    # 2. Debris / conjunction avoidance. Evade early; a strike costs 14% health.
    if telem["in_conjunction"] or telem["collision_risk_pct"] > 30.0 or telem["orbital_debris_t"] > 8.0:
        out["evade_conjunction"] = True

    # 3. Coolant loop leak isolation (A -> B). Isolate as soon as the fault
    # is signalled, not only when Loop-A has nearly emptied.
    loop_leak = telem["anomaly_code"] == "coolant_loop" or (telem["loop_a_kpa"] < 120.0 and telem["loop_b_kpa"] > 60.0)
    if loop_leak:
        out["coolant_loop"] = 2

    # 4. Thermal control. Throttle beaming before the bus overheats.
    duty = 1.0
    t = telem["bus_temp_k"]
    if t > 345.0:
        duty = 0.0
        if not loop_leak:
            out["coolant_loop"] = "dual"
    elif t > 335.0:
        duty = 0.35
        if not loop_leak:
            out["coolant_loop"] = "dual"
    elif t < 232.0:
        out["heater_kw"] = 40.0

    # 5. Cryogenic ullage relief (harmless when no cryo tanks).
    if telem["lh2_ullage_kpa"] > 285.0 or telem["lox_ullage_kpa"] > 285.0 or telem["lch4_ullage_kpa"] > 285.0:
        out["cryocooler_kw"] = 20.0

    # 6. Critical battery: shed all non-essential load, with hysteresis.
    shedding = mem.get("shed", 0)
    bp = telem["battery_pct"]
    if bp < 0.35:
        shedding = 1
    elif bp > 0.70:
        shedding = 0
    mem["shed"] = shedding
    if shedding == 1:
        out["duty_cycle"] = 0.0
        out["heater_kw"] = 0.0
        out["cryocooler_kw"] = 0.0
        return out

    # 7. Healthy: beam to Earth at full duty.
    out["enabled"] = True
    out["power_beam_target_node"] = "earth"
    out["duty_cycle"] = duty
    return out
