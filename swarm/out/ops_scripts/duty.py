import collections, statistics as st
W = "/tmp/ops_work/"
ser = {}
for line in open(W + "tick_d.tsv"):
    t, cash, orb, beam, debt, nasm, trans = line.rstrip("\n").split("\t"); ser[int(t)] = 1
last = max(ser)
series = collections.defaultdict(dict)
for line in open(W + "asm_raw.tsv"):
    f = line.rstrip("\n").split("\t")
    if f[1].startswith("c2_") or f[1].startswith("cfs_"):
        series[f[1]][int(f[0])] = (float(f[4]), float(f[3]))
def v4_duty(temps, health):
    t1 = t2 = None; out = []
    for i, (t, h) in enumerate(zip(temps, health)):
        if t1 is None: t1 = t
        if t2 is None: t2 = t1
        th = max(t, t1, t2); t2 = t1; t1 = t
        duty = 1.0
        if th > 331.0: duty = 1.0 - (th - 331.0) / 13.0 * 0.8
        duty = max(duty, 0.1)
        if t > 346.0 or th > 356.0: duty = 0.0
        if h < 0.96: duty = min(duty, 0.8)
        out.append(duty)
    return out
def icd_factor(t):
    if t <= 335: return 1.0
    if t >= 385: return 0.0
    return 1 - (t - 335) / 50
for W_ in (100, 300, 1000):
    lo = last - W_
    v4 = []; v4_throttle_only = []; icd = []; repair_only = []
    for lab, s in series.items():
        ts = sorted(s)
        temps = [s[t][0] for t in ts]; hs = [s[t][1] for t in ts]
        d = v4_duty(temps, hs)
        for t, dd, tt, hh in zip(ts, d, temps, hs):
            if t <= lo: continue
            v4.append(dd); icd.append(icd_factor(tt))
            th_only = v4_duty([tt], [1.0])[0]
            v4_throttle_only.append(th_only); repair_only.append(0.8 if hh < 0.96 else 1.0)
    n = len(v4)
    print(f"W={W_}: C sat-ticks={n}; v4 mean duty={st.mean(v4):.4f} (loss {1-st.mean(v4):.4f}); "
          f"thermal-only v4 loss(single-tick approx)={1-st.mean(v4_throttle_only):.4f}; repair-cap-only loss={1-st.mean(repair_only):.4f}; "
          f"ICD-factor loss={1-st.mean(icd):.4f}")
    print(f"   v4 duty<1 share={sum(1 for x in v4 if x<1)/n:.3f}; mean raw 2-cluster-sat PFLOP at 4.5/cluster: v4={9*st.mean(v4):.2f} ICD={9*st.mean(icd):.2f} nominal={9:.2f}")
