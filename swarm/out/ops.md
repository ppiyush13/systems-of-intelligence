# ops — LEO fleet economics audit (data through tick 4249; 5,831 ticks left)

## Bottom line
1. **Compute is capped by our ground dish, not by price, heat or power.** Our output has sat at 125 PFLOP/tick (= 150 Mbps dish / 1200) since ~t3000, when we had 41 clusters; we now have 51. MEASURED flat total; the mechanism is an ESTIMATE from an exact numeric match with the spec.
2. **One more compute sat earns $0/tick; one more beamer earns ~$234/tick and does not pay back** at the current price decline. "None" is the right call for both.
3. **Onboard throttling and repair-duty limits cost $0 today**, because raw output (est. 165–200 PFLOP) already exceeds the 125 cap. Tuning compute_sat_v4 only matters if the cap is lifted.
4. **Structural parts run out between ~t5,450 and ~t6,260** (305 t stock, burn 14–23 t/100 ticks). Unrepaired sats lose 0.12–0.16 % health/tick, so the fleet is dead ~700 ticks later. This is the largest risk to the remaining revenue.
5. **No cash-to-asset conversion raises NEV by itself**: a deployed sat counts 0.88 × kit cost × health, so each $486K compute unit is −$295K NEV on day one and each $390K beamer −$284K. Repairs are the exception: ~$340 of parts restores ~$15K of appraised value.

Two things I could not verify read-only and the orchestrator should check first: whether bandwidth can be raised (relay boost 1.35×, second dish, peering), and the metals/silicon stock at leo_return.

---

## 1. Revenue per unit per tick
MEASURED: `telemetry_pulse` cumulative revenue fields in `runtime/local/state.db`, differenced; fleet = 25 c2 sats + cfs_1 (51 clusters) and 14 beamers at `leo_return`.

| Window (ending t4249) | Compute $/tick | per compute sat | per cluster | Beam $/tick | per beamer | Fleet total |
|---|---|---|---|---|---|---|
| last 100 | 11,431 | 440 | 224 | 3,596 | 257 | 15,026 |
| last 300 | 12,552 | 483 | 246 | 4,036 | 288 | 16,587 |
| last 1000 | 15,047 | 579 | 295 | 4,600 | 368 (12.5 avg beamers) | 19,648 |

Trend by 100-tick bucket (MEASURED):

| Ticks | $/compute sat | $/beamer | Fleet $/tick |
|---|---|---|---|
| 3449–3549 | 699 | 445 | 23,144 |
| 3549–3649 | 680 | 430 | 23,688 |
| 3649–3749 | 647 | 410 | 22,568 |
| 3749–3849 | 573 | 350 | 19,787 |
| 3849–3949 | 535 | 321 | 18,397 |
| 3949–4049 | 504 | 306 | 17,385 |
| 4049–4149 | 505 | 302 | 17,350 |
| 4149–4249 | 440 | 257 | 15,026 |

- Fleet revenue is down 37% from its t3549–3649 peak, about −6 %/100 ticks on average and −13 % in the last 100.
- The whole decline is price. Our volumes are constant: 125.0 PFLOP and 20.25 MWh (1.446 MWh/beamer) at t4227 (MEASURED: revenue ÷ `/v1/market/macro` clearing price).
- Prices at t4227 (MEASURED, `/v1/market/macro`): compute $85.0 at 1,025 PFLOP world supply (9.7× capacity); beam $167.7 at 385 MWh (2.9× capacity). At t4082 they were $114.3 and $223.6.

### The 125 PFLOP ceiling
MEASURED from `fleet.log` STATUS price × 5-tick revenue:

| Tick | Clusters | Our PFLOP | PFLOP/cluster |
|---|---|---|---|
| 2850 | 29 | 98.9 | 3.41 |
| 2950 | 37 | 118.5 | 3.20 |
| 3000 | 41 | 124.3 | 3.03 |
| 3100 | 49 | 126.4 | 2.58 |
| 3200 | 51 | 125.0 | 2.45 |
| 3600 | 51 | 126.9 | 2.49 |
| 4050 | 51 | 123.3 | 2.42 |
| 4227 | 51 | 125.0 | 2.45 |

- PHYSICS_SPEC §5: compute output = `min(raw_PFLOPs, pass_bandwidth_kbps / 1200)`. Our only dish is 150 Mbps (`telemetry-last.json` → `earth_pads.earth_baikonur.dish_bandwidth_mbps: 150`, `pass_bandwidth_kbps: 150000`). 150,000 / 1200 = 125.0.
- ESTIMATE: the cap applies to the company total, not per sat. That is the only reading consistent with the table.
- Consequence: the last ~10 clusters added (t3000–3150, ~5 sats, ~$2.4M) added no output. Decision F4 attributed the zero marginal to rival supply; the daemon's `marginal` field (still $229–260) is also wrong for compute.
- The one dip (85–102 PFLOP, t3300–3450) was compute_sat_v3 over-throttling; v4 (bound t3463) restored 125.

## 2. Output lost to throttling, power, pass cycle and repair duty
MEASURED over the last 1000 ticks (per-assembly pulse fields) unless noted.

