"""Split NEV change into physical-asset (POE) change and residual; list big movers; count -100M clamps."""
import json, os, sys
d = sys.argv[1]
ticks, boards = [], []
for i in range(1, 5):
    ticks.append(json.load(open(os.path.join(d, f"health_{i}.json")))["tick"])
    boards.append({r["score"]["company_id"]: r["score"] for r in json.load(open(os.path.join(d, f"leaderboard_{i}.json")))["leaderboard"]})
span = ticks[3] - ticks[0]
print("company|name|dNEV/tick|dPOE/tick|residual/tick (cash+revenue-depreciation etc)")
for cid in ["co-36927", "co-36918", "co-44345", "co-36911", "co-37699", "co-36912"]:
    a, b = boards[0][cid], boards[3][cid]
    dn = (b["net_economic_value"] - a["net_economic_value"]) / span
    dp = (b["physical_off_earth_assets_value"] - a["physical_off_earth_assets_value"]) / span
    print(f"{cid}|{b['name']}|{dn:+,.0f}|{dp:+,.0f}|{dn-dp:+,.0f}")
clamp = [c for c, s in boards[3].items() if abs(s["net_economic_value"] + 100000000) < 1000]
print("companies at ~-100M in s4:", len(clamp), "of", len(boards[3]))
movers = []
for cid, s in boards[3].items():
    if cid in boards[0]:
        movers.append((boards[3][cid]["net_economic_value"] - boards[0][cid]["net_economic_value"], cid, s["name"]))
movers.sort()
print("largest NEV rises over window:", [(round(m), c, n) for m, c, n in movers[-5:]])
print("largest NEV falls over window:", [(round(m), c, n) for m, c, n in movers[:3]])
