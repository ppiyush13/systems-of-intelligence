#!/usr/bin/env python3
# Third ops helper: erosion (health drops not explained by repair), power-ratio history,
# implied PFLOP output at STATUS ticks (compute revenue / clearing price), and cap test.
# Usage: python3 -I analyze_ops3.py <state.db> <fleet.log>
import sqlite3, json, re, sys, collections

DB, LOG = sys.argv[1], sys.argv[2]
con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)

canon = {}
for seq, p in con.execute("select seq, payload from packets where kind='telemetry_pulse' order by seq"):
    d = json.loads(p)["data"]
    canon[d["tick"]] = d
T = sorted(canon)

# ---- erosion: per sat per tick health change; a rise = repair (or reconcile); drops = damage
drops = []  # (tick, asm, label, dh)
repair_gain = []
prevh = {}
for t in T:
    for a in canon[t]["assemblies"]:
        if not (a["label"] == "cfs_1" or a["label"].startswith("c2_") or a["label"].startswith("beamer_")):
            continue
        h = a["health"]
        if a["assembly_id"] in prevh:
            dh = h - prevh[a["assembly_id"]]
            if dh < -1e-9:
                drops.append((t, a["assembly_id"], a["label"], dh))
            elif dh > 1e-9:
                repair_gain.append(dh)
        prevh[a["assembly_id"]] = h
lo = [d for d in drops if d[0] > T[-1] - 300]
small = [d for d in lo if d[3] > -0.02]
big = [d for d in lo if d[3] <= -0.02]
ntick_sats = sum(1 for t in T if t > T[-1] - 300 for a in canon[t]["assemblies"] if a["label"] == "cfs_1" or a["label"].startswith(("c2_", "beamer_")))
print(f"last 300 ticks: sat-ticks={ntick_sats}; health-drop events={len(lo)}; small(<2%)={len(small)} sum={sum(d[3] for d in small):.3f}; "
      f"big(>=2%)={len(big)} sum={sum(d[3] for d in big):.3f}")
print(f"  total erosion per sat-tick = {-sum(d[3] for d in lo)/ntick_sats:.5f} health/tick")
if big:
    print("  big drops sample (tick, asm, label, dh):", [(d[0], d[1], d[2], round(d[3], 3)) for d in big[:6]])
rg = [g for g in repair_gain]
print(f"repair gains (all history) n={len(rg)} mean={sum(rg)/len(rg):.3f}")

# ---- power ratio history (count assembly-ticks with power_ratio < 1, compute+beamer)
buckets = collections.Counter()
totals = collections.Counter()
for t in T:
    b = t // 500 * 500
    for a in canon[t]["assemblies"]:
        if a["label"] == "cfs_1" or a["label"].startswith(("c2_", "beamer_")):
            totals[b] += 1
            if a["power_ratio"] < 1:
                buckets[b] += 1
print("\npower_ratio<1 share by 500-tick bucket (compute+beamer assembly-ticks):")
for b in sorted(totals):
    print(f"  {b:5d}: {buckets[b]/totals[b]:.3f}  (n={totals[b]})")

# ---- implied PFLOP output at STATUS ticks
status = {}
for line in open(LOG, errors="replace"):
    if " STATUS {" in line:
        d = json.loads(line.split(" STATUS ", 1)[1])
        status[d["tick"]] = d
print("\nSTATUS-tick: tick nC nB compute_rev_tick price implied_PFLOP  world_supply")
for t in sorted(status)[-20:]:
    if t not in canon or (t - 1) not in canon:
        continue
    d = canon[t]
    doc = d["orbital_compute_revenue_usd"] - canon[t - 1]["orbital_compute_revenue_usd"]
    nC = sum(1 for a in d["assemblies"] if (a["label"] == "cfs_1" or a["label"].startswith("c2_")) and a["node_id"] == "leo_return" and not a["in_transit"])
    nB = sum(1 for a in d["assemblies"] if a["label"].startswith("beamer_") and a["node_id"] == "leo_return" and not a["in_transit"])
    pr = status[t]["price"]
    print(f"  {t} {nC:3d} {nB:3d} {doc:10.0f} {pr:8.2f} {doc/pr:8.2f} {status[t]['worldSupply']:8.1f}")

# ---- NEV-relevant current balances
last = canon[T[-1]]
print(f"\nDB tick {T[-1]}: cash={last['cash']:.0f} credit_debt={last['credit_debt']} "
      f"assemblies={len(last['assemblies'])} in_transit={last['in_transit_count']} command_queue={last['command_queue_len']}")
