# Status log (autonomous hour, appended every ~50 ticks by ground/control/fleet.mjs)

- t4796 | NEV $26.82M | cash $19.46M | rev $14550/tick | min health 0.93 | craft 48 | parts 255 t, avionics 0.0 t | boosters 10
  - repairs 838/1076 ok | compute $73/PFLOP, beam $134/MWh | flags: REPAIR-FAIL 22%: off-Earth robotic repair at 'leo_return' requires 0.41t structural_parts (have 0.12t)
  - phase: Phase 2 MEO attempt 2 (attempt 1 lost to our own daemon auto-scrapping the stage; mission lock added). Next: tanker + stack, depart tof 12 h; then Phase 3 reentry.

- t4846 | NEV $27.07M | cash $19.14M | rev $13928/tick | min health 0.88 | craft 49 | parts 244 t, avionics 0.0 t | boosters 12
  - repairs 33/33 ok | compute $69/PFLOP, beam $125/MWh | flags: HEALTH 0.88 < 0.90: showcase and spending paused
  - phase: Phase 2 MEO: beamer_meo2 arrived meo_ring t4822 (dv 4208 m/s, 37.8 t prop); verifying 20 ticks healthy. Next: Phase 3 reentry (capsule launch, return depot cargo to Earth).

- t4888 | NEV $27.31M | cash $19.73M | rev $13935/tick | min health 0.93 | craft 49 | parts 177 t, avionics 0.0 t | boosters 12
  - repairs 1050/1288 ok | compute $71/PFLOP, beam $133/MWh | flags: none
  - phase: FLEET FIRST: our failed capsule launch (t4842, ascent overshoot) added 39.5 t debris at leo_return -> erosion ~0.75%/tick. 3 resupply flights (parts+silicon+avionics) launched t4880; showcase paused. MEO beamer (arrived t4822) is eroding without repair: meo_ring debris rose to 29.8 t.

- t4938 | NEV $26.91M | cash $19.42M | rev $14092/tick | min health 0.93 | craft 49 | parts 191 t, avionics 0.0 t | boosters 15
  - repairs 151/151 ok | compute $69/PFLOP, beam $150/MWh | flags: none
  - phase: FLEET FIRST: our failed capsule launch (t4842, ascent overshoot) added 39.5 t debris at leo_return -> erosion ~0.75%/tick. 3 resupply flights (parts+silicon+avionics) launched t4880; showcase paused. MEO beamer (arrived t4822) is eroding without repair: meo_ring debris rose to 29.8 t.

- t4988 | NEV $27.24M | cash $20.19M | rev $15955/tick | min health 0.92 | craft 48 | parts 177 t, avionics 0.0 t | boosters 15
  - repairs 268/268 ok | compute $83/PFLOP, beam $160/MWh | flags: none
  - phase: FLEET FIRST: our failed capsule launch (t4842, ascent overshoot) added 39.5 t debris at leo_return -> erosion ~0.75%/tick. 3 resupply flights (parts+silicon+avionics) launched t4880; showcase paused. MEO beamer (arrived t4822) is eroding without repair: meo_ring debris rose to 29.8 t.

- t5038 | NEV $27.22M | cash $20.33M | rev $21706/tick | min health 0.77 | craft 48 | parts 77 t, avionics 0.0 t | boosters 18
  - repairs 413/519 ok | compute $144/PFLOP, beam $202/MWh | flags: HEALTH 0.77 < 0.90: showcase and spending paused
  - phase: Phases 1-3 done: RTLS (t4339), MEO (t4822), reentry (t5018, 5 t landed at 7.3 m/s). Now: fleet ops + parts fabrication; watching scout/observer for deals. Phase 4 lunar not planned (6+ launches, unscanned deposits).

- t5088 | NEV $25.92M | cash $19.61M | rev $11348/tick | min health 0 | craft 49 | parts 1 t, avionics 0.0 t | boosters 18
  - repairs 98/666 ok | compute $180/PFLOP, beam $223/MWh | flags: REPAIR-FAIL 85%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 65.38t) + 0.18t avionics (have 0.02t); HEALTH 0 < 0.90: showcase and spending paused
  - phase: Phases 1-3 done: RTLS (t4339), MEO (t4822), reentry (t5018, 5 t landed at 7.3 m/s). Now: fleet ops + parts fabrication; watching scout/observer for deals. Phase 4 lunar not planned (6+ launches, unscanned deposits).

