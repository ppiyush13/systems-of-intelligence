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
