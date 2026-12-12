# Ops audit: LEO fleet economics (co-36918)

**Bottom line**
1. Compute revenue is pinned at the downlink cap, not by the sats: ~125 PFLOP/tick × $80.8 = $10.1K/tick, while 26 two-cluster sats have 234 PFLOP nominal. About $7.3K/tick (≈49% of gross fleet revenue) is stranded behind the pass bandwidth.
2. Thermal and repair duty losses are real on paper (v4 replay: 10.9–13.0% of compute duty) but cost $0 today because the cap binds. Power ratio is 1.000 in every sample; the "3-tick hot cycle" is not in the telemetry. Fix the cap before tuning the duty curves.
3. At the current macro curve, a new compute sat earns $0/tick until the cap is lifted (then ~$560–650/tick net), and a new beamer earns ~$192/tick net. Beamers still pay back; the $486K compute unit stops paying back at t≈9,200–9,330 only if the cap is lifted. Beamers stop paying back at t≈8,050 (≈7,935 with O&M).
4. Repairs burn ~19.5 t parts per 100 ticks (≈$0.7K/tick at Earth buy price, ≈4.7% of gross revenue). Avionics is at 0.00–0.02 t in stock and only 1.9 t has ever gone into repairs. Parts reads 168–320 t in the depot, but a repair at leo_return saw 0.12 t against a 0.5 t requirement (t4488–4494).
5. NEV tracks cash 1:1. The non-cash part (NEV − cash) is ~$7.5–8.0M for 46–48 sats plus depot. No cash-to-asset conversion raises NEV by itself: each deployed sat costs ~$375K of NEV (−$486K cash, +~$110K appraised, ESTIMATE).

Scope: DB snapshot exported at t4766 (live DB continues); macro curves from /v1/market/macro at t4761 (same session as /v1/health, tick 4761); fleet.log timestamps mapped to ticks at 2.5 s/tick, which runs to est. t4844. Fleet composition is 26 compute + 20 beamers + 1 relay = 47 at t4766, not the 26 + 14 in the brief.

Tags: **[M: source]** = measured from the named file/command; **[E]** = estimate. Scripts: `swarm/out/ops_scripts/` (run with `python3 -I`; they read `/tmp/ops_work/*.tsv`, produced by the sqlite export commands in section 0).

---

## 0. Data and method

- `runtime/local/state.db` is `packets` (no `telemetry_pulse` table). `kind='telemetry_pulse'`, payload `.data` has cumulative `cash`, `orbital_compute_revenue_usd`, `beamed_power_revenue_usd`, `credit_debt`, and `assemblies[]` with `label, health, bus_temp_k, power_ratio, battery_kwh, fuel_t, in_transit, link_tier`. [M: `sqlite3 -readonly ... kind='telemetry_pulse'`]
- Revenue fields are cumulative; per-tick = first difference. No negative revenue diffs in 4,766 ticks. Cash does go down (350 ticks), as expected. [M: `econ.py`]
- Pulses cover ticks 1–4766 (4,914 rows; 151 duplicate ticks, deduped keep-last). [M]
- Compute = labels `c2_*`, `cfs_1`; beamer = `beamer_*` (incl. `beamer_meo1`); relay = `relay_1`. [M: per-tick counts at t4766: C 26, B 20, R 1]
- `/v1/market/macro` at t4761: `orbital_compute` clearing $80.78, world supply 1,107.6 PFLOP-tick, demand capacity (Q_cap) 107.85; `beamed_energy` $132.33, supply 552.6 MWh, Q_cap 136.7. Price formula check: 620/(1+0.65×1107.6/107.85) = 80.78 ✓. [M: `curl .../v1/market/macro`]

## 1. Revenue per sat and per beamer (Q1)

| Window (ticks) | Orbital rev/tick | Beamer rev/tick | Avg C | Avg B | Rev/compute sat/tick | Rev/beamer/tick | First half → second half (C / B) |
|---|---|---|---|---|---|---|---|
| last 100 (4667–4766) | $10,951 | $3,937 | 26.0 | 19.2 | **$421** | **$205** | 422 → 420 / 209 → 201 |
| last 300 (4467–4766) | $11,060 | $4,119 | 26.0 | 19.1 | **$425** | **$216** | 428 → 423 / 221 → 212 |
| last 1000 (3767–4766) | $12,031 | $4,101 | 26.0 | 16.1 | **$463** | **$255** | 505 → 420 / 302 → 219 |

[M: `econ.py`]

