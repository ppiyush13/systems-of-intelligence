"""Launch corridor math: cos(i) = cos(lat) * sin(az)."""
from __future__ import annotations

import math


def launch_azimuths(lat_deg: float, inc_deg: float) -> tuple[float, float]:
    """Both azimuth solutions for an inclination, in degrees (0..180)."""
    lat = math.radians(lat_deg)
    inc = math.radians(inc_deg)
    ratio = math.cos(inc) / math.cos(lat)
    if ratio < -1.0 or ratio > 1.0:
        raise ValueError("inclination not reachable from this latitude")
    base = math.degrees(math.asin(ratio))
    return (base % 360.0, (180.0 - base) % 360.0)


def launch_azimuth(lat_deg: float, inc_deg: float) -> float:
    """Easterly solution in 0..180 degrees."""
    a, b = launch_azimuths(lat_deg, inc_deg)
    return a if a <= 180.0 else b


def inclination_from_azimuth(lat_deg: float, az_deg: float) -> float:
    lat = math.radians(lat_deg)
    az = math.radians(az_deg)
    ratio = math.cos(lat) * math.sin(az)
    ratio = max(-1.0, min(1.0, ratio))
    return math.degrees(math.acos(ratio))


def in_corridor(az_deg: float, min_az_deg: float, max_az_deg: float) -> bool:
    return min_az_deg <= az_deg <= max_az_deg