- t5064-5110 EMERGENCY LOG
  - t5072 emergency resupply: 3 parts flights + fabricator tender; lifter_sup6 RUD (ascent_v4 overshoot, 3rd of this kind, +39.5 t debris). sup7/8/9 arrived.
  - t5078-5091 thermal runaways (beamer_5/19/20 and others at 397.9 K), c2_18 shattered. Parts had hit 0.4 t at t5042; 90 of 99 repairs failed.
  - t5083 daemon scrapped sup7/8/9 (+34 t parts from stages, +26.8 t cargo), deployed fabt_1. Parts 68 t at t5090.
  - t5108 orchestrator: uploaded compute_sat_v5 / beamer_sat_v4 (cool-down latch: off above 340 K until under 328 K; duty capped by health), bound to all live craft; scrapped 34 wrecks (health <= 6%) into the depot before they could shatter.
  - t5110 alive: cfs_1, c2_1, c2_2, c2_8, c2_11, c2_19, c2_24, c2_25, beamer_7, beamer_15, beamer_18, relay_1, fabt_1 (all >= 0.92). Cash $19.95M. Launches paused.

- t5131 | NEV $22.33M | cash $20.10M | rev $11381/tick | min health 0.91 | craft 13 | parts 48 t, avionics 0.0 t | boosters 21
  - repairs 2108/3024 ok | compute $183/PFLOP, beam $229/MWh | flags: REPAIR-FAIL 30%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 70.34t) + 0.18t avionics (have 0.02t); NEV down 13.8% in ~100 ticks
  - phase: EMERGENCY RECOVERY: fleet collapsed t5040-5095 (debris 93 t after our 3 failed ascents -> parts ran out -> thermal runaway). 34 wrecks scrapped, 13 craft alive and repaired, v5 cool-down latch bound, 2 fabricators making parts. ALL launches and showcase paused; no RTLS ascents until the overshoot is root-caused.

- t5181 | NEV $22.72M | cash $20.59M | rev $9621/tick | min health 0.92 | craft 13 | parts 14 t, avionics 0.0 t | boosters 21
  - repairs 106/106 ok | compute $186/PFLOP, beam $252/MWh | flags: none
  - phase: EMERGENCY RECOVERY: fleet collapsed t5040-5095 (debris 93 t after our 3 failed ascents -> parts ran out -> thermal runaway). 34 wrecks scrapped, 13 craft alive and repaired, v5 cool-down latch bound, 2 fabricators making parts. ALL launches and showcase paused; no RTLS ascents until the overshoot is root-caused.

- t5231 | NEV $22.56M | cash $20.31M | rev $9543/tick | min health 0.91 | craft 13 | parts 121 t, avionics 0.0 t | boosters 21
  - repairs 85/85 ok | compute $179/PFLOP, beam $237/MWh | flags: none
  - phase: EMERGENCY RECOVERY: fleet collapsed t5040-5095 (debris 93 t after our 3 failed ascents -> parts ran out -> thermal runaway). 34 wrecks scrapped, 13 craft alive and repaired, v5 cool-down latch bound, 2 fabricators making parts. ALL launches and showcase paused; no RTLS ascents until the overshoot is root-caused.

- t5250 | NEV $22.62M | cash $20.48M | rev $9367/tick | min health 0.92 | craft 13 | parts 138 t, avionics 0.0 t | boosters 21
  - repairs 2338/3254 ok | compute $177/PFLOP, beam $237/MWh | flags: REPAIR-FAIL 28%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 70.34t) + 0.18t avionics (have 0.02t)
  - phase: REBUILD under governor: compute back to the 125 PFLOP dish cap in batches of 3 on ascent_v2 (no recovery), gated on parts >= 60 t and min health >= 0.90. Depot kept >= 70 t parts by orbit purchases, 2 fabricators and supply flights. Launch freeze from t7650.

