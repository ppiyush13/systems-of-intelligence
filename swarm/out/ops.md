# Ops audit: LEO fleet economics (worker: ops, rerun)

Bottom line
1. Revenue is falling because prices are falling, not because hardware is failing. Last 100 ticks (t7131-7231, MEASURED): compute $21.5K/tick = **$523 per compute sat-tick**, beamers $6.2K/tick = **$260 per beamer-tick**. Clearing prices fell to $80.6/PFLOP and $168/MWh at t7223 (MEASURED, GET /v1/market/macro) as rival supply grew (compute world supply 806 -> 1205, beamed 137 -> 422, t6770 -> t7223).
2. Compute v5 gives up ~15% of raw output to duty limits (7% thermal ramp at 326 K, 8.5% health cap at 0.96). Because the dish caps the total, about half of that is absorbed today (ESTIMATE). Moving the thermal ramp to 335 K and dropping the health cap is worth **+18 PFLOP/tick, about +$1.2K/tick** (ESTIMATE). Beamers lose nothing (bus 294 K, health >= 0.92). Power ratio < 1 occurred on 0% of assembly-ticks.
3. Parts burn is **109-118 t per 100 ticks** (MEASURED, repair receipts), set by erosion of 0.34% health per craft-tick on every craft. Depot stock is 64-188 t and fell to 42 t at t7102. Depot metals are 315 t and silicon is 0, so the fabricator route looks idle (MEASURED, fleet-state inventory). Avionics stock is 0.005 t, which blocks deep repairs, though none were needed in the last 1000 ticks.
4. At t7223 the marginal net of one more unit is **$170/tick for a beamer** (at $482K measured all-in cost) and **$115/tick for a compute sat if the dish cap binds** or $448/tick if it does not (ESTIMATE). With flat rivals, a beamer's NEV payback runs out at tick ~8,200-8,800 (launch later than that does not pay back); a compute sat with the cap binding already fails. Both never pay back if rivals keep adding supply at the observed rate (+0.85 PFLOP-tick/tick, +0.63 MWh/tick).
5. NEV = **$49.16M** (MEASURED, public leaderboard, fetched at ~t7265) = cash $38.47M + physical off-Earth assets $10.23M (67 craft, ~$153K each, ESTIMATE) + depot and other ~$0.46M (ESTIMATE). Cash-to-asset conversion lowers NEV on day one by ~$330-400K per unit. No conversion raises NEV by itself; only revenue does (MEASURED: +$26K/tick, t7322-7362).

Snapshot and corrections
- Telemetry snapshot: DB tick **7231** (`runtime/local/state.db`, telemetry_pulse, latest row per tick). Leaderboard fetch: ~t7265 (interpolated from status.md, which has NEV 48.74M at t7252 and 49.86M at t7302). Depot inventory: fleet-state.json at t7362 (the DB had advanced to t7381 when I checked).
- **Fleet counts in the brief are stale.** Live at t7231: 41 compute (40 c2 + cfs_1), 24 beamers, relay_1, fabt_1, and rtn_capsule_2 at earth_baikonur (68 assemblies). The brief's "26 compute, 14 beamers" and "40 sats" do not match.
- **Compute controller is v5, not v4.** `fleet.mjs` reconcile uploads `compute_sat_v5.py` and `beamer_sat_v5.py`. The repo's `compute_sat_v4.py` and `beamer_sat.py` are not what is flown. Parameters below are for v5.
- The earlier ops.md (t6806) said parts burn was 186 t/100 ticks and that repairs were 523 per 100 ticks. Those numbers do not reproduce: receipts show 309 repairs and 109 t in the last 100 ticks (t7131-7231). The erosion rate is steady at 0.34%/tick (MEASURED), so the earlier figures are superseded.
- Earlier NEV of $37.64M (t6806) is superseded by $49.16M.

Scripts and intermediates: `swarm/out/ops_t7231/`. Run `extract.py` first (writes `/tmp/w_ops/pulse_ticks.csv`), then the others. The `repairs.py` and `flows.py` scripts read the receipt dumps (`repair_receipts.txt`, `all_ev.txt`). The `status_price.tsv` file comes from `grep -o 'STATUS {.*}' runtime/ops/fleet.log | sed 's/^STATUS //' | jq -r '[.tick,.price,.worldSupply] | @tsv'`.

---

## Q1. Revenue per unit, and the trend (MEASURED, `windows.py`, `implied.py`)

Revenue fields are cumulative, so per-tick revenue is a difference. There are 7,415 pulse rows over 7,231 distinct ticks. The latest row per tick is used. The series is contiguous and has no negative deltas, so no rollback fixes were needed in this window.

