import json, collections, statistics as st
W = "/tmp/ops_work/"
# tick series (dedupe keep last)
ser = {}
for line in open(W + "tick_d.tsv"):
    t, cash, orb, beam, debt, nasm, trans = line.rstrip("\n").split("\t")
    ser[int(t)] = dict(cash=float(cash), orb=float(orb), beam=float(beam), debt=float(debt), nasm=int(nasm))
ticks = sorted(ser)
asm = collections.defaultdict(dict)  # tick -> label -> rec
for line in open(W + "asm_raw.tsv"):
    f = line.rstrip("\n").split("\t")
    t = int(f[0]); asm[t][f[1]] = dict(node=f[2], health=float(f[3]), temp=float(f[4]), pr=float(f[5]),
        batt=float(f[6]), fuel=float(f[7]), fault=f[8], tier=f[9], transit=f[10])
def kind(l):
    if l.startswith("c2_") or l.startswith("cfs_"): return "C"
    if l.startswith("beamer"): return "B"
    if l.startswith("relay"): return "R"
    return "O"
# per-tick counts (non-transit, at leo or any node)
cnt = {}
for t in ticks:
    c = collections.Counter(); 
    for l, r in asm.get(t, {}).items():
        if r["transit"] in ("true","True","1"): c["transit"] += 1; continue
        c[kind(l)] += 1
    cnt[t] = c
last = ticks[-1]
print("last tick", last, "ticks", len(ticks), "first", ticks[0])
print("last-tick composition", dict(cnt[last]), "asm", len(asm[last]))
d = {}
for i in range(1, len(ticks)):
    t, p = ticks[i], ticks[i-1]
    if t - p != 1: continue
    d[t] = dict(orb=ser[t]["orb"]-ser[p]["orb"], beam=ser[t]["beam"]-ser[p]["beam"])
print("tick  orbRev/tick  beamRev/tick  nC  nB  orb/C  beam/B")
for w0 in range(0, last+1, 500):
    ts = [t for t in d if w0 < t <= w0+500]
    if not ts: continue
    o = st.mean(d[t]["orb"] for t in ts); b = st.mean(d[t]["beam"] for t in ts)
    nc = st.mean(cnt[t]["C"] for t in ts); nb = st.mean(cnt[t]["B"] for t in ts)
    print(f"{w0:5d}-{w0+500:5d} {o:12.0f} {b:12.0f} {nc:5.1f} {nb:5.1f} {o/nc if nc else 0:8.1f} {b/nb if nb else 0:8.1f}")
for W_ in (100, 300, 1000):
    ts = [t for t in d if t > last - W_]
    o = sum(d[t]["orb"] for t in ts); b = sum(d[t]["beam"] for t in ts)
    sc = sum(cnt[t]["C"] for t in ts); sb = sum(cnt[t]["B"] for t in ts)
    half = [t for t in ts if t <= last - W_//2]; h2 = [t for t in ts if t > last - W_//2]
    def per(tl, k):
        num = sum(d[t][k] for t in tl); den = sum(cnt[t]["C" if k=="orb" else "B"] for t in tl)
        return num/den if den else 0
    print(f"W={W_}: orb/tick {o/len(ts):.0f}, beam/tick {b/len(ts):.0f}, avg C {sc/len(ts):.1f}, avg B {sb/len(ts):.1f}, "
          f"per-C-sat/tick {per(ts,'orb'):.1f}, per-B/tick {per(ts,'beam'):.1f}; first half C {per(half,'orb'):.1f} B {per(half,'beam'):.1f} -> second half C {per(h2,'orb'):.1f} B {per(h2,'beam'):.1f}")