- t5295 | NEV $20.30M | cash $16.84M | rev $14245/tick | min health 0.93 | craft 19 | parts 275 t, avionics 0.0 t | boosters 21
  - repairs 2401/3317 ok | compute $179/PFLOP, beam $303/MWh | flags: REPAIR-FAIL 28%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 70.34t) + 0.18t avionics (have 0.02t); NEV down 8.8% in ~100 ticks
  - phase: REBUILD under governor: compute back to the 125 PFLOP dish cap in batches of 3 on ascent_v2 (no recovery), gated on parts >= 60 t and min health >= 0.90. Depot kept >= 70 t parts by orbit purchases, 2 fabricators and supply flights. Launch freeze from t7650.

- t5318 | NEV $20.64M | cash $17.19M | rev $15615/tick | min health 0.91 | craft 19 | parts 262 t, avionics 0.0 t | boosters 21
  - repairs 2472/3388 ok | compute $160/PFLOP, beam $245/MWh | flags: REPAIR-FAIL 27%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 70.34t) + 0.18t avionics (have 0.02t); NEV down 7.6% in ~100 ticks
  - phase: REBUILD under governor: compute back to the 125 PFLOP dish cap in batches of 3 on ascent_v2 (no recovery), gated on parts >= 60 t and min health >= 0.90. Depot kept >= 70 t parts by orbit purchases, 2 fabricators and supply flights. Launch freeze from t7650.

- t5329 | NEV $20.78M | cash $17.35M | rev $14792/tick | min health 0.92 | craft 19 | parts 244 t, avionics 0.0 t | boosters 21
  - repairs 2520/3436 ok | compute $161/PFLOP, beam $241/MWh | flags: REPAIR-FAIL 27%: off-Earth robotic repair at 'leo_return' requires 1.04t structural_parts (have 70.34t) + 0.18t avionics (have 0.02t); NEV down 7.9% in ~100 ticks
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5379 | NEV $19.14M | cash $15.29M | rev $16471/tick | min health 0.92 | craft 25 | parts 232 t, avionics 0.0 t | boosters 21
  - repairs 321/321 ok | compute $170/PFLOP, beam $261/MWh | flags: NEV down 11.2% in ~100 ticks
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5429 | NEV $18.57M | cash $14.59M | rev $25103/tick | min health 0.94 | craft 28 | parts 99 t, avionics 0.0 t | boosters 21
  - repairs 359/359 ok | compute $228/PFLOP, beam $311/MWh | flags: NEV down 10.7% in ~100 ticks
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5479 | NEV $19.41M | cash $15.02M | rev $23807/tick | min health 0.92 | craft 28 | parts 136 t, avionics 0.0 t | boosters 21
  - repairs 257/257 ok | compute $223/PFLOP, beam $306/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.
- t5470 orchestrator: cancelled both parts sell orders (100 t escrow had pushed free parts to 26.5 t, under the 50 t floor); no fills. Supply flight lifter_sup24 already launched by the daemon. Lesson: sell orders escrow stock; the daemon now owns all parts decisions and I post none.

- t5529 | NEV $20.05M | cash $16.13M | rev $21890/tick | min health 0.92 | craft 28 | parts 94 t, avionics 0.0 t | boosters 21
  - repairs 177/177 ok | compute $210/PFLOP, beam $283/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5579 | NEV $20.72M | cash $16.46M | rev $20895/tick | min health 0.93 | craft 28 | parts 96 t, avionics 0.0 t | boosters 21
  - repairs 159/159 ok | compute $202/PFLOP, beam $280/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5629 | NEV $21.20M | cash $17.11M | rev $20182/tick | min health 0.92 | craft 28 | parts 108 t, avionics 0.0 t | boosters 21
  - repairs 140/140 ok | compute $189/PFLOP, beam $281/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5679 | NEV $22.38M | cash $17.78M | rev $20146/tick | min health 0.93 | craft 28 | parts 103 t, avionics 0.0 t | boosters 21
  - repairs 99/99 ok | compute $188/PFLOP, beam $254/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5729 | NEV $22.88M | cash $18.75M | rev $19161/tick | min health 0.93 | craft 28 | parts 120 t, avionics 0.0 t | boosters 21
  - repairs 121/121 ok | compute $189/PFLOP, beam $245/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5779 | NEV $23.39M | cash $19.37M | rev $19696/tick | min health 0.93 | craft 28 | parts 111 t, avionics 0.0 t | boosters 21
  - repairs 199/199 ok | compute $191/PFLOP, beam $246/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5829 | NEV $23.91M | cash $19.64M | rev $19564/tick | min health 0.92 | craft 28 | parts 108 t, avionics 0.0 t | boosters 21
  - repairs 166/166 ok | compute $194/PFLOP, beam $232/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.