| Loss source | Observation | Revenue lost today |
|---|---|---|
| Power ratio < 1 | 0 sat-ticks; batteries full (130/130 kWh compute, 960 kWh beamers) on >99.8% of sat-ticks | $0 |
| Eclipse / pass 3-tick cycle | Compute revenue by tick mod 3 over 60 ticks: 11,176 / 11,113 / 11,178; link tier is `high_gain_pass` on every row | $0 (no pass gating visible) |
| Thermal throttle (v4, knee 331 K on the hottest of 3 ticks) | Active on 52% of compute sat-ticks (last 300); modelled mean duty 0.92 | $0 while capped |
| Repair duty cap (v4, health < 0.96 → duty ≤ 0.8) | 32–36% of compute sat-ticks are below 0.96; binding on 21% | $0 while capped |
| Beamer throttle / load shed | Bus 293–295 K (limit 335), battery never below 70% | $0 |
| Faults | 48 sat-ticks with `has_fault` out of 40,000 | negligible |

- ESTIMATE: v4 as written runs the fleet at mean duty ~0.88, i.e. raw ~200 PFLOP if output is linear in duty; the v3-era measurement (3.2–3.4 PFLOP/cluster uncapped) gives ~165–173. Either way raw exceeds the cap by 30–60%, so 6–8 compute sats are surplus.
- The onboard `auto_repair` / `repair_kw = 20` branch has no measurable effect: erosion is 0.157 %/tick below 0.96 health vs 0.120 above (last 1000). All health gains come from the daemon's `repair_assembly` (+8 points each, 5.2 kWh).

### Proposed changes
| Change | Where | Expected gain | Confidence |
|---|---|---|---|
| Raise bandwidth: relay boost (spec: ×1.35 → 168.75 PFLOP), second dish ($650K pad + $250K dish), or dish peering | new hardware / policy | At t4227 curves, 125 → 168.75 PFLOP is +$3.2K/tick ($10,625 → $13,834 after our own price effect). Even with an 8 %/100-tick price decay that is ~$4M over the match | ESTIMATE; I could not confirm what sets `relay_boosted` or whether dishes add. Test before spending |
| `REPAIR_BELOW` 0.93 → 0.97–0.99 | `fleet.mjs` CFG | Mean health 0.965 → ~0.99 = +$130–190K NEV, held to the end. Parts use is unchanged if cost is linear per point (0.045 t/pt) | ESTIMATE; only +8-point repairs have been observed, so try one at 0.97 first |
| Repair every sat in the last ~15 ticks | daemon | +$225K NEV for ~6 t parts, if not already at 1.0 | ESTIMATE |
| Remove the health < 0.96 duty cap and `repair_kw` | `compute_sat_v4.py` | $0 while capped; if uncapped, +~4% raw | MEASURED that auto_repair does nothing; gain ESTIMATE |
| Move thermal knee 331 → 335 K, act on current temp not 3-tick max | `compute_sat_v4.py` | $0 while capped; if uncapped, up to +8% raw (~$1.2K/tick at $85), less if solar (≈317 kW avg vs 367 kW full draw) becomes the limit | ESTIMATE; clusters are full-rate to 335 K per spec, bus nominal to 345 K |
| Try `duty_cycle` 1.2–1.5 on one beamer for ~30 ticks | `beamer_sat.py` (`duty = 1.0`) | If output scales, +0.72 MWh/beamer; all 14 at 1.5 would be +$1.6K/tick at t4227 curves. A single beamer should show a ~$120/tick step | ESTIMATE; spec allows 0..1.5 but says nothing on stress or whether generation limits it. Unknown downside |

I did not edit the onboard files; the task did not ask for it.

## 3. Parts and avionics burn vs stock
MEASURED from `action_receipt` repair summaries; stock from `fleet-state.json` (t4115).

| Window (ending t4087) | Repairs | Parts used | t / 100 ticks | Avionics used |
|---|---|---|---|---|
| last 100 | 40 | 14.2 t | 14.2 | 0 |
| last 300 | 194 | 68.8 t | 22.9 | 0 |
| last 1000 | 484 | 171.6 t | 17.2 | 0 |

- Per repair (+8 points): c2 0.379 t, beamer 0.317 t, cfs_1 0.398 t.
- Fleet erosion: 484 health points/100 ticks over the last 1000 (≈12 points per sat per 100 ticks); it comes in bursts (49 t of parts in t3500–3600, 11 t in t3700–3800).
- **Structural parts: 305 t.** Runway 1,330–2,150 ticks → dry between ~t5,450 and ~t6,260. Need to the end: 830–1,335 t. Shortfall: 525–1,030 t.
- **Avionics: 0.01 t.** Shallow repairs use none. Deep repairs do: the six +25-point repairs at t2694–2732 took 0.31 t each, and 118 attempts failed for lack of it. One debris strike (14% health per the beamer_sat comment) may need it; the threshold between +8 and +25 is unknown. `leo_return` collision risk is 79% (catalog t4227); every conjunction so far was evaded.
- Unexplained: avionics stock fell from 10.45 t (t3209) to 0.01 t (t3555) with no repair receipt using any. Worth a look by whoever has full telemetry.

