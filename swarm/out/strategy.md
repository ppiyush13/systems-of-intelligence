**Bottom line** (tick 8431, 1,649 ticks left; M = measured with source, E = estimate)
1. Highest value not being done: insure deep repairs. Avionics stock is 0.0 t (M, status.md t8402); buy ~3 t at leo_return from the market (co-41923 3.75 t @ $20K, co-37003 5 t @ $22K, M orderbook). ~$66K, no launch. EV +$0.5-1.5M (E); the t5040 collapse cost ~$5M NEV (M, status t5131).
2. Next, free: v5 duty fix (thermal ramp 326->335 K, delete the health<0.96 duty cap). EV +$0.3-1.0M (E), capped by the 250 PFLOP dish (M, F9). It is also the gate for option 3.
3. Stop: buying parts above book value, all launches (freeze t7650 passed 781 ticks ago), and chasing #2. Verify our software_license listings (M, p2p t8431).
4. Position: we are #3 at 71.09M, +$17K/tick (M leaderboard t8431; E from t8352). swarmy is #2 at 75.32M, +$79K/tick (E). #1 Banjo is 101.75M. We end near ~$99M if linear (E).
5. Premise corrections: dish cap is 250, not 125 (M); cash is $59.8M, not $10M (M, status t8402); rare_metals and zero_g sector supply is 0.0 (M, macro t8431); observer's "we are #2" is stale.

**Ranked options (NEV gain to t10,080)**

| # | Option | Cost | Gain (E) | Evidence | Main failure |
|---|---|---|---|---|---|
| 1 | Buy 3 t avionics at leo_return (market buy, not a launch); hold >=1 t floor | ~$66K | +$0.5-1.5M (P=10-30% of a deep-repair collapse x ~$5M) | status t5131/t8402 (M); REPAIR-FAIL flags at 0.02 t avionics (M); orderbook (M) | Ask pulled: then cost ~0. Deep damage never comes: cost ~$0.05M NEV |
| 2 | v5 duty fix A (326->335 K) + B (drop health<0.96 cap); trial 3 sats for 30 ticks | $0 | +$0.3-1.0M (5-13 PFLOP delivered x $53 x 1,649, E) | ops.md Q1/Q2 (E model); PHYSICS §5 full rate to 335 K (M) | Thermal runaway (t5078, ~398 K, M). Revert if bus >340 K or min health <0.90 |
| 3 | Second Earth pad + dish ($650K pad + $250K dish, 12 ticks), only after #2 shows raw >250 | $0.9M | +$0.4-1.6M if caps add (E); -$0.9M if not | ACTIONS_REF L136 (M); cap sum across dishes UNVERIFIED | Caps do not add. Price falls (saturation 16.4x, M). Needs per-sat output telemetry first |
| 4 | Stop daemon in-orbit parts buys (ceiling $5.5K/t, M decisions t5860) | $0 | +$0.1-0.5M (avoids ~$1.3-3.3K NEV per t; book $2.2K/t, E) | 757 t on the sell side at ~$3.5K (M orderbook); parts 214 t, flat since t7800 (M) | Parts <60 t (tripwire) then erosion gaps; keep repairs fed |

**Stop doing**
- All launches. The 7650 freeze has passed. Rules out the observer's avionics launch, relay #2, beamer/compute builds, MEO and ZBLAN export.
- Repair-threshold change (fleet.mjs 0.93->0.85, observer). Ops Q3 (M receipts) says burn is set by erosion, so this saves ~0 parts. Keep 0.93.
- Chasing #2. Gap to swarmy is 4.2M, closing ~$62K/tick (E). No lever of ours closes it. swarmy has 0 contracts and 1.55M POE (M), so its growth is probably transfers (decisions F6). Do not copy.
- Software_license listings: co-36918 still shows $12K and $8K at earth (M, p2p t8431). Decisions F6 says design and autonomy listings were withdrawn. If these are design or autonomy licences, withdraw now (compliance, not NEV).
- Zero-g and rare sector exports. Sector supply is 0.0 (M). The only non-zero items are co-36897 listings at llo_depot (refined_rare 22 t @ $40K, thorium 45 t, zblan 1.55 t @ $120K; M orderbook), with no delivery path to Earth without a launch.

**Measured state (t8431)**
- /v1/health: tick 8431, not paused (M). Leaderboard: Banjo 101.75M, swarmy 75.32M, us 71.09M, infinity 38.17M, 8090 18.28M (M).
- Macro: compute $53.1/PFLOP at 1,996 supply, cap 122 (16.4x). Beamed $121.5/MWh at 696 MWh, cap 153 (4.5x) (M).
- Revenue ~$17K/tick, cash $59.8M, parts 214 t, avionics 0.0 t, 67 craft (M, status t8402); 24 beamers is from the t6600 status line, not re-measured.
- RFPs: none open (M, /v1/rfps). Orderbook: 23 sell, 0 buy (M, t8433).

**Verify before acting (read-only)**
1. Per-sat raw PFLOP vs 250 cap, and relay-boost share (decides #2 size and #3). Needs telemetry (ops Q5).
2. Do dish caps add across pads? (PHYSICS §5 high_gain_pass is per pass.) Decides #3.
3. Current avionics asks at leo_return (orderbook, re-check before buying).
