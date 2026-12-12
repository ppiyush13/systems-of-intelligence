#!/usr/bin/env python3
"""Per-tick growth for the top-6 leaderboard companies from 4 samples.

Usage: python3 -I rate.py <samples_dir>
Ticks come from health_N.json (server tick at sample time).
Companies are keyed by company_id; the top-6 set is taken from sample 1.
"""
import json
import sys
from pathlib import Path

d = Path(sys.argv[1])
N = 4


def load(name):
    return json.loads((d / name).read_text())


ticks = [load(f"health_{i}.json")["tick"] for i in range(1, N + 1)]
boards = [load(f"leaderboard_{i}.json")["leaderboard"] for i in range(1, N + 1)]

top6 = [e["score"]["company_id"] for e in boards[0][:6]]

FIELDS = [
    "net_economic_value",
    "physical_off_earth_assets_value",
    "booster_recovered_count",
    "utility_revenue",
    "contracts_completed",
    "vacuum_shipyard_deployed",
]

print("ticks:", ticks, "wall-clock offsets from s1 (s):", [0] + [0] * 0)
print()
print("company_id\tname\tsample\ttick\trank\t" + "\t".join(FIELDS))
series = {c: [] for c in top6}
for i, board in enumerate(boards):
    rank_of = {e["score"]["company_id"]: e["rank"] for e in board}
    by_id = {e["score"]["company_id"]: e["score"] for e in board}
    for c in top6:
        s = by_id.get(c)
        if s is None:
            print(f"{c}\t(missing)\t{i+1}\t{ticks[i]}")
            continue
        series[c].append(s)
        vals = [str(s.get(f)) for f in FIELDS]
        print(f"{c}\t{s['name']}\t{i+1}\t{ticks[i]}\t{rank_of[c]}\t" + "\t".join(vals))

print()
print("# Per-tick slope, sample1->sample4 (USD/tick), and s1->s2 for comparison")
print("company_id\tname\tdNEV/tick(s1->s4)\tdNEV/tick(s1->s2)\tdPhys/tick(s1->s4)\tdTicks(s1->s4)\tNEV_s1\tNEV_s4")
for c in top6:
    ss = series[c]
    if len(ss) < N:
        print(f"{c}\t(incomplete: {len(ss)} samples)")
        continue
    dt = ticks[3] - ticks[0]
    dnev = ss[3]["net_economic_value"] - ss[0]["net_economic_value"]
    dt12 = ticks[1] - ticks[0]
    dnev12 = ss[1]["net_economic_value"] - ss[0]["net_economic_value"]
    dphys = ss[3]["physical_off_earth_assets_value"] - ss[0]["physical_off_earth_assets_value"]
    print(
        f"{c}\t{ss[0]['name']}\t{dnev/dt:,.0f}\t{dnev12/dt12:,.0f}\t{dphys/dt:,.0f}\t{dt}"
        f"\t{ss[0]['net_economic_value']:,.0f}\t{ss[3]['net_economic_value']:,.0f}"
    )
