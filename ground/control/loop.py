"""Deterministic 1 Hz control loop (scaffolding).

Reads the latest telemetry from your own database and returns actions. The
default policy is intentionally conservative: observe and do nothing until the
ascent/launch path is wired.
"""
from __future__ import annotations

import time

from ground.ingestor.db import Store


def decide(telemetry: dict | None) -> list[dict]:
    if not telemetry:
        return []
    cash = float(telemetry.get("cash_usd", 0.0))
    if cash < 500_000.0:
        return [{"kind": "set_policy", "assembly_id": "asm_starter_lifter_1", "enabled": False}]
    return []


def run(db_path: str, live: bool = False, once: bool = True, interval_s: float = 1.0) -> int:
    store = Store(db_path)
    sent = 0
    try:
        while True:
            telemetry = store.latest("telemetry_pulse")
            actions = decide(telemetry)
            if actions:
                if live:
                    print("[control] would post", len(actions), "actions")
                else:
                    print("[control] dry-run", actions)
                sent += len(actions)
            if once:
                break
            time.sleep(interval_s)
    finally:
        store.close()
    return sent