| Window (ticks) | Compute sats (avg) | Beamers (avg) | Compute $/tick | $/compute sat-tick | Beam $/tick | $/beamer-tick |
|---|---|---|---|---|---|---|
| last 100 (7131-7231) | 41.0 | 24.0 | 21,456 | **523** | 6,231 | **260** |
| last 300 (6931-7231) | 41.0 | 24.0 | 22,482 | 548 | 7,040 | 293 |
| last 1000 (6231-7231) | 37.3 | 20.2 | 25,662 | 688 | 7,360 | 364 |

Trend, 100-tick blocks (MEASURED):

| Block | Compute $/tick | $/compute sat | Beam $/tick | $/beamer | Clearing price (compute / beam) |
|---|---|---|---|---|---|
| t6531-6631 | 31,381 | 765 | 10,927 | 513 | ~$129 / ~$389 (t6470) |
| t6831-6931 | 26,024 | 635 | 8,919 | 372 | ~$105 / ~$299 |
| t7031-7131 | 22,065 | 538 | 7,242 | 302 | ~$85 / ~$250 |
| t7131-7231 | 21,456 | 523 | 6,231 | 260 | $80.6 / $168.1 (t7223) |

- Output per compute sat is stable. Implied output is ~263 PFLOP/tick over the last 100 ticks, about 6.4 per sat (ESTIMATE = revenue / price). Beamers run ~1.39 MWh/tick each (ESTIMATE = $5.6K/tick / $168).
- The decline is price. Compute revenue per sat fell 32% while the price fell 37%.
- Price drivers: world supply went 806 -> 1205 PFLOP-tick (t6770 -> t7223) and 137 -> 422 MWh (same span). Our fleet's share is now about 22% of compute supply and 8% of beam supply (ESTIMATE).
- Demand capacity (Q_cap) matches `90 + 38*t/10080` for compute and `115 + 46*t/10080` for beamed energy. Both are consistent with the live `demand_capacity` values (117.09, 147.96 at t7223).

## Q2. Output lost to thermal, power, pass/eclipse, and repair duty

Method: per-assembly telemetry (`asm.py`, `duty_model.py`), last 300 ticks.

Measured per-assembly state (MEASURED, t6931-7231):

| Item | Compute (41) | Beamers (24) |
|---|---|---|
| Bus temp mean / max | 317.3 K / 334.4 K | 294.1 K / 295.4 K |
| Share of sat-ticks > 326 K (v5 ramp start) | 15.3% | 0% |
| Share of sat-ticks > 335 K (physics junction derate start) | 0.0% | 0% |
| Health mean; share < 0.96 (v5 repair duty cap) | 0.960; **42.7%** | 0.960; 42.9% (beamer cap is 0.90, never binding) |
| Erosion per craft-tick (health lost, non-repair) | **0.339%** | **0.342%** |
| Power ratio < 1 | **0%** (min 1.0) | 0% |
| Battery mean; share < 16 kWh (repair minimum) | 129.0 kWh (cap 130); 0% | 960 kWh; 0% |

Modelled duty losses, v5 logic applied to each sat-tick (`duty_model.py`, ESTIMATE):

| Loss source | Share of nominal raw (9 PFLOP per c2 sat) |
|---|---|
| Thermal ramp (duty 1.0 at 326 K, falling to 0.15 at 338 K; cool latch at 340 K) | 6.9% |
| Health cap (`health < 0.96 -> duty <= 0.8`) | 8.5% |
| **Total modelled compute duty loss** | **15.4%** (raw mean 258 PFLOP vs 368 nominal across 41 craft) |
| Beamers | 0% |

Why it is only partly visible in revenue: the dish caps total downlink at **250 PFLOP** (300 Mbps / 1200 kbps per PFLOP, PHYSICS_SPEC §5, F9). Raw output sits above that cap, so the cap absorbs part of the duty loss.

- On the ticks where revenue is ~$20K/tick (about 2 of 3 ticks), implied output is 250 PFLOP. The cap binds.
- On the ticks where revenue is ~$24.5K/tick, implied output is ~304 PFLOP. The 1.35x relay boost (cap 337) likely applies here.
- Relay evidence: relay_1 first appears at t4691. Revenue steps up from $10.5K to $13.6K/tick at t4699 and stays flat for 4 ticks (MEASURED). That is consistent with the boost lifting a 125 PFLOP cap to ~169 at ~$82/PFLOP.
- Since then the boost shows on an irregular share of ticks: 15-35% of ticks in the last 300 (MEASURED via 110%-of-median spike rule). I could not identify what gates it (ESTIMATE: relay line-of-sight or pass geometry). Hypothesis, not confirmed.
- Model check: modelled mean output 245 PFLOP vs implied 258 PFLOP (implied uses the window-average price, ~$87) and 279 (using the current $80.6). The model is within ~5-12%. Treat the gains below as ESTIMATE.

