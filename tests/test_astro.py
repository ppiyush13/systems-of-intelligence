import math

from ground.astro.kepler import (
    hohmann_transfer,
    orbital_period,
    position_eci,
    solve_kepler,
)
from ground.astro.launch import (
    inclination_from_azimuth,
    launch_azimuth,
    launch_azimuths,
)


def test_leo_period():
    period = orbital_period(6_778_137.0)
    assert 5_400.0 < period < 5_700.0


def test_kepler_equation_solution():
    e = 0.1
    m = 1.0
    ecc = solve_kepler(m, e)
    residual = ecc - e * math.sin(ecc) - m
    assert abs(residual) < 1e-9


def test_position_magnitude_at_perigee():
    a, e = 7_000_000.0, 0.01
    x, y, z = position_eci(a, e, 0.5, 0.0, 0.0, 0.0)
    r = math.sqrt(x * x + y * y + z * z)
    assert abs(r - a * (1 - e)) < 1.0


def test_azimuth_round_trip():
    az = launch_azimuth(28.57, 51.6)
    assert 44.0 < az < 46.0
    assert abs(inclination_from_azimuth(28.57, az) - 51.6) < 1e-6


def test_azimuth_two_solutions():
    a, b = launch_azimuths(28.57, 51.6)
    assert abs((a + b) - 180.0) < 1e-6


def test_unreachable_inclination():
    try:
        launch_azimuth(60.0, 10.0)
    except ValueError:
        return
    raise AssertionError("expected ValueError")


def test_hohmann_leo_to_geo():
    result = hohmann_transfer(6_678_137.0, 42_164_137.0)
    assert 5.0 < result["tof_hours"] < 5.6
    assert result["dv1_ms"] > 0
    assert result["dv2_ms"] > 0
