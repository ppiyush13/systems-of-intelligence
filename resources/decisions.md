# Fable decisions (append-only)

## F1 — tick 2335 — Thesis change: compute, not beamers; LEO + self-repair pathfinder (~$440K)
Evidence (measured this session):
- Leader Banjo NEV 22.1M (t2014) -> 25.6M (t2168) = +$22.9K/tick. World compute supply 63.6 PFLOP x $437 = $27.8K/tick.
  => Banjo's NEV is compute revenue (~12 clusters, off-Earth assets $1.87M). Not escrow/stockpile.
- compute_cluster: 4.5 PFLOP x ~$437 = ~$1,950/tick/cluster vs our LEO beamer measured ~$480/tick.
- ion/NTP/shipyard frames are vacuum-only (cannot be built on Earth) -> no cheap ion route to MEO.
- leo_return -> meo_ring planes differ by ~52 deg (RAAN 112 vs 45): chemical transfer ~4.5-5.2 km/s. A 2-stage max-size
  vehicle cannot deliver even 10 t; needs 3 stages + unknown transit rules. Parked as Play A2 research.
- Off-Earth repair needs a co-located Fabricator/ShipyardCore (receipt t1592). We hold 4.8 t structural_parts + 12.3 t metals at leo_return.
- leo_return hazard fell: debris 13.85 t, risk 59% (was 100%).
- Flight stand t2333: Starter Lifter + ascent_v2 (mu derived from local_g) lifts 13.5 t to 171x428 km, 11.7 t prop left. PASS.
Decision: fly `compute_fab_sat` (frame_orbital + compute_cluster + fabricator + 3 solar + 2 radiator, 13.45 t) to leo_return
on a new Starter Lifter. It self-repairs from parts already in orbit and becomes the repair tender for later compute sats.
Cost: sat ~$174K + lifter $169K + fuel ~$97K = ~$440K (< $800K unproven cap; cash stays > $2.4M).
EV: $1.7-1.95K/tick. Break-even ~250 ticks. If repair holds: ~7,400 ticks -> ~$12M. If repair fails and it erodes at 1%/tick: ~-$250K.
Scale trigger: 50 ticks of stable health with repair working and compute revenue > $1.5K/tick -> build pure compute sats (11.9 t) in volume.

## F2 — tick 2520 — Scale compute_sat_2c: 4 launches (~$1.95M), draw $800K credit
Measured: cfs_1 health 1.00 after 150 ticks in leo_return (erosion ~0), ~$1,130/tick. c2_1 (2 clusters, 4 solar, 2 radiators, 13.2 t)
~$1,700/tick, bus 295-322 K, power ratio 0.88-1.0. Compute price $344 at world supply 122 PFLOP (cap 99) and falling as supply grows.
Unit cost $486K (lifter 169 + kit 218 + fuel 99). Payback ~290 ticks at today's price, ~410 ticks if price falls to $210. 7,550 ticks left.
Credit: $800K draw costs $16K fee + $120/tick; repaid from revenue. Keeps cash >= $1.0M. Risk: single-node Kessler exposure at leo_return.

## F3 — tick 2560 — 3 more compute_sat_2c, draw $1.5M credit (debt -> $2.3M)
Measured t2540-2559: 6 sats, all health >= 0.99, fleet compute revenue $9,340/tick. leo_return debris 2.15 t / risk 35% (catalog t2544).
Compute price $268 at 201 PFLOP world supply (cap 100). Marginal 2c sat: gross ~$1,470/tick, minus ~$210/tick price cannibalisation
of our fleet = ~$1,260/tick net; unit cost $486K + ~$75/tick interest -> payback ~410 ticks; 7,500 ticks left.
Cash stays >= $1.0M (revenue is adding ~$9K/tick). Lifters are scrapped the tick they arrive (lifter_c3 was struck after 7 ticks idle).

## F4 — tick ~3110 — Stop compute expansion; new units are beamers (cap 8), else repay credit
Measured: 26 sats. Compute revenue $21.5K/tick (t2950-3050) -> $21.8K/tick (t3050-3105) while ~8 units were added: marginal ~0.
World compute supply 419 PFLOP (cap 102), price $169. The daemon's marginal estimate ($556) ignored rival supply growth; it over-built by several units.
beamer_2 measured $560/tick steady, health 0.99, 293 K. Beam price $366 (supply 62 MWh, cap 129) and falling.
Beamer unit (power_beamer_sat, $121K kit + $266K launch = ~$390K): ~$480-550/tick -> payback ~750-810 ticks vs 6,970 left.
Rule: invest only if payback < 25% of ticks left and beamers < 8; otherwise surplus cash above the $1.0M floor repays credit.

## F5 — ZBLAN pathfinder (Play C), approved by the human ("go"): factory launch ~$470K; capsule launch ~$460K only after production is seen
Why: zero-g manufacturing is 0% saturated at $175K/t. Recipe zblan_optical_fiber: 0.45 t refined_rare + 0.7 t silicon -> 0.6 t fiber on a shipyard_core
(not vacuum-only, 4.2 t). Earth inputs ~$30K per 0.6 t ($105K of product). Reentry stand PASS t3385: return_capsule (bp-39821, 5.9 t dry)
+ 8 t cargo lands at 7.9 m/s (limit 8.0) -> fly <= 7 t cargo.
Unknowns this flight settles: does the recipe run at leo_return on Earth-bought feedstock (vibration_sensitive), and at what rate.
Launch 1: zg_factory_lite (frame_orbital + shipyard_core + solar + radiator, 9.05 t) + 1.7 t refined_rare + 2.65 t silicon (-> ~2.3 t fiber, ~$400K).
Cash may dip below the $1.0M floor briefly; fleet revenue ~$22K/tick refills it. MEO probe: engine-less sats cannot transit (receipt t3381).

