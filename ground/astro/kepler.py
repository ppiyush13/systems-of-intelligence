"""J2000 two-body propagation and simple transfer math.

Scaffolding only: enough to compute positions, periods, and Hohmann transfers.
A real Lambert/porkchop solver plugs in behind the same functions.
"""
from __future__ import annotations

import math

MU_EARTH = 3.986004418e14
R_EARTH = 6_378_137.0


def orbital_period(a_m: float, mu: float = MU_EARTH) -> float:
    return 2.0 * math.pi * math.sqrt(a_m**3 / mu)


def mean_motion(a_m: float, mu: float = MU_EARTH) -> float:
    return math.sqrt(mu / a_m**3)


def solve_kepler(mean_anomaly: float, eccentricity: float, tol: float = 1e-11, max_iter: int = 60) -> float:
    m = mean_anomaly % (2.0 * math.pi)
    e = eccentricity
    ecc_anom = m if e < 0.8 else math.pi
    for _ in range(max_iter):
        f = ecc_anom - e * math.sin(ecc_anom) - m
        fp = 1.0 - e * math.cos(ecc_anom)
        step = f / fp
        ecc_anom -= step
        if abs(step) < tol:
            break
    return ecc_anom


def true_anomaly(ecc_anom: float, eccentricity: float) -> float:
    e = eccentricity
    return 2.0 * math.atan2(
        math.sqrt(1.0 + e) * math.sin(ecc_anom / 2.0),
        math.sqrt(1.0 - e) * math.cos(ecc_anom / 2.0),
    )


def position_eci(
    a_m: float,
    eccentricity: float,
    inc_rad: float,
    raan_rad: float,
    argp_rad: float,
    ecc_anom: float,
) -> tuple[float, float, float]:
    nu = true_anomaly(ecc_anom, eccentricity)
    r = a_m * (1.0 - eccentricity * math.cos(ecc_anom))
    u = argp_rad + nu
    x = r * (math.cos(raan_rad) * math.cos(u) - math.sin(raan_rad) * math.sin(u) * math.cos(inc_rad))
    y = r * (math.sin(raan_rad) * math.cos(u) + math.cos(raan_rad) * math.sin(u) * math.cos(inc_rad))
    z = r * (math.sin(u) * math.sin(inc_rad))
    return x, y, z


def state_at_time(
    a_m: float,
    eccentricity: float,
    inc_rad: float,
    raan_rad: float,
    argp_rad: float,
    mean_anomaly_0: float,
    t_s: float,
    mu: float = MU_EARTH,
) -> tuple[float, float, float]:
    m = mean_anomaly_0 + mean_motion(a_m, mu) * t_s
    e_anom = solve_kepler(m, eccentricity)
    return position_eci(a_m, eccentricity, inc_rad, raan_rad, argp_rad, e_anom)


def hohmann_transfer(r1_m: float, r2_m: float, mu: float = MU_EARTH) -> dict:
    """Two-impulse Hohmann transfer between circular orbits."""
    a = 0.5 * (r1_m + r2_m)
    tof = math.pi * math.sqrt(a**3 / mu)
    dv1 = math.sqrt(mu / r1_m) * (math.sqrt(2.0 * r2_m / (r1_m + r2_m)) - 1.0)
    dv2 = math.sqrt(mu / r2_m) * (1.0 - math.sqrt(2.0 * r1_m / (r1_m + r2_m)))
    return {
        "a_m": a,
        "tof_s": tof,
        "tof_hours": tof / 3600.0,
        "dv1_ms": dv1,
        "dv2_ms": dv2,
    }