Trend:
- Per-sat revenue has fallen ~17% since t3767 (505 → 420). The fleet is fixed at 26 sats, so the drop is price-driven. Revenue ≈ price × ~125–135 PFLOP delivered. STATUS price fell $265 (t2650) → $187 (t2900) → $145 (t3500) → $103 (t4100) → $80–84 (t4400–4750). [M: `status.jsonl` parsed from `fleet.log` STATUS lines]
- Beamer revenue per unit is down ~30% over the last 1000 ticks (302 → 219 per half-window). Beamer output is steady at ~1.51 MWh/unit/tick [E: $3,994 / $132.33 / 20 units]. The drop is price: beamed energy $132 now vs $366 (t3110) and $427 (t2754) per decisions F4/F1.
- Compute output is flat at 125–135 PFLOP/tick (see §2). Revenue regimes in the last 100 ticks: 71% at base (~$10.0K, 125 PFLOP at current price), 24% bursts (~$13.0K, ~160 PFLOP), 5% low (~$9.2K, ~115 PFLOP). [M: per-tick diffs; PFLOP = diff / price, price interpolated, E]

## 2. Output losses (Q2)

### 2a. Measured (telemetry, C = 26 compute sats, B = 20 beamers)

| Metric | C last 100 | C last 300 | C last 1000 | B last 1000 |
|---|---|---|---|---|
| sat-ticks sampled | 2,600 | 7,800 | 26,000 | 16,066 |
| mean power_ratio | 1.000 | 1.000 | 1.000 | 1.000 |
| sat-ticks with power_ratio < 1 | 0% | 0% | 0% | 0% |
| mean bus temp (K) | 327.2 | 326.7 | 326.3 | 293.1 |
| p90 bus temp (K) | 333.5 | 333.2 | 333.3 | 294.9 |
| max bus temp (K) | 334.5 | 334.5 | 335.1 | 438.7 (old `beamer_sat_1`, t1738–1829) |
| share > 331 K (v4 ramp start) | 22% | 17% | 17% | 0% |
| share > 335 K (ICD junction derate start) | 0% | 0% | ~0% | 0% |
| share > 346 K (v4 hard stop) | 0% | 0% | 0% | 0% |
| health < 0.96 (v4 repair duty cap) | 6% | 27% | 28% | 34% |
| battery_kwh < 60 | 0% | 0% | 0% | n/a (960 kWh) |

[M: `thermal.py`; `beamer_sat_1` event: `asm_raw.tsv` rows t1738–1829]

- **3-tick cycle is not present.** Per-assembly mean temperature by tick mod 3: median amplitude 0.17 K, max 0.41 K across 26 sats. Pooled means: 326.3 / 326.3 / 326.3 K. Revenue autocorrelation: lag-3 0.968 vs lag-1 0.968; regimes persist in runs of 3–15 ticks. The "every third tick hot" claim in `compute_sat_v4.py` header is not visible in the telemetry. [M: `cyc.py`]
- **Eclipse/pass losses are not visible** in the telemetry: power_ratio is 1.000 everywhere and battery never falls below 60 kWh. Eclipse loss measured: 0. [M]

### 2b. Replay of the v4 duty logic on measured temps and health [E]

Replaying `compute_sat_v4.py` step_site per assembly (3-tick rolling max, 331 K ramp, 346 K / 356 K stop, 0.8 duty cap when health < 0.96, battery never binding):

| Window | Thermal ramp loss (v4, 331 K) | Repair duty-cap loss (health < 0.96 → 0.8) | Combined v4 duty loss | ICD junction factor loss |
|---|---|---|---|---|
| last 100 | 9.8% | 1.1% | 10.9% | 0% |
| last 300 | 7.5% | 5.3% | 12.9% | 0% |
| last 1000 | 7.5% | 5.6% | 13.0% | 0% |

[M inputs: `asm_raw.tsv`; E: the duty is applied to compute output. Unverified: `ACTIONS_REF.md` defines `set_policy.duty_cycle` only as 0–1.5; `PHYSICS_SPEC §5` defines compute output via a temperature junction factor (1.0 up to 335 K), not via duty. Whether the server multiplies compute output by duty is not in any ICD. This is the first thing to settle.]

### 2c. Why the losses cost $0 today: the downlink cap binds

