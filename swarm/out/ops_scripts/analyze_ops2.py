#!/usr/bin/env python3
# Second ops helper: STATUS/RECONCILE history from fleet.log, receipt classification,
# duty-loss decomposition, and a revenue-vs-duty regression test.
# Usage: python3 -I analyze_ops2.py <state.db> <fleet.log>
import sqlite3, json, re, sys, collections

DB, LOG = sys.argv[1], sys.argv[2]
con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)

# ---------- STATUS history (price, world supply, revenue) from fleet.log
status = {}
recon = {}
for line in open(LOG, errors="replace"):
    if " STATUS {" in line:
        d = json.loads(line.split(" STATUS ", 1)[1])
        status[d["tick"]] = d
    m = re.search(r"RECONCILE ok: nev (\d+) spares av ([\d.]+) parts (\d+)", line)
    if m:
        recon[len(recon)] = (line[:24], int(m.group(1)), float(m.group(2)), float(m.group(3)))
ticks_s = sorted(status)
print(f"STATUS lines: {len(ticks_s)} ticks {ticks_s[0]}..{ticks_s[-1]}")
print("last 6 STATUS (tick,cash,debt,sats,minH,maxT,revPerTick,price,worldSupply,marginal,payback):")
for t in ticks_s[-6:]:
    d = status[t]
    print(" ", t, d.get("cash"), d.get("debt"), d.get("sats"), d.get("minHealth"), d.get("maxTemp"),
          d.get("revPerTick"), round(d.get("price", 0), 2), round(d.get("worldSupply", 0), 1),
          round(d.get("marginal", 0), 1), round(d.get("payback", 0), 1), d.get("decision"))
print(f"RECONCILE lines: {len(recon)}; first {recon[0]}; last {recon[len(recon)-1]}")

# price history: nearest STATUS tick for each window
def price_at(t):
    cand = [s for s in ticks_s if s <= t]
    return status[cand[-1]]["price"] if cand else None

# ---------- receipts: classify repair outcomes
rows = []
for seq, p in con.execute("select seq, payload from packets where kind='action_receipt' order by seq"):
    d = json.loads(p)["data"]
    rows.append((d["tick"], d["summary"]))
cls = collections.Counter()
last_req = None
req_latest = None
for t, s in rows:
    if s.startswith("robotic repair restored"):
        cls["repair_ok"] += 1
    elif s.startswith("off-Earth robotic repair") and "requires" in s:
        cls["repair_blocked_shortage"] += 1
        req_latest = t
        last_req = s
    elif s.startswith("off-Earth robotic repair"):
        cls["offearth_repair_other"] += 1
    elif "suffered catastrophic" in s:
        cls["catastrophic"] += 1
    else:
        cls["other"] += 1
