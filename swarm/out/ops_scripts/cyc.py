import collections, statistics as st
W = "/tmp/ops_work/"
ser = {}
for line in open(W + "tick_d.tsv"):
    t, cash, orb, beam, debt, nasm, trans = line.rstrip("\n").split("\t"); ser[int(t)] = float(orb)
last = max(ser)
rows = collections.defaultdict(dict); tier = collections.Counter(); tier_b = collections.Counter(); transit = collections.Counter()
for line in open(W + "asm_raw.tsv"):
    f = line.rstrip("\n").split("\t"); t = int(f[0])
    if t <= last - 300: continue
    if f[1].startswith("c2_") or f[1].startswith("cfs_"):
        rows[f[1]][t] = float(f[4]); tier[f[9]] += 1
    if f[1].startswith("beamer"): tier_b[f[9]] += 1
    transit[f[10]] += 1
print("C link tiers (last 300):", dict(tier)); print("B link tiers:", dict(tier_b)); print("transit flags:", dict(transit))
# per-assembly periodicity: mean deviation by tick mod 3 within each assembly, averaged over assemblies
dev = {0:[],1:[],2:[]}; amp=[]
for lab, ts in rows.items():
    tl = sorted(ts); 
    if len(tl) < 50: continue
    m = st.mean(ts.values())
    byr = {k: [ts[t]-m for t in tl if t%3==k] for k in (0,1,2)}
    means = {k: st.mean(v) for k,v in byr.items()}
    amp.append(max(means.values()) - min(means.values()))
    for k in (0,1,2): dev[k].append(means[k])
print("per-assembly phase amplitude (max-min of tick mod 3 mean temp): median {:.2f} K, max {:.2f} K".format(st.median(amp), max(amp)))
print("cross-assembly mean of phase means:", {k: round(st.mean(v),2) for k,v in dev.items()})
# implied output vs tier: ticks with output > 130
hi = [t for t in ser if t> last-300 and t-1 in ser]
imp = {t: (ser[t]-ser[t-1]) for t in hi}
print("orb_d > 130 * price? sample: ticks where orb_d > 10,600:", sum(1 for t in hi if imp[t] > 10600), "of", len(hi))
print("orb_d quantiles (last 300):", [round(sorted(imp.values())[int(q*len(imp))]) for q in (0.05,0.25,0.5,0.75,0.95)])
