#!/usr/bin/env python3
# Read-only ops audit helper for swarm/out/ops.md.
# Usage: python3 -I analyze_ops.py <state.db> <fleet.log> <macro.json>
# Canonical timeline: server rollbacks replay ticks, so the LAST telemetry row per tick wins.
import sqlite3, json, re, sys, statistics as st, collections

DB, LOG, MACRO = sys.argv[1], sys.argv[2], sys.argv[3]
con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)

canon = {}
for seq, p in con.execute("select seq, payload from packets where kind='telemetry_pulse' order by seq"):
    d = json.loads(p)["data"]
    canon[d["tick"]] = d
T = sorted(canon)
print(f"canonical ticks {T[0]}..{T[-1]} n={len(T)} contiguous={T == list(range(T[0], T[-1] + 1))}")


def role(label):
    if label == "cfs_1" or label.startswith("c2_"):
        return "C"
    if label.startswith("beamer_"):
        return "B"
    return "O"


def v4_duty(th, health):
    # compute_sat_v4.py: ramp from 331 K, zero above 356 K, cap 0.8 when health < 0.96 (battery assumed full)
    duty = 1.0
    if th > 331.0:
        duty = max(0.1, 1.0 - (th - 331.0) / 13.0 * 0.8)
    if th > 356.0:
        duty = 0.0
    if health < 0.96:
        duty = min(duty, 0.8)
    return duty


def beamer_duty(t):
    # beamer_sat.py: 0.35 in (335,345], 0 above 345
    if t > 345.0:
        return 0.0
    if t > 335.0:
        return 0.35
    return 1.0


def phys_factor(t):
    # PHYSICS_SPEC 5: compute junction factor 1.0 to 335 K, linear to 0 at 385 K
    if t <= 335.0:
        return 1.0
    return max(0.0, 1.0 - (t - 335.0) / 50.0)


prev = {}
rows = {}
for t in T:
    d = canon[t]
    r = dict(nC=0, nB=0, sumDutyC=0.0, sumPhysC=0.0, sumPrC=0.0, prLtC=0, T331C=0, T335C=0, Hlt96C=0,
             sumHC=0.0, sumDutyB=0.0, sumPrB=0.0, T335B=0, Hlt96B=0, sumTC=0.0, sumTB=0.0,
             oc=d["orbital_compute_revenue_usd"], bc=d["beamed_power_revenue_usd"],
             cash=d["cash"], debt=d["credit_debt"], nAsm=len(d["assemblies"]))
    for a in d["assemblies"]:
        rl = role(a["label"])
        hist = prev.get(a["assembly_id"], [a["bus_temp_k"], a["bus_temp_k"]])
        th = max(a["bus_temp_k"], hist[0], hist[1])
        prev[a["assembly_id"]] = [a["bus_temp_k"], hist[0]]
        if a["node_id"] != "leo_return" or a["in_transit"]:
            continue
        pr = min(1.0, max(0.0, float(a["power_ratio"])))
        h = a["health"]
        if rl == "C":
            r["nC"] += 1
            r["sumDutyC"] += v4_duty(th, h)
            r["sumPhysC"] += phys_factor(a["bus_temp_k"])
            r["sumPrC"] += pr
            r["prLtC"] += pr < 1.0
            r["T331C"] += th > 331.0
            r["T335C"] += a["bus_temp_k"] > 335.0
            r["Hlt96C"] += h < 0.96
            r["sumHC"] += h
            r["sumTC"] += a["bus_temp_k"]
        elif rl == "B":
            r["nB"] += 1
            r["sumDutyB"] += beamer_duty(a["bus_temp_k"])
            r["sumPrB"] += pr
            r["T335B"] += a["bus_temp_k"] > 335.0
            r["Hlt96B"] += h < 0.96
            r["sumTB"] += a["bus_temp_k"]
    rows[t] = r

# per-tick deltas (revenue and cash flow)
for t in T[1:]:
    p, c = rows[t - 1], rows[t]
    c["doc"] = c["oc"] - p["oc"]
    c["dbc"] = c["bc"] - p["bc"]
    c["dcash"] = c["cash"] - p["cash"]
neg = sum(1 for t in T[1:] if rows[t]["doc"] < -1 or rows[t]["dbc"] < -1)
print(f"negative revenue deltas after canonicalisation: {neg}")
tnow = T[-1]
print(f"tick now (DB) = {tnow}; latest cash={rows[tnow]['cash']:.0f} credit_debt={rows[tnow]['debt']} nC={rows[tnow]['nC']} nB={rows[tnow]['nB']}")


def window(ts):
    R = [rows[t] for t in ts]
    n = len(ts)
    sC = sum(r["nC"] for r in R) or 1
    sB = sum(r["nB"] for r in R) or 1
    doc = sum(r["doc"] for r in R)
    dbc = sum(r["dbc"] for r in R)
    out = dict(ticks=n, nC_avg=sum(r["nC"] for r in R) / n, nB_avg=sum(r["nB"] for r in R) / n,
               oc_per_tick=doc / n, bc_per_tick=dbc / n,
               oc_per_Csat=doc / sC, bc_per_Beam=dbc / sB,
               cash_per_tick=sum(r["dcash"] for r in R) / n,
               v4_loss_C=1 - sum(r["sumDutyC"] for r in R) / sC,
               phys_loss_C=1 - sum(r["sumPhysC"] for r in R) / sC,
               pr_loss_C=1 - sum(r["sumPrC"] for r in R) / sC,
               frac_pr_lt1_C=sum(r["prLtC"] for r in R) / sC,
               frac_T_gt331_C=sum(r["T331C"] for r in R) / sC,
               frac_T_gt335_C=sum(r["T335C"] for r in R) / sC,
               frac_health_lt096_C=sum(r["Hlt96C"] for r in R) / sC,
               mean_health_C=sum(r["sumHC"] for r in R) / sC,
               mean_T_C=sum(r["sumTC"] for r in R) / sC,
               beam_duty_loss=1 - sum(r["sumDutyB"] for r in R) / sB,
               pr_loss_B=1 - sum(r["sumPrB"] for r in R) / sB,
               frac_T_gt335_B=sum(r["T335B"] for r in R) / sB,
               frac_health_lt096_B=sum(r["Hlt96B"] for r in R) / sB,
               mean_T_B=sum(r["sumTB"] for r in R) / sB)
    return out