- Compute output per ICD: min(raw, pass_bandwidth/1200) per PFLOP. 150 Mbps pass / 1200 = **125 PFLOP/tick**. [M: `PHYSICS_SPEC §5`]
- At t4761, orbital revenue = $10,097 = 125.0 × $80.78. [M: `tick_d.tsv`, macro]
- Raw nominal: 26 sats × 2 clusters × 4.5 PFLOP = **234 PFLOP**. Stranded above the cap: **109 PFLOP** = 47% of raw.
- Even after the v4 loss (×0.87), raw is ~204 PFLOP > 125. So no temperature or duty loss reduces revenue. [E]
- Exact value of lifting the cap to raw: +$7.3K/tick (price feedback included, ΔP from the macro curve). [E: `(234 × P(Q+109)) − 125 × P(Q)`, P(Q+109)=$74.9 → $17.4K vs $10.1K]
- Relay-boosted cap (ICD ×1.35 = 168.75 PFLOP): +$3.1K/tick at current curve [E]. The 13.0K bursts (~160 PFLOP) match this regime, but bursts also appear before relay_1 existed (37 of 91 pre-t4691 ticks above $11.5K). Relay_1's effect is not isolated by this data. [M: `tick_d.tsv`, relay_1 first tick 4691 in pulses]

### 2d. Proposed parameter changes (expected gains are upper bounds, valid only when cap > raw after the change)

| # | File / lines | Change | Expected gain | Gain today |
|---|---|---|---|---|
| P1 | `compute_sat_v4.py` L33–35 (`th > 331` ramp), L35 slope `0.8/13` | Start ramp at 335 K (ICD junction start) and use the ICD slope (1.0 over 50 K, 335→385). | +7.5–9.8% of raw ≈ +17.6 PFLOP ≈ **+$1.4K/tick** when cap ≥ 234 | $0 |
| P2 | `compute_sat_v4.py` L43–49 (repair duty cap 0.8, 0.45 on battery < 60%) | Cap duty only when `battery_kwh < 30` (repair needs 5.2 kWh per +8%; battery has been ≥ 60 kWh in all 26k sat-ticks). | +5.6% of raw ≈ +13 PFLOP ≈ **+$1.0K/tick** when cap ≥ 234 | $0 |
| P3 | `compute_sat_v4.py` L26–31 (rolling max of last 3 temps) | Use current `bus_temp_k` only, since the 3-tick cycle is absent. Single-tick ramp loss is 2.5–3.3% vs 7.5–9.8% rolling. | +5–6 raw points ≈ **+$0.4–0.6K/tick** when cap ≥ 234 | $0 |
| P4 | `beamer_sat.py` L27–34 (335/345 K ramp) | No change. Beamers run at 293 K; thresholds never reached; loss 0. | 0 | 0 |
| P5 | Pass bandwidth (not a file): a second comms relay, or confirm relay_1 is boosting passes | Lift cap from 125 toward 168.75 (ICD ×1.35) or to raw 234. Relay kit ~$65K (decisions F6). | +$3.1K/tick (×1.35) up to +$7.3K/tick (to raw) | up to +$3.1K/tick |

Priority: P5 first. Parameter changes P1–P3 are worth $0 until the cap exceeds ~204 PFLOP. A relay at ~$65K against +$3.1K/tick pays back in ~21 ticks [E]. Whether relay_1 is already giving the boost is unresolved (see §6).

Also: 27% of compute sat-ticks sit below 0.96 health; repair receipts are absent in t4100–4299 despite this, so either repairs run onboard without receipts or they are blocked. Not resolved here.

## 3. Parts and avionics burn (Q3)

Repair receipts parsed from `action_receipt` (`robotic repair restored asm-X to 100% (+8%, 5.2 kWh, Xt parts)`): 1,076 receipts, t1463–4680, matching the 1,076 `REPAIR` lines in `fleet.log`. [M: `repairs.py`]

| Ticks | Repairs | Parts consumed (t) | kWh | Avionics (t) |
|---|---|---|---|---|
| 3800–3899 | 90 | 31.85 | 468 | 0 |
| 3900–3999 | 49 | 17.43 | 255 | 0 |
| 4000–4099 | 40 | 14.18 | 208 | 0 |
| 4100–4299 | 0 | 0 | 0 | 0 |
| 4300–4399 | 104 | 38.70 | 570 | 0 |
| 4400–4499 | 162 | 55.14 | 875 | 0 |
| 4500–4599 | 48 | 16.61 | 250 | 0 |
| 4600–4680 | 12 | 4.29 | 62 | 0 |
| **3766–4680 total** | **505** | **178.2** | **2,688** | **0** |

