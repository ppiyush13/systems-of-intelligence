# Survival-first site autonomy: SEU, coolant, cryo, and low-battery load shed.
# step_site runs once per tick at zero light lag.


def step_site(telem, mem):
    out = {}
    if telem["sel_latched"] == 1.0 or telem["edac_seu_count"] > 0.0:
        out["edac_scrub"] = True
        out["avionics_power_cycle"] = True
    if telem["battery_pct"] < 0.2:
        out["duty_cycle"] = 0.0
        out["coolant_loop"] = 0
        out["cryocooler_kw"] = 0.0
        out["heater_kw"] = 0.0
        return out
    if telem["loop_a_kpa"] < 50.0 and telem["loop_b_kpa"] > 50.0:
        out["coolant_loop"] = 2
    elif telem["bus_temp_k"] > 340.0:
        out["coolant_loop"] = "dual"
        out["duty_cycle"] = 0.3
    if telem["lh2_ullage_kpa"] > 285.0 or telem["lox_ullage_kpa"] > 285.0:
        out["cryocooler_kw"] = 20.0
    return out