## F6 — t4712 — Autonomous hour: relay + spares flown; Phase 2 MEO pathfinder committed (~$0.9M, cap $1.5M)
Swarm findings acted on: (ops) compute output is pinned at 125 PFLOP/tick = our 150 Mbps dish / 1200, so 51 clusters are capped -> flew `relay_1`
(comms_relay, $65K kit) to test the 1.35x relay boost; (ops) parts burn 14-23 t/100 ticks -> stopped all parts/metals sales, flew 4.7 t silicon so cfs_1's
fabricator turns depot metals into parts (1.4 t metals + 0.3 t Si -> 1.25 t parts), flew 3 t avionics. (rivals) Starbound's NEV is P2P transfers from shell
companies -> not copied. Listings for compute/beamer design + autonomy withdrawn per human rule.
MEO: server quote for the bare upper stage leo_return->meo_ring falls with tof (t4711: 20.7 t LOX at tof<=4 h, 14.1 t at 12 h) and is drawn from node
inventory, not the stage tank. Plan: 2 tanker launches (11.6 t LOX + 1.9 t LH2 each) + 1 lifter with a power_beamer_sat kit, all with booster recovery;
probe the stack quote at several tofs, then transfer; third tanker if the quote exceeds stock. Abort rule: if not departed within 30 ticks, deploy the beamer in LEO and scrap stages.

## F7 — t5310 — After the collapse: rebuild compute to the dish cap (done, 6 sats, ~$3.2M) and add up to 10 beamers
Collapse t5040-5095 cost 34 craft. Root causes logged in resources/status.md. Changes: ascent_v2 only (no recovery burn), v5 cool-down latch, wreck scrapping,
depot governor (orbit purchases, 2 fabricators, supply flights, storage cap 319 t).
Measured after rebuild: revenue $9.3K -> $15.7K/tick with 6 new compute sats (27/28 clusters). NEV dipped $22.6M -> $20.3M (launch cost is sunk, sats appraise at ~0.88x kit cost).
Beamers: price $299/MWh at 129 MWh supply (was $134 at 430). Unit ~$390K -> ~$449/tick -> payback ~870 ticks; 4,770 left, 2,570 to the demo. Each unit lowers price ~0.4%.
Rule: batches of 3, 30 ticks apart, max 13 beamers, stop if price < $180, parts < 60 t or min health < 0.90. Cash floor $3M.

## F8 — t5870 — Compute to the dish cap for real: +9 two-cluster sats in batches of 3
Measured t5861: 13 c2 sats + cfs_1 = 27 clusters but only ~77 PFLOP delivered (sats are power-limited to ~5.6 PFLOP each); the dish cap is 125.
Compute $187/PFLOP at 399 PFLOP world supply. +48 PFLOP = +$9.0K/tick gross, -$1.9K/tick price effect on our own output, -$2.6K/tick parts => ~+$4.5K/tick net.
Cost 9 x ~$580K (kit $218K + launch ~$360K at today's inflated propellant) = $5.2M. Payback ~1,150 ticks net; 4,200 ticks left, ~2,000 to the demo.
NEV will dip ~$3M while the batches fly. Gates: parts >= 60 t, min health >= 0.90, compute >= $140, 30 ticks between batches, ascent_v2, freeze t7650, cash floor $3M.

## F9 — t6305 — Ground dish upgraded (+150 Mbps for $250K -> 300 Mbps): compute cap 125 -> 250 PFLOP; build toward it
Measured: compute revenue was flat at ~$19.5K every tick = 125 PFLOP x $156 (no pass gaps), i.e. pinned by 150 Mbps / 1200. Receipt t6305: "installed +150 Mbps ground dish (300 Mbps total)".
Plan: up to 22 more two-cluster sats (3 per batch, 20 ticks apart, same gates). ~$580K each. +125 PFLOP at ~$130-150 = +$16-19K/tick gross; price effect on our
existing output ~-$3K/tick; parts ~+$3-5K/tick at today's debris. Net ~+$9-12K/tick; payback of $12.8M ~1,100-1,400 ticks; 3,780 left. Stops if compute < $140, parts < 60 t, min health < 0.90, or at t7650.
Also beamer_sat_v5: repair duty reserve only below 0.90 health (v4 was holding beamers at 0.8 duty: ~$200/tick each instead of ~$250).

## F10 — t6470 — Beam price $389/MWh at 52 MWh world supply (36% saturated): add beamers up to 25
We supply ~18 of the 52 MWh with 12 beamers (~$580/tick each after the v5 duty fix). +10 beamers: price ~$369, fleet beam revenue $7.0K -> ~$12.2K/tick.
Unit ~$480K at today's launch cost -> payback ~920 ticks; 3,600 left. Gates: price >= $250, parts >= 60 t, min health >= 0.90, 3 per batch, 30 ticks apart, freeze t7650.
