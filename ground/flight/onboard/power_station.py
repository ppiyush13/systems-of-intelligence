# Power-station autonomy: keep the beamer enabled and pointed at Earth.
# step_site runs once per tick at zero light lag.


def step_site(telem, mem):
    return {"enabled": True, "duty_cycle": 1.0, "power_beam_target_node": "earth"}
