"""Per-tick rates from the 4 leaderboard samples in rivals_samples_t7609/.

Usage: python3 -I rates_t7609.py <samples_dir>
Reads health_N.json (tick) and leaderboard_N.json (rows) for N=1..4.
"""
import json
import os
import sys

d = sys.argv[1]
ticks, boards = [], []
for i in range(1, 5):
    with open(os.path.join(d, f"health_{i}.json")) as f:
        ticks.append(json.load(f)["tick"])
    with open(os.path.join(d, f"leaderboard_{i}.json")) as f:
        rows = json.load(f)["leaderboard"]
    boards.append({r["score"]["company_id"]: r for r in rows})

print("ticks:", ticks, "span:", ticks[-1] - ticks[0])
print("interval ticks:", [ticks[k + 1] - ticks[k] for k in range(3)])

last = boards[-1]
top = sorted(last.values(), key=lambda r: r["rank"])
want = [r for r in top if r["rank"] <= 6]
extra = [r for r in top if r["score"]["company_id"] in ("co-36916", "co-36927", "co-36918") and r["rank"] > 6]
print()
print("rank|id|name|NEV_s1|NEV_s4|r12|r23|r34|r14(per tick)|POE_s4|boost|util|contracts|vac")
for r in want + extra:
    cid = r["score"]["company_id"]
    nevs = []
    for b in boards:
        nevs.append(b[cid]["score"]["net_economic_value"] if cid in b else None)
    if None in nevs:
        print(r["rank"], cid, r["score"]["name"], "missing in some samples", nevs)
        continue
    rates = [(nevs[k + 1] - nevs[k]) / (ticks[k + 1] - ticks[k]) for k in range(3)]
    span = (nevs[3] - nevs[0]) / (ticks[3] - ticks[0])
    s = r["score"]
    print(f'{r["rank"]}|{cid}|{s["name"]}|{nevs[0]:,.0f}|{nevs[3]:,.0f}|'
          + "|".join(f"{x:+,.0f}" for x in rates)
          + f"|{span:+,.0f}|{s['physical_off_earth_assets_value']:,.0f}|{s['booster_recovered_count']}|"
          f"{s['utility_revenue']:,.0f}|{s['contracts_completed']}|{s['vacuum_shipyard_deployed']}")

print()
print("Kevin co-36916 rank:", [r["rank"] for r in top if r["score"]["company_id"] == "co-36916"])
print("Kevin NEV per sample:", [b.get("co-36916", {}).get("score", {}).get("net_economic_value") for b in boards])
print("Banjo-us gap per sample:", [round(b["co-36927"]["score"]["net_economic_value"] - b["co-36918"]["score"]["net_economic_value"]) for b in boards])