- Parts per repair: 0.353 t; per 100 ticks: **19.5 t** (over 914 ticks). Per sat: 0.42 t/100 ticks (46 sats).
- Cost: $3,570/t buy (catalog `structural_parts`) → **$697/tick** fleet ≈ 4.7% of gross ~$14.9K/tick. Fabricator route (1.4 t metals + 0.3 t Si → 1.25 t parts; catalog $1,313/t, $1,800/t) ≈ $1.9K/t → ~$370/tick. [E]
- Avionics: 1.86 t consumed by repairs in total (t2600–2799 only), ~$56K at $30,174/t. Avionics stock fell from 10.45 t (t3202) to 0.01 t (t3628) while repairs used 0 t, so the ~10 t drain was builds (kits), not repairs. [M: RECONCILE; E on attribution]
- **Stock vs burn:** parts stock (RECONCILE) 305 t (t4268) → 320 (t4443) → 167 (t4675) → 239 (t4771). Repairs explain ~76 t of the 153 t fall (t4443–4675); the rest is builds (5 new sats at t4404). [E]
- **Stock runway:** 244 t parts (t4844) ÷ 19.5 t/100 ticks ≈ 1,250 ticks with no inflow → run-out near t6,100 (E). Fabricator inflow (metals→parts) and no new builds would extend this; new builds would shorten it. The earlier run-out estimate (t5,450–6,260 from 305 t at 14–23 t/100) is the same order.
- **Shortage:** 75 failed repair receipts in t4400–4499 and 80 in t2700–2799 with `requires 0.5t structural_parts (have 0.12t)` at leo_return. Pool-level stock shows 168+ t, so the parts are not at the repair node. [M: failure grouping of `action_receipt` ok:false since t2600]
- 25 `meo_ring` repair failures (t4800s): no co-located fabricator at MEO. Beamer_meo1 cannot be repaired there. [M]
- LOX failures at leo_return (t4700s, need 14–26 t): the MEO transfer's LOX is short. [M; out of scope but relevant to the MEO plan]

## 4. Marginal economics at current macro curves (Q4)

Inputs [M: macro t4761]: compute P = $80.78, dP/dQ = −$0.0634 per PFLOP of world supply; beamed P = $132.33, dP/dQ = −$0.1734 per MWh. Our delivered: ~134 PFLOP/tick (mean last 100 implied; E) and 30.18 MWh/tick (3,994 / 132.33; M). Per beamer: 1.509 MWh/tick [E].

| Option | Gross $/tick | Price effect on existing fleet $/tick | **Net marginal $/tick** | Stops paying back (flat curve, 10,080 horizon) |
|---|---|---|---|---|
| None | 0 | 0 | **0** | n/a |
| +1 compute sat, cap binding (today) | 0 | 0 | **$0** | never |
| +1 compute sat, cap lifted, ICD 9.0 PFLOP | 727 | −76 (26 sats) | **651** | t ≈ 9,333 (9,321 w/ O&M $10/tick) |
| +1 compute sat, cap lifted, v4-duty 7.8 PFLOP | 630 | −66 (26 sats) | **564** | t ≈ 9,218 (9,202 w/ O&M) |
| +1 beamer (`power_beamer_sat`, $390K) | 200 | −7.9 (20 beamers) | **192** | **t ≈ 8,047** (7,935 w/ O&M $10/tick) |

[M for prices/derivatives; E for the per-unit output and O&M. Payback stop tick = 10,080 − cost/net. Compute cost $486K, beamer $390K per brief.]

- Cross-check: daemon STATUS at t4750 reports marginal $192.7 and payback 2,023.6 ticks (= $390K/$192.7). This matches §4's beamer row. [M: `fleet.log` STATUS]
- Ranking at the margin today: beamer ($192/tick) > compute ($0 until cap lifts) > none.
- Caveat: the flat-curve paybacks are optimistic. Q_cap grew 99.9 → 107.9 (t2650 → t4761; slope ≈0.0038/tick → ~128 at t10080), and world supply grew 1,067 → 1,108 PFLOP between t4650 and t4766 (~+0.37/tick). If that continues, the compute price falls to ~$37 by t10080, and the beamer stop tick moves earlier. [E: linear extrapolation]
- Open question for the orchestrator: the decisions F4 rule ("beamers cap 8") would say hold at 20 beamers. The daemon logged "hold" at t4750 with payback 2,024 < 0.4 × ticks left. Which rule is live is not clear from the log. [M: decision strings]

## 5. NEV accounting (Q5)