print("\nreceipt classes:", dict(cls))
print("latest shortage receipt tick:", req_latest, "|", (last_req or "")[:220])
blocked = collections.Counter(t // 100 * 100 for t, s in rows if s.startswith("off-Earth robotic repair") and "requires" in s)
print("shortage receipts per 100-tick bucket:", sorted(blocked.items())[-8:])
ok = collections.Counter(t // 100 * 100 for t, s in rows if s.startswith("robotic repair restored"))
print("successful repairs per 100-tick bucket (last 8):", sorted(ok.items())[-8:])

# parts per successful repair (kWh and t parts from summary)
pp = re.compile(r"\(\+(\d+)%, ([\d.]+) kWh, ([\d.]+)t parts\)")
vals = []
for t, s in rows:
    m = pp.search(s)
    if m and s.startswith("robotic repair restored") and t >= 6000:
        vals.append((int(m.group(1)), float(m.group(2)), float(m.group(3))))
if vals:
    print(f"successful repairs since t6000: n={len(vals)} mean_gain%={sum(v[0] for v in vals)/len(vals):.2f} "
          f"mean_kWh={sum(v[1] for v in vals)/len(vals):.2f} mean_parts_t={sum(v[2] for v in vals)/len(vals):.3f}")

# ---------- duty-loss decomposition and regression test (last 300 canonical ticks)
prev = {}
canon = {}
for seq, p in con.execute("select seq, payload from packets where kind='telemetry_pulse' order by seq"):
    d = json.loads(p)["data"]
    canon[d["tick"]] = d
T = sorted(canon)
tnow = T[-1]


def duty_T(th):
    if th > 356.0:
        return 0.0
    return 1.0 if th <= 331.0 else max(0.1, 1.0 - (th - 331.0) / 13.0 * 0.8)


series = []
prev = {}
for t in T:
    d = canon[t]
    sDT = sDH = sD = n = sRev_dummy = 0.0
    nh = 0
    for a in d["assemblies"]:
        if not (a["label"] == "cfs_1" or a["label"].startswith("c2_")):
            continue
        hist = prev.get(a["assembly_id"], [a["bus_temp_k"], a["bus_temp_k"]])
        th = max(a["bus_temp_k"], hist[0], hist[1])
        prev[a["assembly_id"]] = [a["bus_temp_k"], hist[0]]
        if a["node_id"] != "leo_return" or a["in_transit"]:
            continue
        n += 1
        dT = duty_T(th)
        dH = 0.8 if a["health"] < 0.96 else 1.0
        sDT += dT
        sDH += dH
        sD += min(dT, dH)
        nh += a["health"] < 0.96
    series.append((t, n, sDT, sDH, sD, nh, d["orbital_compute_revenue_usd"]))

# revenue deltas and regression on ticks in last 300
rev = {}
for i in range(1, len(series)):
    t, n, sDT, sDH, sD, nh, oc = series[i]
    rev[t] = (oc - series[i - 1][6], n, sDT, sDH, sD, nh)
ts = [t for t in rev if t > tnow - 300]
ys = [rev[t][0] for t in ts]
xs = [rev[t][4] for t in ts]        # duty-scaled sat count (combined)
xn = [rev[t][1] for t in ts]        # active sat count
xh = [rev[t][1] - rev[t][5] for t in ts]  # healthy count

def ols(x, y):
    mx = sum(x) / len(x)
    my = sum(y) / len(y)
    sxx = sum((a - mx) ** 2 for a in x)
    sxy = sum((a - mx) * (b - my) for a, b in zip(x, y))
    b = sxy / sxx if sxx else float("nan")
    a = my - b * mx
    ssr = sum((yy - (a + b * xx)) ** 2 for xx, yy in zip(x, y))
    sst = sum((yy - my) ** 2 for yy in y)
    r2 = 1 - ssr / sst if sst else float("nan")
    return a, b, r2

print(f"\nregression over last {len(ts)} ticks (revenue delta per tick):")
print("  y=rev_t ~ a + b*(duty-scaled sat count)   ", ols(xs, ys))
print("  y=rev_t ~ a + b*(active sat count)        ", ols(xn, ys))
print("  y=rev_t ~ a + b*(healthy sat count >=0.96)", ols(xh, ys))
mean_n = sum(xn) / len(xn)
mean_sD = sum(xs) / len(xs)
print(f"  mean active sats={mean_n:.2f}, mean duty-scaled sats={mean_sD:.2f}, duty-scaled loss={(1-mean_sD/mean_n)*100:.2f}%")
sDT_mean = sum(rev[t][2] for t in ts) / len(ts)
sDH_mean = sum(rev[t][3] for t in ts) / len(ts)
print(f"  loss from T ramp only (331 K): {(1 - sDT_mean/mean_n)*100:.2f}%  | loss from health<0.96 cap only: {(1 - sDH_mean/mean_n)*100:.2f}%")
print(f"  mean revenue/tick over window={sum(ys)/len(ys):.0f}")

# ---------- stock series from RECONCILE (spares av t, parts t)
if recon:
    print("\nRECONCILE spares (line-time, nev, avionics_t, parts_t) first/last 3:")
    keys = sorted(recon)
    for k in keys[:3] + keys[-3:]:
        print(" ", recon[k])
