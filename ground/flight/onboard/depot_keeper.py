# Depot keeper for the relay sat: FDIR core of compute v4 plus hub storage management.
# The leo_return hub filled with scrap metals (1,069 t) at t4763: 'storage_full' blocked parts fabrication and incoming tanker cargo was lost.
# Vent surplus metals (worth ~nothing, no buyers) whenever storage is above 80% of capacity; keep 150 t as fabricator feedstock.
# Base: v4 for LEO compute satellites (v3 throttled from 320 K and cost ~10% output; clusters are full-rate to 335 K).
# Changes vs v2 (from flight data t2590-2660): radiators degrade with health and after a Loop-A leak, and the
# 3-tick lighting cycle makes every third tick hot, so throttle on the hottest of the last 3 ticks;
# when damaged, hold duty down so the battery charges (robotic repair needs ~15 kWh on board).


def step_site(telem, mem):
    out = {}

    if telem["sel_latched"] == 1.0 or telem["sel_latched"] == True or telem["edac_seu_count"] > 0.0:
        out["edac_scrub"] = True
        out["avionics_power_cycle"] = True

    if telem["in_conjunction"] or telem["collision_risk_pct"] > 20.0 or telem["orbital_debris_t"] > 4.0:
        out["evade_conjunction"] = True

    leak = mem.get("leak", 0)
    if telem["anomaly_code"] == "coolant_loop" or (telem["loop_a_kpa"] < 120.0 and telem["loop_b_kpa"] > 60.0):
        leak = 1
    mem["leak"] = leak
    if leak == 1:
        out["coolant_loop"] = 2
    else:
        out["coolant_loop"] = "dual"

    t = telem["bus_temp_k"]
    t1 = mem.get("t1", t)
    t2 = mem.get("t2", t)
    mem["t2"] = t1
    mem["t1"] = t
    th = max(t, max(t1, t2))

    duty = 1.0
    if th > 331.0:
        duty = 1.0 - (th - 331.0) / 13.0 * 0.8
    if duty < 0.1:
        duty = 0.1
    if t > 346.0 or th > 356.0:
        duty = 0.0

    health = telem["health"]
    bp = telem["battery_pct"]
    if health < 0.96:
        out["auto_repair"] = True
        out["repair_kw"] = 20.0
        if bp < 0.6 and duty > 0.45:
            duty = 0.45
        elif duty > 0.8:
            duty = 0.8

    if t < 240.0:
        out["heater_kw"] = 25.0
    else:
        out["heater_kw"] = 0.0

    out["enabled"] = True
    cap = telem["storage_cap_t"]
    used = telem["storage_used_t"]
    metals = telem["inv_metals"]
    if cap > 0.0 and used > 0.8 * cap and metals > 150.0:
        surplus = used - 0.6 * cap
        if surplus > metals - 150.0:
            surplus = metals - 150.0
        if surplus > 0.0:
            out["vent"] = {"metals": surplus}
    out["duty_cycle"] = duty
    return out
