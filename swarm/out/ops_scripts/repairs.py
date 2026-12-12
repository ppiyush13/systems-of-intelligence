import re, sys, json, collections
rows = []
for line in open(sys.argv[1]):
    tick, payload = line.rstrip("\n").split("\t", 1)
    d = json.loads(payload)["data"]
    s = d.get("summary", "")
    m = re.search(r"restored (asm-\d+) to (\d+)% \(\+(\d+)%, ([\d.]+) kWh, ([\d.]+)t parts(?:, ([\d.]+)t avionics)?", s)
    rows.append((int(tick), s, m.groups() if m else None))
print("receipts", len(rows), "ticks", min(r[0] for r in rows), max(r[0] for r in rows))
by = collections.Counter()
parts = collections.defaultdict(float); kwh = collections.defaultdict(float); av = collections.defaultdict(float); n = collections.Counter()
for t, s, g in rows:
    if g is None:
        by["unparsed"] += 1
        if by["unparsed"] <= 5: print("UNPARSED", t, s[:160])
        continue
    w = t // 100 * 100
    n[w] += 1; parts[w] += float(g[4]); kwh[w] += float(g[3]); av[w] += float(g[5] or 0)
for w in sorted(n):
    print(f"ticks {w}-{w+99}: repairs={n[w]} parts_t={parts[w]:.2f} kWh={kwh[w]:.1f} avionics_t={av[w]:.2f}")
