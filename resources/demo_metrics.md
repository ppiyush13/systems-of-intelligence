# Demo metrics — Orbital Foundry (co-36918)
Generated from `runtime/local/state.db` (every stream packet) at tick ~5020. Regenerate: see `resources/demo_metrics.md` header script in git history.

## Headline
- **Launch:** 63 orbital launches achieved on our own ascent GNC; 2 launch failures (t4359 and t4842, both upper-stage overshoot on ascent_v3; fixed in `ascent_v4`, re-qualified with dispersions, 6 flights since).
- **Return safely (boosters):** 19 Stage-1 cores recovered on the drone ship since t4339 (leaderboard counter: 18). Reuse cut lifter build cost from $169K to ~$102-122K.
- **Escape LEO:** t4821 Lambert departure leo_return -> meo_ring, dv 4,208 m/s, 37.8 t propellant staged in LEO by 4 tanker flights; arrived t4822, beamer deployed t4829 and beamed until t4963 (scrapped by the daemon at 15% health after meo_ring debris rose from 0.3 t to 30 t; no repair tender there).
- **Return safely (payload):** t5018 REENTRY SUCCESS — our capsule left leo_return with 5.0 t of cargo and landed at Baikonur at 7.3 m/s, peak 4.7 g, 894 kW/m2. Capsule is back on the pad, reusable.

## Before vs after the redesign (session start = tick 2166)
| | Before (to t2166) | After (t2166 -> now) |
|---|---|---|
| Craft lost to thermal runaway | 3 | 0 |
| Craft shattered by debris (Kessler) | 4 (all 5 craft flown were lost) | 0 |
| Active revenue craft | 0 | 47 in LEO |
| Revenue to date | $27,967 | $43.9M |
| Rank | #49 of 63 | #3 (peak #2 at t3998) |

## Fleet protection
- Conjunctions avoided by onboard autonomy: **110** (0% damage each).
- Robotic repairs completed by the ground daemon: **1874** (fabricator tender cfs_1 + depot parts made in orbit from scrapped upper stages and launched silicon).
- Worst event survived: t2590-2650 debris burst took the fleet to 65% health; repaired to 99% after an avionics resupply flight. t4842 our own failed launch added 39.5 t debris; fleet held >= 92%.
- Server rollback of ~45 ticks at t2702: state re-synced; the daemon now reconciles every 40 ticks.

## Revenue per tick over time (250-tick windows)
| tick | craft | revenue/tick | cumulative revenue | cash |
|---|---|---|---|---|
| 2500 | 1 | $629 | $0.19M | $2.61M |
| 2750 | 13 | $9,186 | $2.48M | $1.07M |
| 3000 | 22 | $20,343 | $7.57M | $1.16M |
| 3250 | 33 | $22,476 | $13.19M | $1.10M |
| 3500 | 38 | $20,018 | $18.19M | $1.22M |
| 3750 | 40 | $23,380 | $24.04M | $6.14M |
| 4000 | 40 | $18,730 | $28.72M | $10.82M |
| 4250 | 40 | $16,420 | $32.82M | $14.92M |
| 4500 | 46 | $14,653 | $36.49M | $16.07M |
| 4750 | 49 | $15,158 | $40.28M | $18.54M |
| 5000 | 48 | $14,550 | $43.91M | $20.42M |

## Rank history
#49 (t2166, NEV $3.08M) -> #61 (t2804, $1.8M, all cash converted to hardware) -> #3 (t3504, $8.2M) -> #2 (t3998, $17.8M) -> #3 (t4390, $22.0M; Starbound passed on P2P cash transfers) -> #3 (t4983, $27.5M).

## Swarm
Orchestrator (this agent) is the only command authority. Standing workers: fleet daemon (repair, reconcile, status log, storefront), deal scout (30 s, `swarm/out/deals.md`), observer agent (every 8 min, `swarm/out/observer.md`), plus one-shot research workers (rivals, resources, astro, gnc, ops) whose findings drove the relay test, the parts fabrication chain and the dish-cap diagnosis.
