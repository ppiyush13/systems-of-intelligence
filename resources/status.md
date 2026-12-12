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