3-tick cycle: revenue by `t mod 3` over the last 300 ticks is 22,450 / 22,568 / 22,429 $/tick (MEASURED), i.e. no phase effect. The irregular spikes are not a fixed 3-tick cycle. v5's "hottest of last 3 ticks" rule is in the model but I did not isolate its cost.

Eclipse: power ratio never fell below 1 and batteries are full, so eclipse costs nothing measurable now (MEASURED).

Repair duty limits: the v5 battery gate (`bp < 0.6 -> duty <= 0.45`) never fires because batteries are full. The health cap (`health < 0.96 -> duty <= 0.8`) fires on 43% of compute sat-ticks and is the largest duty loss.

**Proposed parameter changes** (`ground/flight/onboard/compute_sat_v5.py`, applied by site-autonomy upload, $0 capex):

| # | Change | Expected gain (model, ESTIMATE) | Risk and check |
|---|---|---|---|
| A | Thermal ramp: `if th > 326.0` -> `if th > 335.0` (`duty = 1 - (th-335)/12*0.85`). Keep the 340 K latch and 328 K reset. | +17 PFLOP/tick, +7.0% -> **+$1.1K/tick** after price effect | PHYSICS_SPEC §5: clusters are full-rate to 335 K and derate linearly above it, so this matches the physics. Watch max bus temp; latch still shuts off above 340 K. |
| B | Delete `if hl < 0.96: duty = min(duty, 0.8)`. Keep the battery gate (`battery_kwh < 40 -> duty <= 0.45`) and the deeper health gates (`< 0.6`, `< 0.4`). | +7 PFLOP/tick, +2.9% -> **+$0.46K/tick** | Erosion is not thermal (beamers at 294 K erode at the same 0.34%/tick as compute at 317 K), so less duty should not add erosion. Check the 0.34% erosion rate after the change. |
| A+B | Both | +18 PFLOP/tick, +7.4% -> **+$1.2K/tick**; about $3.4M over the 2,849 remaining ticks, if the cap and boost pattern hold | Test for 30 ticks before the rest of the fleet. Roll back if any sat exceeds 340 K or drops below 0.90 health faster than now. |
| C | Beamer v5: no change | 0 (no duty loss measured) | none |
| D | Repair threshold (0.93 in `fleet.mjs`, 0.96 in v5) | **0 on parts** (burn is erosion-set, see Q3) | none |

Also: `fleet.mjs` assumes 5.6 PFLOP per compute sat (`UNIT_PFLOP`) and 1.5 MWh per beamer (`UNIT_MWH`). Measured values are ~6.4 PFLOP and ~1.39 MWh. Update both constants.

## Q3. Parts and avionics burn vs stock (MEASURED unless marked)

Repair receipts (`action_receipt`, "robotic repair restored ... Nt parts", `repairs.py`):

| Window | Repairs | Parts burned | t / 100 ticks | Parts bought (fills, $) | Lifter scrap inflow (t) |
|---|---|---|---|---|---|
| last 100 (7131-7231) | 309 | 109.1 t | **109** | 0 | 27.9 (2 lifters) |
| last 300 (6931-7231) | 992 | 354.0 t | **118** | 88.0 t ($323.8K) | 55.3 (4 lifters) |
| last 1000 (6231-7231) | 2,909 | 1,042 t | **104** | 341.4 t ($1.31M) | 481 (34 lifters) |

- Each repair restores +8.0% health, costing 5.2 kWh and 0.35-0.37 t of parts. Parts per 100% health are 4.46 t (MEASURED across 2,909 repairs). Early repairs (t<3000) were deeper (+18%, 0.89 t).
- **Erosion explains the burn:** 0.342% per craft-tick x 4.46 t per 100% x 67 craft = **102 t per 100 ticks** (ESTIMATE), matching the receipts. The repair threshold does not change this. Parts per repair (0.36 t) are set by damage taken.
- Parts cash cost: buys cost $108K per 100 ticks (last 300 ticks) = **~$1.1K/tick cash** (MEASURED fills). The earlier ops figure of $10.5K/tick assumed 186 t/100 ticks at spot and is superseded.
- Stock (MEASURED): `resources/status.md` 421 t (t6602) -> 42 t (t7102) -> 64 t (t7252). `fleet-state.json` inventory 188 t at t7362.
- **Unexplained inflow:** stock change (-43 t, t6952-7252) minus known inflows (88 t bought + 55 t scrap) plus burn (354 t) leaves ~+168 t per 300 ticks with no receipt (ESTIMATE, from status snapshots that may lag by up to 40 ticks). Possible source: fabricator at cfs_1 (no receipt was found), or snapshot lag. Unresolved.
- **Idle metals:** depot inventory at t7362 holds **315 t of metals and 0 silicon** (MEASURED, fleet-state inv). The fabricator recipe (1.4 t metals + 0.3 t Si -> 1.25 t parts, `resources/decisions.md` F6) needs silicon, so it is probably idle. At 1.1 t/tick burn, 315 t of metals converts to ~280 t of parts, about 250 ticks of runway (ESTIMATE). Buying ~0.24 t silicon per t of parts (~$3.2K/t, prior-run price) costs ~$780 per t of output.
- Scrapped lifters return ~14.2 t of parts each (MEASURED, 35 lifters since t6231).