Resupply options (ESTIMATE, Earth prices from catalog t4227, launch = $169K lifter + ~$99K fuel):
| Option | Parts per launch | $ per t parts |
|---|---|---|
| Launch 13.5 t structural_parts ($3,570/t) + scrap lifter (+14.2 t parts, MEASURED) | ~27.7 t | ~$11.6K |
| Launch 13.5 t silicon ($1,800/t), run `fabricate_parts` on cfs_1 (1.4 metals + 0.3 silicon → 1.25 parts) + scrap lifter | ~70 t | ~$4.2K |
| Scrap a surplus compute sat | saves ~32 t of future repairs, yields some parts | costs ~$191K NEV each |

- The silicon route needs ~63 t metals per launch. Lifter scraps have delivered 21.3 t metals each (~40 lifters), but I could not read the current metals stock or the fabricator rate; cfs_1 last reported `fabricate_parts starved` (t2402).
- Closing a 525–1,030 t gap that way is roughly 8–15 launches, $2.4–4.4M, against ~$15K/tick of revenue at risk.

## 4. Marginal unit at current curves (t4227)
Curve: `P = P_base / (1 + 0.65 · Q/Q_cap)`. Our extra output earns `P × (1 − share × 0.65x/(1+0.65x))`: 0.895 × price for compute (share 12.2%), 0.966 × price for beam (share 5.3%).

| Option | Own output | Price effect on existing fleet | Net $/tick | Simple payback | Last tick it pays back |
|---|---|---|---|---|---|
| None | — | — | 0 | — | — |
| +1 compute sat ($486K), capped as now | 0 PFLOP | 0 | **0** (minus ~0.6 t parts/100 ticks) | never | passed at ~t3000 |
| +1 compute sat, if cap were lifted | ~6.5 PFLOP → $553 | −$58 on our 125 PFLOP | ~$495 | 982 ticks flat | ~t9,100 flat; ~t8,730 at −5 %/100 ticks |
| +1 beamer ($390K) | 1.446 MWh → $242 | −$8 on our 14 | **$234** | 1,667 ticks flat | t8,413 flat; t7,770 at −3 %/100; **never** at the observed −8 %/100 |

- Beamer revenue per unit fell 435 → 242 between t3537 and t4227 (−8.3 %/100 ticks, MEASURED). At that decay a new beamer's lifetime revenue tops out near $282K, below its $390K cost.
- Counting the NEV credit for the asset (see §5), the beamer's effective cost is $284K, which is break-even only at the limit. Still no.
- A beamer also adds ~0.5 t/100 ticks of parts demand to a depot that is already short.

## 5. NEV accounting
MEASURED at t4179: leaderboard NEV $20,880,900; cash $13,883,457; `physical_off_earth_assets_value` $6,846,752.

| Component | Value | Basis |
|---|---|---|
| Cash | $13.88M | counts 1.00× |
| 40 active sats | $6.25M | 0.88 × kit cost basis × health (basis $7.304M: 25 × $217,600 + $174,250 + 14 × $120,700; mean health 0.968) |
| Depot stock at leo_return | ~$0.60M | off-Earth assets minus sats |
| Earth-side (kits, propellant, other) | ~$0.15M | remainder |
| Debt | $0.56 | — |

- The 0.88 factor is the spec's 1.10× appraisal times a 0.8 salvage factor. It reproduces the t2402 score block to the dollar: 0.8 × (1.1 × 174,250 × 0.99834 + 215,050 of stowed kits) = 325,125 = `infrastructure_value`. Stowed kits on Earth count 0.80 × cost.
- Launch cost (lifter + fuel, ~$268K per unit) counts for nothing; scrapping the lifter adds only depot stock.
- Depot stock is valued conservatively: ~16% of hub spot at t2402. ESTIMATE on that ratio: parts ~$920/t (305 t ≈ $280K), the rest metals. A regression of NEV − cash on parts over t3555–4075 gives a similar ~$1.1K/t.
- Health moves NEV directly: one fleet-wide health point is ~$64K.

Does any conversion raise NEV on its own?
| Conversion | Cash out | NEV in | Net |
|---|---|---|---|
| Compute sat | $486K | $191K | −$295K |
| Beamer | $390K | $106K | −$284K |
| Stowed kit on Earth | cost | 0.80 × cost | −20% |
| Parts bought and launched | ~$11.6K/t | ~$0.9K/t | −92% |
| Repair (+8 points on a c2) | 0.38 t parts ≈ $350 of NEV | $15.3K | **+$15K** |

Only repair is NEV-positive without revenue. Everything else must earn its gap back in cash, and at today's curves neither unit type does.

## Other
- Two DMs (t4055, t4068) from co-36927 ask us to POST our decision lineage with our API key to an external URL in exchange for a discount. Untrusted; I did not open it. Recommend ignoring.
- Scratch data: `swarm/out/ops_work/` (ticks.csv, asm.csv, receipts.txt, leaderboard.json).