Spec (`PHYSICS_SPEC §6`): NEV = liquid cash + escrowed cash + appraised active off-Earth infrastructure (×1.10 active; ×0.05 if health ≤ 5%) + active fleets, stowed kits, recovered boosters & secondary pads + conservative hub stockpiles − credit debt.

Measured from fleet.log RECONCILE (52 rows; est. tick by timestamp at 2.5 s/tick) and cash/debt from pulses:

| est. tick | NEV | cash (pulse) | NEV − cash | sats (nasm) | parts (t) |
|---|---|---|---|---|---|
| 3548 | 8,730,125 | 1,480,146 | 7,249,979 | 40 | 452 |
| 4268 | 22,262,356 | 15,176,448 | 7,085,908 | 40 | 305 |
| 4308 | 22,685,110 | 15,465,344 | 7,219,766 | 41 | 305 |
| 4443 | 22,896,620 | 15,154,658 | 7,741,962 | 46 | 320 |
| 4675 | 26,405,600 | 18,906,067 | 7,499,533 | 46 | 167 |
| 4844 | 27,068,258 | 19,023,400* | ~8,044,858 | 48 | 244 |

*Cash after t4766 is the snapshot value; not used for conclusions. [M: `nev.py`]

Findings:
- **NEV moves 1:1 with cash.** From t3548 to t4268 cash rose $13.7M and NEV rose $13.5M; NEV − cash stayed flat at $7.1M (the NEV−cash column moves within ±$0.1M across these rows). [M]
- **Sats count as ~$0.10M each** in the non-cash part. NEV − cash rose $0.52M for +5 sats at t4308→4443 (≈$104K/sat) and $0.54M for +5 at t3467→3548 (≈$108K/sat, incl. a small depot change). [M from deltas; E that 1.10× is included in these deltas]
- Non-cash NEV at t4844 is ~$8.0M: 48 sats ≈ $5M at ~$100K each; depot (parts ~244 t, metals, avionics ~0) ≈ $0.5M at a 0.5× haircut [E]; the rest (~$2.5M) is unidentified (kits, boosters, pads, stockpiles per the spec). [E]
- **Does any cash-to-asset conversion raise NEV by itself? No.**
  - Deploying a sat: −$486K cash, +~$0.11M NEV (1.10× on ~$100K appraisal), so **−$375K NEV** at deploy. [E]
  - Buying depot stock: pays ask (1.07× mid) and the stock is valued conservatively: NEV falls by at least the spread. [E]
  - Credit draw/repay: neutral (cash and debt move together). Only interest costs NEV.
  - Scrapping/selling non-export goods: 0.50× haircut → NEV falls. [spec §4 + §6]
  - The only NEV-protecting mechanic is health: an active sat at ≤5% health drops from 1.10× to 0.05× — ~$105K NEV lost per sat. [M: spec §6]
- Credit debt unit: the `credit_debt` field is in dollars through ~t3360 ($882K at t3360 → $176K at t3400) and then reads 0.51–0.62. Read as $M (≈$0.5–0.6M, consistent with ~$78/tick interest), or as residual. Either way ≤2.3% of NEV. Flagged, not resolved. [M]
- "40 sats" in the brief is the count t3548–4268. Now 47 (26 C, 20 B, 1 relay) at t4766, 48 at ~t4844.

## 6. Open items (what would settle them)

1. **Does `duty_cycle` multiply compute output?** Not defined in ICDs. A single test set_policy would settle it, but that is a POST to /v1/company, which I may not do. Orchestrator decision.
2. **Is relay_1 boosting passes?** Bursts pre-date relay_1. Compare orbital revenue with relay_1 in-tick vs not, once the link tier shows boost.
3. **Where is the 168 t of depot parts?** Repairs at leo_return saw 0.12 t. Check whether the depot is at a different node.
4. **NEV appraisal basis** for sats (per-sat ≈$95–100K, E) and for depot haircut. Not in PHYSICS_SPEC.
5. **Credit debt units** (see §5).
6. **Data freshness:** DB snapshot is t4766; the DB continues ingesting past 4777, so rerun `swarm/out/ops_scripts/` for current numbers.

## 7. Files

- Report: `swarm/out/ops.md` (this file)
- Scripts: `swarm/out/ops_scripts/{econ,thermal,duty,cyc,repairs,nev}.py` (read `/tmp/ops_work/*.tsv`, created by `sqlite3 -readonly` export of `packets` kind `telemetry_pulse`, `action_receipt`; regenerate first)
- No existing files edited. No POSTs; GETs only: `/v1/health`, `/v1/market/macro`.