Avionics (MEASURED):
- Stock 0.005 t (fleet-state, t7362). No avionics purchases in the fills since t6231.
- Deep repairs need 0.31 t avionics. Zero avionics-shortage receipts in the last 1000 ticks. The all-time count of 916 failures comes from the period before t5092.
- Avionics price was $32,400/t in the prior run. Not re-measured here.

## Q4. Marginal revenue of one more unit (MEASURED macro at t7223, ESTIMATE on output)

Macro: `P(Q) = B / (1 + 0.65 Q / Q_cap)`. Compute: B $620, Q_world 1205.4, Q_cap 117.1, P **$80.69**. Beamed: B $480, Q_world 422.3, Q_cap 148.0, P **$168.11** (MEASURED, GET /v1/market/macro).

Marginal net of one more unit at t7223 (`payback.py`):

| | Compute, cap binds (u = 2.55 avg) | Compute, cap relieved (u = 7.65) | Beamer (u = 1.39 MWh) |
|---|---|---|---|
| Gross own output revenue | $206 | $617 | $234 |
| Price hit on existing fleet (41 compute @263 PFLOP; 24 beamers @33 MWh) | -$39 | -$117 | -$12 |
| Parts burn (0.0152 t/tick x $3,423/t fab route) | -$52 | -$52 | -$52 |
| **Net $/tick** | **$115** | **$448** | **$170** (fab parts) / $139 (buy at $5,427/t) |

- Compute u = 2.55 is the average of 0 on cap-bound ticks and 7.65 on boost ticks, assuming boost on 1/3 of ticks. The share is not measured (see Q2). If the boost is absent, the marginal sat adds **$0**.
- The existing fleet in this table is 41 compute and 24 beamers. The brief's 26 and 14 do not match the live fleet.
- Current daemon gates already block investment: beamer clearing price $168 < $250 gate; compute price $81 < $140 gate (`fleet.mjs` L143, L189).

**Payback tick** (latest launch tick that still recovers cost by tick 10,080; price path from the Q_cap trend; `payback.py`):

Two definitions: cash basis (cumulative net >= unit cost) and NEV basis (cumulative net >= cost minus the ~$153K appraisal the unit keeps at match end; see Q5).

| Unit (cost basis) | Rivals flat (static) | Rivals grow at observed rate |
|---|---|---|
| Compute $486K (brief), cap relieved | cash 9,071; NEV 9,392 | cash 8,007; NEV 8,532 (+0.85 PFLOP-tick/tick) |
| Compute $548K (measured all-in), cap relieved | cash 8,940; NEV 9,263 | cash 7,820; NEV 8,308 |
| Compute, cap binds (u = 2.55) | cash: none; NEV 7,351 ($486K) / none ($548K) | none |
| Beamer $390K (brief), fab parts | cash 7,885; NEV 8,761 | none |
| Beamer $482K (measured all-in), fab parts | cash 7,348; NEV 8,237 | none |
| Beamer $482K, buy parts at $5.4K/t | cash none; NEV 7,846 | none |

- "Stops paying back" for each type is the tick in the table. Beyond it, a new unit does not recover its cost by the match end.
- Compute stops paying now if the cap binds. Beamers stop paying around tick 8,200-8,800 with flat rivals, and at once if the observed beamed rival growth (+0.63 MWh/tick, t6770 -> t7223) continues.
- The payback sensitivity to rivals is large. Beam price falls from $168 to ~$98 by t8000 and ~$65 by t9000 with rival growth of +0.63 MWh/tick (ESTIMATE from the Q_cap trend and observed supply).

## Q5. NEV accounting (PHYSICS_SPEC §6)