- t5860 orchestrator: 9 supply flights in 370 ticks cost ~$9K/tick. Daemon now buys parts asks <= $5.5K/t in orbit up to 170 t and only flies supply below 60 t (all-silicon cargo for the fabricators).

- t5862 | NEV $24.55M | cash $20.27M | rev $19270/tick | min health 0.96 | craft 28 | parts 117 t, avionics 0.0 t | boosters 21
  - repairs 4590/5506 ok | compute $191/PFLOP, beam $218/MWh | flags: none
  - phase: Compute rebuilt to 27/28 clusters (dish cap). Beam price $299 (rival beamer fleets died): adding beamers in batches of 3 up to 13 while price >= $180, parts >= 60 t, min health >= 0.90. All launches on ascent_v2. Freeze t7650.

- t5896 | NEV $24.95M | cash $20.69M | rev $18692/tick | min health 0.94 | craft 28 | parts 128 t, avionics 0.0 t | boosters 21
  - repairs 4674/5590 ok | compute $195/PFLOP, beam $217/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t5946 | NEV $23.90M | cash $18.52M | rev $22230/tick | min health 0.94 | craft 34 | parts 171 t, avionics 0.8 t | boosters 21
  - repairs 88/88 ok | compute $172/PFLOP, beam $215/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t5996 | NEV $23.37M | cash $17.80M | rev $25181/tick | min health 0.95 | craft 37 | parts 238 t, avionics 0.0 t | boosters 21
  - repairs 71/71 ok | compute $169/PFLOP, beam $192/MWh | flags: NEV down 6.3% in ~100 ticks
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6046 | NEV $25.11M | cash $19.09M | rev $25641/tick | min health 0.93 | craft 37 | parts 213 t, avionics 0.0 t | boosters 21
  - repairs 34/34 ok | compute $166/PFLOP, beam $188/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6096 | NEV $25.86M | cash $20.30M | rev $23886/tick | min health 0.93 | craft 37 | parts 212 t, avionics 0.0 t | boosters 21
  - repairs 14/14 ok | compute $167/PFLOP, beam $182/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6146 | NEV $27.33M | cash $21.51M | rev $24015/tick | min health 0.93 | craft 37 | parts 198 t, avionics 0.0 t | boosters 21
  - repairs 39/39 ok | compute $164/PFLOP, beam $178/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6196 | NEV $28.26M | cash $22.69M | rev $23348/tick | min health 0.92 | craft 37 | parts 172 t, avionics 0.0 t | boosters 21
  - repairs 98/98 ok | compute $156/PFLOP, beam $161/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6246 | NEV $29.56M | cash $23.71M | rev $23315/tick | min health 0.93 | craft 37 | parts 155 t, avionics 0.0 t | boosters 21
  - repairs 87/87 ok | compute $157/PFLOP, beam $155/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6296 | NEV $30.42M | cash $24.71M | rev $22336/tick | min health 0.93 | craft 37 | parts 153 t, avionics 0.0 t | boosters 21
  - repairs 71/71 ok | compute $154/PFLOP, beam $159/MWh | flags: none
  - phase: Fleet 28 craft, #2. Adding 9 compute sats (3 per batch, gated) to reach the 125 PFLOP dish cap; depot fed by orbit purchases first, supply flights below 60 t. Freeze t7650.

- t6321 | NEV $31.35M | cash $25.03M | rev $22655/tick | min health 0.95 | craft 37 | parts 139 t, avionics 0.0 t | boosters 21
  - repairs 5203/6119 ok | compute $146/PFLOP, beam $161/MWh | flags: none
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.

- t6371 | NEV $30.51M | cash $23.20M | rev $25708/tick | min health 0.93 | craft 43 | parts 215 t, avionics 0.6 t | boosters 21
  - repairs 3/3 ok | compute $135/PFLOP, beam $172/MWh | flags: none
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.

- t6421 | NEV $31.67M | cash $24.51M | rev $26643/tick | min health 0.94 | craft 43 | parts 206 t, avionics 0.0 t | boosters 21
  - repairs 33/33 ok | compute $131/PFLOP, beam $176/MWh | flags: none
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.

