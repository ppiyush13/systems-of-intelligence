# Site autonomy v5 for LEO power beamers (repair duty reserve only below 0.90 health; v4 held duty at 0.8 most of the time) (same core as compute v5) (v3 throttled from 320 K and cost ~10% output; clusters are full-rate to 335 K).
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

    # v5 (t5078 emergency: three beamers and several compute sats ran away past 395 K once health, and with it radiator
    # capacity, fell). Hard cool-down latch: above 340 K shut everything off until the bus is back under 328 K.
    # A craft earning nothing but alive beats a wreck.
    duty = 1.0
    if th > 326.0:
        duty = 1.0 - (th - 326.0) / 12.0 * 0.85
    if duty < 0.1:
        duty = 0.1
    cool = mem.get("cool", 0)
    if t > 340.0:
        cool = 1
    elif t < 328.0:
        cool = 0
    mem["cool"] = cool
    hl = telem["health"]
    if hl < 0.6 and duty > 0.5:
        duty = 0.5
    if hl < 0.4 and duty > 0.2:
        duty = 0.2
    if cool == 1 or hl < 0.25:
        duty = 0.0
    health = telem["health"]
    bp = telem["battery_pct"]
    if health < 0.90:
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

    out["enabled"] = duty > 0.0
    out["power_beam_target_node"] = "earth"
    out["duty_cycle"] = duty
    return out
