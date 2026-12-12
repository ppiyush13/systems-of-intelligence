"""One-dimensional vertical flight twin (scaffolding).

The real server uses a 0.5 s polar RK4. This is the cheap local model for
iterating on ascent logic without paying for HITL runs.
"""
from __future__ import annotations

G0 = 9.80665


def derivatives(
    v: float,
    thrust_n: float,
    mass_kg: float,
    cd: float = 0.0,
    area_m2: float = 0.0,
    rho: float = 1.225,
) -> float:
    drag = 0.5 * rho * cd * area_m2 * v * abs(v)
    return thrust_n / mass_kg - G0 - drag / mass_kg


def step(
    h: float,
    v: float,
    dt: float,
    thrust_n: float,
    mass_kg: float,
    cd: float = 0.0,
    area_m2: float = 0.0,
) -> tuple[float, float]:
    k1h, k1v = v, derivatives(v, thrust_n, mass_kg, cd, area_m2)
    k2h, k2v = v + 0.5 * dt * k1v, derivatives(v + 0.5 * dt * k1v, thrust_n, mass_kg, cd, area_m2)
    k3h, k3v = v + 0.5 * dt * k2v, derivatives(v + 0.5 * dt * k2v, thrust_n, mass_kg, cd, area_m2)
    k4h, k4v = v + dt * k3v, derivatives(v + dt * k3v, thrust_n, mass_kg, cd, area_m2)
    h_next = h + (dt / 6.0) * (k1h + 2.0 * k2h + 2.0 * k3h + k4h)
    v_next = v + (dt / 6.0) * (k1v + 2.0 * k2v + 2.0 * k3v + k4v)
    return h_next, v_next


def simulate(
    seconds: float,
    dt: float = 0.5,
    thrust_n: float = 0.0,
    mass_kg: float = 1000.0,
    cd: float = 0.0,
    area_m2: float = 0.0,
) -> tuple[float, float]:
    h, v = 0.0, 0.0
    t = 0.0
    while t < seconds:
        h, v = step(h, v, dt, thrust_n, mass_kg, cd, area_m2)
        t += dt
        if h < 0.0:
            h, v = 0.0, 0.0
            break
    return h, v