- t6471 | NEV $32.19M | cash $24.50M | rev $32907/tick | min health 0.92 | craft 46 | parts 221 t, avionics 0.0 t | boosters 21
  - repairs 66/66 ok | compute $143/PFLOP, beam $319/MWh | flags: none
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.

- t6497 | NEV $31.28M | cash $22.03M | rev $36177/tick | min health 0.93 | craft 52 | parts 279 t, avionics 0.0 t | boosters 21
  - repairs 5349/6265 ok | compute $135/PFLOP, beam $389/MWh | flags: none
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.

- t6547 | NEV $29.51M | cash $19.43M | rev $41107/tick | min health 0.92 | craft 61 | parts 369 t, avionics 0.3 t | boosters 21
  - repairs 64/64 ok | compute $134/PFLOP, beam $393/MWh | flags: NEV down 9.1% in ~100 ticks
  - phase: #2. Dish upgraded to 300 Mbps (cap 250 PFLOP). Governor adding compute sats 3 per batch every 20 ticks toward 44 c2 sats, gated on parts/health/price. Read-only swarm (scout, observer, rivals, ops, strategist) running. Freeze t7650.
- t6560 orchestrator: compute builds stopped at 75+ clusters (each further batch pays back after the demo at t7880). Beamers continue to 25 while beam >= $250. NEV dip 32.5M -> 29.5M over t6441-6537 was ~$10M of builds (12 compute sats, 6 beamers); no craft lost; revenue $23K -> $41.7K/tick.

- t6561 | NEV $29.51M | cash $18.59M | rev $42487/tick | min health 0.93 | craft 61 | parts 361 t, avionics 0.0 t | boosters 21
  - repairs 5429/6345 ok | compute $129/PFLOP, beam $392/MWh | flags: NEV down 8.3% in ~100 ticks
  - phase: Fleet 62 craft, revenue ~$42K/tick. Compute builds stopped; beamers to 25 while price >= $250. No losses. Swarm running. Freeze t7650.
- t6600 orchestrator: ALL builds stopped (compute target and beamer cap set to zero). Fleet 68 craft (24 beamers), revenue $42K/tick, avg health 0.975, leo_return debris 8.3 t, parts 390 t. NEV $29.9M, #2. From here spend is repairs and depot only.