print("\n== windows (last W canonical ticks) ==")
for W in (100, 300, 1000):
    w = window(T[-W:])
    print(f"W={W}")
    for k, v in w.items():
        print(f"  {k}: {v:.4f}" if isinstance(v, float) else f"  {k}: {v}")

print("\n== 100-tick buckets, last 1000 ticks ==")
print("bucket_end  nC    nB    oc/Csat   bc/Beam   oc/tick    bc/tick   v4loss_C pr_loss_C prLt1_C T>335_C Hlt96_C T>335_B")
for end in range(tnow - 900, tnow + 1, 100):
    ts = [t for t in T if end - 100 < t <= end]
    if len(ts) < 50:
        continue
    w = window(ts)
    print(f"{end:>8} {w['nC_avg']:5.1f} {w['nB_avg']:5.1f} {w['oc_per_Csat']:9.1f} {w['bc_per_Beam']:9.1f} "
          f"{w['oc_per_tick']:10.0f} {w['bc_per_tick']:9.0f} {w['v4_loss_C']:8.4f} {w['pr_loss_C']:8.4f} "
          f"{w['frac_pr_lt1_C']:6.3f} {w['frac_T_gt335_C']:7.3f} {w['frac_health_lt096_C']:7.3f} {w['frac_T_gt335_B']:7.3f}")

print("\n== 3-tick phase (t mod 3), last 300 ticks ==")
ts = T[-300:]
for ph in range(3):
    sub = [t for t in ts if t % 3 == ph]
    w = window(sub)
    print(f"phase {ph}: oc/Csat={w['oc_per_Csat']:.1f} bc/Beam={w['bc_per_Beam']:.1f} "
          f"meanT_C={w['mean_T_C']:.2f} pr_loss_C={w['pr_loss_C']:.4f} meanT_B={w['mean_T_B']:.2f}")

# ---- repairs from fleet.log (unique asm,tick) and receipts (unique tick,summary, last seq)
rep = set()
types = collections.Counter()
samples = {}
for line in open(LOG, errors="replace"):
    m = re.search(r"POST fleet-repair-(asm-\d+)-(\d+) -> (\d+)", line)
    if m:
        rep.add((m.group(1), int(m.group(2))))
    parts_ = line.split()
    if len(parts_) > 1:
        key = parts_[1]
        types[key] += 1
        samples.setdefault(key, line.strip()[:200])
print(f"\nfleet.log unique repair POSTs={len(rep)}  tick range {min(t for _, t in rep)}..{max(t for _, t in rep)}")
print("fleet.log line types:")
for k, v in types.most_common(12):
    print(f"  {v:6d} {k}  e.g. {samples[k]}")

rc = {}
for seq, p in con.execute("select seq, payload from packets where kind='action_receipt' order by seq"):
    d = json.loads(p)["data"]
    rc[(d["tick"], d["summary"])] = (seq, d)
ptn_parts = re.compile(r"([\d.]+)t parts")
ptn_av = re.compile(r"([\d.]+)t avionics")
parts_by_tick = collections.Counter()
av_by_tick = collections.Counter()
nrep = collections.Counter()
for (t, s), (seq, d) in rc.items():
    if s.startswith("robotic repair restored"):
        nrep[t] += 1
        m = ptn_parts.search(s)
        if m:
            parts_by_tick[t] += float(m.group(1))
    if "avionics" in s.lower():
        m = ptn_av.search(s)
        if m:
            av_by_tick[t] += float(m.group(1))
print("\nrepair receipts sample:", [s for (t, s) in list(rc)[:0]])
print(f"unique repair receipts={sum(nrep.values())}  parts_t_total={sum(parts_by_tick.values()):.2f}  "
      f"avionics_t_total={sum(av_by_tick.values()):.2f}")
for W in (100, 300, 1000):
    lo = tnow - W
    pr_ = sum(v for t, v in parts_by_tick.items() if t > lo)
    rr = sum(v for t, v in nrep.items() if t > lo)
    av = sum(v for t, v in av_by_tick.items() if t > lo)
    rp = sum(1 for a, t in rep if t > lo)
    print(f"  last {W}: repairs(receipts)={rr} repairs(log)={rp} parts_t={pr_:.2f} parts_t/100={pr_*100/W:.2f} avionics_t/100={av*100/W:.3f}")
examples = [s for (t, s) in rc if "avionics" in s.lower()][:3]
for s in examples:
    print("  avionics example:", s[:200])

# ---- macro marginal analysis
macro = json.load(open(MACRO))["macro_economy"]["sectors"]
print("\n== macro ==")
for key in ("orbital_compute", "beamed_energy"):
    s = macro[key]
    print(key, {k: s[k] for k in ("base_price_usd", "clearing_price_usd", "demand_capacity", "tick_world_supply")})
