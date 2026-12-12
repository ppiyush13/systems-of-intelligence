import json, collections, statistics as st, bisect
W = "/tmp/ops_work/"
ser = {}
for line in open(W + "tick_d.tsv"):
    t, cash, orb, beam, debt, nasm, trans = line.rstrip("\n").split("\t")
    ser[int(t)] = dict(orb=float(orb), beam=float(beam))
ticks = sorted(ser); last = ticks[-1]
asm = collections.defaultdict(dict)
for line in open(W + "asm_raw.tsv"):
    f = line.rstrip("\n").split("\t"); asm[int(f[0])][f[1]] = dict(health=float(f[3]), temp=float(f[4]), pr=float(f[5]), batt=float(f[6]), transit=f[10])
# STATUS price history
stat = [json.loads(l) for l in open(W + "status.jsonl")]
sp = [(s[0], s[9], s[10]) for s in stat]  # tick, price, worldSupply
def price_at(t):
    xs = [s[0] for s in sp]
    i = bisect.bisect_left(xs, t)
    if i == 0: return sp[0][1]
    if i >= len(sp): return sp[-1][1]
    (t0,p0,_),(t1,p1,_) = sp[i-1], sp[i]
    return p0 + (p1-p0)*(t-t0)/(t1-t0)
print("STATUS ticks", sp[0][0], "->", sp[-1][0], "price", round(sp[0][1],1), "->", round(sp[-1][1],1))
def kind(l):
    if l.startswith("c2_") or l.startswith("cfs_"): return "C"
    if l.startswith("beamer"): return "B"
    return None
for W_ in (100, 300, 1000):
    ts = [t for t in ticks if t > last - W_ and t in asm and t-1 in ser]
    impl = []
    for t in ts:
        if t-1 not in ser or t not in ser: continue
        p = price_at(t)
        impl.append(((ser[t]["orb"] - ser[t-1]["orb"]) / p if p else 0))
    rec = {"C": [], "B": []}
    for t in ts:
        for l, r in asm[t].items():
            k = kind(l)
            if k and r["transit"] not in ("true","True","1"): rec[k].append((t, r))
    print(f"\n== window {W_} ticks ({last-W_},{last}] ==")
    print(f"implied PFLOP/tick (orb_d/price_interp): mean {st.mean(impl):.1f}, median {st.median(impl):.1f}, min {min(impl):.1f}, max {max(impl):.1f}, share at 124-126: {sum(1 for x in impl if 124<=x<=126)/len(impl):.2f}")
    for k in ("C","B"):
        R = rec[k]
        if not R: continue
        pr = [r["pr"] for _,r in R]; tp = [r["temp"] for _,r in R]; h = [r["health"] for _,r in R]; b = [r["batt"] for _,r in R]
        print(f"{k}: n={len(R)} mean_pr={st.mean(pr):.3f} loss_pr(1-pr)={1-st.mean(pr):.3f} frac_pr<1={sum(x<1 for x in pr)/len(pr):.2f} "
              f"temp mean={st.mean(tp):.1f} p90={sorted(tp)[int(.9*len(tp))]:.1f} max={max(tp):.1f} frac>331={sum(x>331 for x in tp)/len(tp):.2f} "
              f"frac>335={sum(x>335 for x in tp)/len(tp):.2f} frac>345={sum(x>345 for x in tp)/len(tp):.3f} frac>346={sum(x>346 for x in tp)/len(tp):.3f} "
              f"health mean={st.mean(h):.3f} frac<0.96={sum(x<0.96 for x in h)/len(h):.2f} batt mean={st.mean(b):.1f} frac<60kWh={sum(x<60 for x in b)/len(b):.2f}")
        for m in (0,1,2):
            sub = [r for t,r in R if t % 3 == m]
            print(f"   tick%3=={m}: n={len(sub)} mean_temp={st.mean(x['temp'] for x in sub):.1f} mean_pr={st.mean(x['pr'] for x in sub):.3f} frac_pr<1={sum(x['pr']<1 for x in sub)/len(sub):.2f}")