- t6602 | NEV $30.04M | cash $18.89M | rev $42004/tick | min health 0.93 | craft 67 | parts 421 t, avionics 0.0 t | boosters 21
  - repairs 5469/6385 ok | compute $123/PFLOP, beam $355/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6652 | NEV $31.60M | cash $20.96M | rev $41433/tick | min health 0.93 | craft 67 | parts 392 t, avionics 0.0 t | boosters 21
  - repairs 93/93 ok | compute $121/PFLOP, beam $340/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6702 | NEV $33.82M | cash $22.99M | rev $39868/tick | min health 0.92 | craft 67 | parts 275 t, avionics 0.0 t | boosters 21
  - repairs 308/308 ok | compute $122/PFLOP, beam $317/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6752 | NEV $35.39M | cash $25.05M | rev $40665/tick | min health 0.92 | craft 67 | parts 217 t, avionics 0.0 t | boosters 21
  - repairs 215/215 ok | compute $116/PFLOP, beam $297/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6802 | NEV $37.53M | cash $26.76M | rev $37797/tick | min health 0.92 | craft 67 | parts 171 t, avionics 0.0 t | boosters 21
  - repairs 244/244 ok | compute $113/PFLOP, beam $299/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6852 | NEV $38.72M | cash $28.17M | rev $37181/tick | min health 0.93 | craft 67 | parts 179 t, avionics 0.0 t | boosters 21
  - repairs 239/239 ok | compute $112/PFLOP, beam $275/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6902 | NEV $40.33M | cash $29.73M | rev $34467/tick | min health 0.92 | craft 67 | parts 134 t, avionics 0.0 t | boosters 21
  - repairs 268/268 ok | compute $104/PFLOP, beam $255/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t6952 | NEV $41.61M | cash $31.17M | rev $33163/tick | min health 0.93 | craft 67 | parts 107 t, avionics 0.0 t | boosters 21
  - repairs 267/267 ok | compute $98/PFLOP, beam $227/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7002 | NEV $43.48M | cash $32.73M | rev $31315/tick | min health 0.92 | craft 67 | parts 84 t, avionics 0.0 t | boosters 21
  - repairs 113/113 ok | compute $91/PFLOP, beam $214/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7052 | NEV $44.66M | cash $34.25M | rev $30377/tick | min health 0.94 | craft 67 | parts 60 t, avionics 0.0 t | boosters 21
  - repairs 89/89 ok | compute $103/PFLOP, beam $211/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7102 | NEV $45.85M | cash $35.28M | rev $29047/tick | min health 0.92 | craft 67 | parts 42 t, avionics 0.0 t | boosters 21
  - repairs 199/199 ok | compute $81/PFLOP, beam $199/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7152 | NEV $46.53M | cash $36.39M | rev $28554/tick | min health 0.93 | craft 67 | parts 72 t, avionics 0.0 t | boosters 21
  - repairs 281/281 ok | compute $82/PFLOP, beam $204/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7202 | NEV $47.70M | cash $37.14M | rev $27837/tick | min health 0.93 | craft 67 | parts 82 t, avionics 0.0 t | boosters 21
  - repairs 149/149 ok | compute $100/PFLOP, beam $171/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7252 | NEV $48.74M | cash $38.16M | rev $26200/tick | min health 0.92 | craft 67 | parts 64 t, avionics 0.0 t | boosters 21
  - repairs 86/86 ok | compute $78/PFLOP, beam $170/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7302 | NEV $49.86M | cash $39.00M | rev $24463/tick | min health 0.93 | craft 67 | parts 204 t, avionics 0.0 t | boosters 21
  - repairs 64/64 ok | compute $79/PFLOP, beam $151/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7352 | NEV $50.82M | cash $40.23M | rev $24487/tick | min health 0.92 | craft 67 | parts 193 t, avionics 0.0 t | boosters 21
  - repairs 39/39 ok | compute $71/PFLOP, beam $144/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7402 | NEV $52.21M | cash $41.37M | rev $22638/tick | min health 0.93 | craft 67 | parts 183 t, avionics 0.0 t | boosters 21
  - repairs 20/20 ok | compute $71/PFLOP, beam $145/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7452 | NEV $53.06M | cash $42.49M | rev $22789/tick | min health 0.93 | craft 67 | parts 179 t, avionics 0.0 t | boosters 21
  - repairs 12/12 ok | compute $75/PFLOP, beam $143/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7502 | NEV $54.34M | cash $43.60M | rev $22305/tick | min health 0.92 | craft 67 | parts 164 t, avionics 0.0 t | boosters 21
  - repairs 44/44 ok | compute $69/PFLOP, beam $145/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7552 | NEV $55.02M | cash $44.41M | rev $21274/tick | min health 0.93 | craft 67 | parts 196 t, avionics 0.0 t | boosters 21
  - repairs 153/153 ok | compute $64/PFLOP, beam $140/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7602 | NEV $56.07M | cash $45.25M | rev $21067/tick | min health 0.93 | craft 67 | parts 214 t, avionics 0.0 t | boosters 21
  - repairs 67/67 ok | compute $63/PFLOP, beam $137/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7652 | NEV $56.94M | cash $46.27M | rev $20650/tick | min health 0.93 | craft 67 | parts 204 t, avionics 0.0 t | boosters 21
  - repairs 30/30 ok | compute $62/PFLOP, beam $134/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7702 | NEV $58.15M | cash $47.28M | rev $20234/tick | min health 0.93 | craft 67 | parts 199 t, avionics 0.0 t | boosters 21
  - repairs 15/15 ok | compute $62/PFLOP, beam $133/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7752 | NEV $58.91M | cash $48.26M | rev $20017/tick | min health 0.93 | craft 67 | parts 198 t, avionics 0.0 t | boosters 21
  - repairs 5/5 ok | compute $60/PFLOP, beam $132/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7802 | NEV $60.17M | cash $49.30M | rev $19979/tick | min health 0.93 | craft 67 | parts 197 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $60/PFLOP, beam $129/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7852 | NEV $60.93M | cash $50.26M | rev $19239/tick | min health 0.93 | craft 67 | parts 197 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $59/PFLOP, beam $125/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7902 | NEV $62.06M | cash $51.20M | rev $18859/tick | min health 0.93 | craft 67 | parts 197 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $58/PFLOP, beam $129/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t7952 | NEV $62.77M | cash $52.12M | rev $18117/tick | min health 0.93 | craft 67 | parts 195 t, avionics 0.0 t | boosters 21
  - repairs 9/9 ok | compute $57/PFLOP, beam $121/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8002 | NEV $63.85M | cash $52.99M | rev $17610/tick | min health 0.93 | craft 67 | parts 192 t, avionics 0.0 t | boosters 21
  - repairs 4/4 ok | compute $56/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8052 | NEV $64.57M | cash $53.91M | rev $18584/tick | min health 0.93 | craft 67 | parts 192 t, avionics 0.0 t | boosters 21
  - repairs 4/4 ok | compute $57/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8102 | NEV $65.60M | cash $54.81M | rev $17954/tick | min health 0.93 | craft 67 | parts 189 t, avionics 0.0 t | boosters 21
  - repairs 4/4 ok | compute $54/PFLOP, beam $119/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8152 | NEV $66.26M | cash $55.69M | rev $17512/tick | min health 0.93 | craft 67 | parts 189 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $55/PFLOP, beam $119/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8202 | NEV $67.34M | cash $56.60M | rev $19145/tick | min health 0.93 | craft 67 | parts 189 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $63/PFLOP, beam $127/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8252 | NEV $68.04M | cash $57.48M | rev $16855/tick | min health 0.93 | craft 67 | parts 189 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $54/PFLOP, beam $119/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8302 | NEV $69.03M | cash $58.31M | rev $16731/tick | min health 0.93 | craft 67 | parts 189 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $52/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8352 | NEV $69.77M | cash $59.03M | rev $17160/tick | min health 0.92 | craft 67 | parts 169 t, avionics 0.0 t | boosters 21
  - repairs 67/67 ok | compute $53/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8402 | NEV $70.64M | cash $59.76M | rev $17012/tick | min health 0.93 | craft 67 | parts 214 t, avionics 0.0 t | boosters 21
  - repairs 63/63 ok | compute $53/PFLOP, beam $121/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8452 | NEV $71.32M | cash $60.62M | rev $16974/tick | min health 0.93 | craft 67 | parts 192 t, avionics 0.0 t | boosters 21
  - repairs 71/71 ok | compute $52/PFLOP, beam $122/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8502 | NEV $72.35M | cash $61.48M | rev $17196/tick | min health 0.93 | craft 67 | parts 148 t, avionics 0.0 t | boosters 21
  - repairs 113/113 ok | compute $53/PFLOP, beam $123/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8555 | NEV $72.56M | cash $62.13M | rev $17041/tick | min health 0.92 | craft 67 | parts 192 t, avionics 0.0 t | boosters 21
  - repairs 101/101 ok | compute $52/PFLOP, beam $123/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8605 | NEV $73.42M | cash $62.64M | rev $17158/tick | min health 0.93 | craft 67 | parts 166 t, avionics 0.0 t | boosters 21
  - repairs 67/67 ok | compute $52/PFLOP, beam $124/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8655 | NEV $74.28M | cash $63.48M | rev $16778/tick | min health 0.94 | craft 67 | parts 232 t, avionics 0.0 t | boosters 21
  - repairs 67/67 ok | compute $51/PFLOP, beam $129/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8705 | NEV $74.76M | cash $64.30M | rev $16327/tick | min health 0.93 | craft 67 | parts 232 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $49/PFLOP, beam $123/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8755 | NEV $76.09M | cash $65.20M | rev $18569/tick | min health 0.93 | craft 67 | parts 219 t, avionics 0.0 t | boosters 21
  - repairs 39/39 ok | compute $58/PFLOP, beam $133/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8805 | NEV $76.44M | cash $66.01M | rev $16118/tick | min health 0.95 | craft 67 | parts 209 t, avionics 0.0 t | boosters 21
  - repairs 67/67 ok | compute $49/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.

- t8855 | NEV $77.55M | cash $66.81M | rev $16154/tick | min health 0.93 | craft 67 | parts 195 t, avionics 0.0 t | boosters 21
  - repairs 0/0 ok | compute $48/PFLOP, beam $120/MWh | flags: none
  - phase: HOLD: all builds stopped at t6600. 68 craft, ~$42K/tick. Daemon: repairs, depot, re-sync only. Swarm running. Freeze t7650.