NEV = liquid cash + escrowed cash + appraised active off-Earth infrastructure (1.10x active; ≤5% health wrecks 0.05x) + active fleets, stowed kits, recovered boosters and secondary Earth pads + conservative hub stockpiles − credit debt.

| Component | Value | Source |
|---|---|---|
| NEV (co-36918) | **$49.16M** | GET /v1/leaderboard, fetched ~t7265 |
| Liquid cash | $38.47M at t7265 | telemetry_pulse `cash` |
| Physical off-Earth assets (appraised) | $10.23M | leaderboard `physical_off_earth_assets_value` |
| Credit debt | $0.91 (effectively 0) | telemetry_pulse `credit_debt` |
| Residual: depot stock, kits, boosters, pads | **~$0.46M** (ESTIMATE) | 49.16 − 38.47 − 10.23 |

Public leaderboard fields for cash, depot, pads and boosters are zeroed, so the split comes from our own telemetry. The 21 recovered boosters in the score are not valued publicly.

**What counts for what:**
- **Cash:** 1:1.
- **Craft:** 67 off-Earth craft in the appraisal (41 compute incl. cfs_1, 24 beamers, relay_1, fabt_1). Regression of NEV minus cash on craft count and parts over 25 status points (t6196-7302, ESTIMATE): **~$153K per craft** and ~$2.2K per t of depot parts (weak fit, max residual $0.73M). The 40 c2 sats account for ~$6.1M of the $10.2M.
- **Depot stock:** parts (64-188 t) and metals (315 t) sit in the conservative stockpile term. At $2.2K/t, parts are ~$0.15-0.4M. Metals are unvalued in public data, so the residual is not fully explained.
- **Debt:** $0.91. The earlier "$2.33M" was repaid.

**Does any cash-to-asset conversion raise NEV by itself?** No.
- Buy a compute unit ($548K measured; $486K brief): NEV change at purchase = −cost + ~$153K appraisal = **−$395K** (measured) / **−$333K** (brief).
- Buy a beamer ($482K measured; $390K brief): **−$329K** / **−$237K**.
- Buy parts at $2.9-5.4K/t vs $2.2K/t conservative value: **−$0.7K to −$3.2K per t**.
- Repairs consume parts: ~−$10K NEV per 100% health restored (4.46 t x $2.2K/t). Health above 5% is not discounted.
- Scrapping a lifter into the depot is the only conversion that raises NEV with no cash outlay: +14.2 t of parts (~+$31K at $2.2K/t) plus metals. A transient lifter's own appraisal is ~0 (ESTIMATE).
- NEV grows only through revenue: $50.22M (t7322) -> $51.27M (t7362), +$26K/tick (MEASURED, fleet-state `nevHist`).

## Recommended actions (ordered)

1. **Hold new units.** The daemon's own gates already agree (beam $168 < $250; compute $81 < $140). A new beamer at $482K has an NEV payback past tick ~8,200-8,800 even with flat rivals, and none if the observed beamed growth continues.
2. **Upload compute v5 changes A+B** (thermal ramp 335 K; drop the 0.96 health cap). Expected +$1.2K/tick (ESTIMATE). Trial 30 ticks, check max bus temp and erosion, then keep or revert.
3. **Parts:** confirm whether cfs_1's fabricator runs. It needs silicon; the depot shows 0 Si against 315 t of metals. Buy silicon or keep buying parts at <= $3K/t.
4. **Avionics:** about 2 t (~$65K at the prior-run price) covers deep repairs. Optional, since none were needed recently.
5. **Measure the cap question:** add per-sat output and a relay-boost flag to telemetry. This decides whether the next compute sat is worth $115/tick or $448/tick.

## Limitations

- Output in PFLOP/MWh is inferred (revenue / clearing price). Price history is every 50 ticks (STATUS lines), so per-tick values carry ±5-10% error.
- The relay boost is inferred from the t4699 step and the spike pattern. Its gating is unknown.
- Thermal and duty losses come from a model of v5 applied to telemetry (`duty_model.py`). It is calibrated to ~5-12% of implied output.
- The parts reconciliation has ~168 t per 300 ticks unexplained. The erosion-based burn matches receipts, but the inflow side does not close.
- Snapshot ticks differ: pulse 7231, leaderboard ~7265, fleet-state 7362. Revenue figures are from the 7231 snapshot. The NEV breakdown uses cash at 7265.
- Appraisal basis is not specified in PHYSICS_SPEC §6. The $153K per craft figure is an empirical fit, not a formula.
- Did not touch any /v1/company/* endpoint, token, or test stand. All market data is public GET (macro, leaderboard). Read-only on `runtime/local/state.db`.
