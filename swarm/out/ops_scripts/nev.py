import re, datetime as dt
W = "/tmp/ops_work/"
LOG = "/Users/piyush/projects/systems-of-intelligence/runtime/ops/fleet.log"
ISO = re.compile(r"^(\d{4}-\d\d-\d\dT[\d:.]+Z) (.*)$")
def ts(s): return dt.datetime.strptime(s, "%Y-%m-%dT%H:%M:%S.%fZ")
anchor = ts("2026-12-12T22:13:40.739Z"); anchor_t = 4600
recs = []; actions = []; repairs = []; alerts = []
for line in open(LOG, errors="replace"):
    m0 = ISO.match(line.rstrip("\n"))
    if not m0: continue
    t = ts(m0.group(1)); rest = m0.group(2)
    est = anchor_t + (t - anchor).total_seconds() / 2.5
    m = re.match(r"RECONCILE ok: nev (\d+) spares av ([\d.]+) parts (\d+)", rest)
    if m: recs.append((round(est), int(m.group(1)), float(m.group(2)), int(m.group(3))))
    if rest.startswith("RECONCILE") and "actions" in rest: actions.append((round(est), rest[:110]))
    if rest.startswith("REPAIR "): repairs.append(round(est))
    if rest.startswith("ALERT"): alerts.append((round(est), rest[:90]))
ser = {}
for line in open(W + "tick_d.tsv"):
    t, cash, orb, beam, debt, nasm, trans = line.rstrip("\n").split("\t"); ser[int(t)] = (float(cash), float(debt), int(nasm))
print("RECONCILE rows:", len(recs), "est ticks", recs[0][0], "->", recs[-1][0])
print("est_tick  nev  cash  debt($M)  nev-cash+debt  spares_av  parts  nasm")
for tk, nev, av, parts in recs[::4] + [recs[-1]]:
    t = min(ser, key=lambda x: abs(x - tk)) if tk <= 4766 else 4766
    cash, debt, nasm = ser[t]
    print(f"{tk:6d} {nev:>10d} {cash:>12.0f} {debt:5.2f} {nev-cash+debt*1e6:>12.0f} {av:5.2f} {parts:4d} {nasm}")
print("actions", len(actions), actions[:4])
print("alerts", len(alerts), alerts[-3:])
print("REPAIR est tick range", min(repairs), max(repairs), "n", len(repairs))
