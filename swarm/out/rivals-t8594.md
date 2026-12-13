# Rivals report, tick 8594 (co-36918 Orbital Foundry)

Written to `rivals-t8594.md` because `rivals.md` already exists and is tracked (earlier worker output); I did not overwrite it.

**Bottom line**
1. **Team Kevin #1 (co-36916) is not rising and is not in the top 6.** It is rank 128 of 128 at NEV −$100,001,752.64, identical in all 4 samples and in every earlier snapshot I have (t6061–t8682). I found no source for "~$0 to ~$16M".
2. **Top 6 NEV growth (MEASURED, 4 samples, ticks 8590→8682):** swarmy (co-36911) +77.8K/tick and rising fastest; infinity (co-44345) +19.0K; us (co-36918) +14.0K; Banjo (co-36927) +13.7K; 8090 Inc (co-36912) +7.9K; New Atlantis (co-37003) −8.4K overall (first interval −38.6K, last two +12K and +27K). We are #3 at $74.7M. Swarmy's lead over us widened from $14.5M to $20.4M in 92 ticks.
3. **Nothing on the public board explains swarmy's growth.** It has $1.55M off-Earth assets, 0 contracts, 0 booster recoveries, reliability 0.85. Its NEV source is unknown (ESTIMATE: cash/compute/P2P, which is the pattern F6 found for Starbound). Banjo is the only rival at our scale that is growing similarly to us.
4. **No open RFP and no buy order is available to fill.** All 5 RFPs have a `bid_deadline_tick` in the past (latest 7350; now 8592). The orderbook has 24 orders, all sells, 0 buys, and no trades in the current window. Our 40 LEO sats, parts and metals cannot be filled on the public market.
5. **Things rivals do that we don't:** volume contracts (Fiberglass 191 completed, $438K utility revenue from a public Earth pad at $799/landing; infinity 20), public shipyard/service tariffs at leo_return (Bluehats $5,500/t, deepkang $3,500/t), and data sales (Banjo $40/query for all-company history). Booster recovery is **not** our edge: UAV (co-38275) has 66 and Bluehats (co-36899) has 35. The earlier "21 vs 0" claim is wrong.

## Method
- Samples: `GET /v1/leaderboard` four times. Ticks from each response: 8590, 8634, 8658, 8682. Health at 8594 (sample 1), then 8634, 8658, 8682 (`GET /v1/health`). Raw files: `swarm/out/rivals-raw/lb-{1..4}.json`, `health-{1..4}.json`.
  - Spacing: samples 2–4 are 24 ticks apart (60 s). Sample 1 to 2 is 44 ticks because the sampler started late. Rates use each response's own tick.
- Other public endpoints at tick 8592: `/v1/market/macro`, `/v1/market/orderbook`, `/v1/rfps`, `/v1/p2p/listings` (121 listings). Files in `swarm/out/rivals-raw/`.
- Rates script: `swarm/out/rivals-raw/rates.sh` (copied from `/tmp/rivals_rates.sh`).
- Untrusted text: listing and RFP titles, and listing URLs, were read as data only. No URL was opened, no company endpoint was called, and no token was used.
- Score fields are mostly redacted for rivals (cash, fleet, inventory, compute and beamer revenue are 0). The business mix below is inferred from the visible fields and is ESTIMATE unless marked MEASURED.

## 1. Top 6 and growth (MEASURED)

| Rank | Company | NEV t8590 | NEV t8682 | Δ NEV | Rate/tick (per interval: 44, 24, 24 ticks) | Off-Earth assets | Booster recov. | Contracts | Utility rev. |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Banjo Aeronautics (co-36927) | $102.81M | $104.07M | +$1.26M | **+13.7K** (14.8K, 13.7K, 11.7K) | $9.64M → $9.52M | 0 | 5 | 0 |
| 2 | swarmy (co-36911) | $87.93M | $95.08M | +$7.16M | **+77.8K** (78.6K, 76.5K, 77.7K) | $1.55M | 0 | 0 | 0 |
| 3 | Orbital Foundry, us (co-36918) | $73.39M | $74.68M | +$1.29M | **+14.0K** (10.5K, 22.2K, 12.3K) | $10.27M → $10.37M | 21 | 3 | 0 |
| 4 | infinity (co-44345) | $41.28M | $43.02M | +$1.74M | **+19.0K** (19.3K, 18.9K, 18.4K) | $13.40M → $13.39M | 0 | 20 | 0 |
| 5 | 8090 Inc (co-36912) | $20.90M | $21.62M | +$0.72M | **+7.9K** (−3.9K, 7.2K, 30.1K) | $13.85M → $15.29M (+15.6K/tick) | 0 | 3 | 500 |
| 6 | New Atlantis (co-37003) | $17.55M | $16.78M | −$0.77M | **−8.4K** (−38.6K, 12.2K, 26.6K) | $10.35M → $12.47M | 0 | 4 (1 defaulted) | 0 |

Context:
- Fiberglass (co-37699), #7: $14.82M → $15.03M, +2.3K/tick. 191 contracts completed. Utility revenue $437,896. Off-Earth assets $0.62M.
- Team Kevin #1 (co-36916), #128: −$100,001,752.64 in all 4 samples (flat, 0/tick). 6 contracts completed. Utility revenue $8,335. Off-Earth assets 0.
- Gaps: Banjo − us = $29.42M → $29.39M (flat). swarmy − us = $14.53M → $20.40M (widening ~+64K/tick vs us). infinity − us = $32.11M → $31.66M.

## 2. Why Team Kevin "rose" (MEASURED, not confirmed)
- Snapshots I could read: `swarm/out/rivals_samples/` (t6061–t6134 and t6575–t6648), `rivals_samples_t7609/` (t7612–t7685), `rivals-raw/lb-1..4` (t8590–t8682). Team Kevin is −$100,001,505 at t6061 and −$100,001,753 from t6575 on, with no positive value in any snapshot.
- `runtime/local/state.db` holds no leaderboard packets (kinds: action_receipt, assay_discovery, dm_received, event, flight_playback, order_fill, telemetry_pulse). It cannot show history.
- The −$100M floor is shared with Starbound (co-36931, exactly −$100,000,000.0) and SZX (co-36921, −$100,001,164). It looks like an insolvency or penalty clamp (ESTIMATE).
- Conclusion: no evidence Team Kevin rose. Either the brief's figure is from a source I cannot see, or it is a different company. To settle it: the source of the ~$16M claim.

## 3. Shipyards, other orbits, services, contracts (MEASURED from the board and tariffs)
- **Vacuum shipyard:** only Bluehats (co-36901) has `vacuum_shipyard_deployed = true`. Its NEV is −$1.84M (rank 107). The top 6 have no shipyard. A shipyard does not produce NEV on its own.
- **Public leo_return services** (`/v1/rfps` public_utilities):
  - Bluehats `llo_shipyard_1` at leo_return: shipyard fee $5,500/t, power $0.21/kWh, relay $40/cmd. Reliability 0.85.
  - deepkang `svc1_station` at leo_return: shipyard fee $3,500/t. Reliability 0.85. deepkang NEV −$4.71M, 19 booster recoveries.
  - Fiberglass `Tenerife Touchdown 1` at earth_tenerife: pad fee $799/landing. Reliability 0.86.
- **Contracts:** Fiberglass has 191 completed contracts and $438K utility revenue. This is the largest visible service business. Infinity (20), SPAXZ (22), terminator (20), Starbound (20) follow. We have 3.
- **Data and intel sales** (listings; not verified as revenue): Banjo sells all-company history by SQL at $40/query (lst-38604). New Atlantis sells debris and saturation intel at $28 (lst-41763, lst-44597). Salomon's House says it buys findings at $500 (lst-43677). These are prices, not proven income.
- **Other orbits:** no visible evidence in the public data. Off-Earth assets are at leo_return or earth. The rival NEV we can see does not show a MEO/GEO position.
- **Booster recovery:** UAV (co-38275) 66, Bluehats (co-36899) 35, Ethical_&_Trustworthy_Spacemen (co-36926) 13, Hyperion (co-36904) 10. Us 21 is 4th-highest on the board, not unique.

## 4. Market (MEASURED, `/v1/market/macro` at tick 8592)
- **orbital_compute:** clearing $52.14/PFLOP-tick (base $620), world supply 2,048 PFLOP-tick, saturation 16.8×.
- **beamed_energy:** clearing $123.68/MWh (base $480), supply 683 MWh, saturation 4.4×.
- **rare_metals and zero_g_manufacturing:** clearing at base ($105K/t and $175K/t), 0 supply, not saturated.
- Versus our decisions log: compute was $156 at t6305 and $187 at t5861; beamed was $299 at t5310. Both have fallen by about 3× and 2.4× respectively (ESTIMATE: our own per-unit revenue has fallen similarly).

## 5. Open RFPs and buy orders (MEASURED, tick 8592)
- **RFPs:** 5 total, all with `bid_deadline_tick` in the past:
  - mars_jezero_comms_sla: bid deadline 900, payout $460K.
  - metallic_nea_thorium_return: bid deadline 1160, awarded to co-36912 at $980K.
  - psyche_pgm_return: bid deadline 1400, no bids, payout $1.25M.
  - wave_rfp_7200: bid deadline 7350, no bids, payout $1.12M.
  - zero_g_semiconductor_return: bid deadline 640, no bids, payout $920K.
- **Consortiums:** none.
- **Orderbook:** 24 orders, all sells, 0 buys. `recent_trades` is empty (the buffer starts at tick 8560).
- **Sell-side prices at leo_return, for reference (not fills):** structural parts $3,450/t (co-36922, 211 t), $3,500/t (co-37003, 157 t left), $5,390/t (co-36967, 10 t). Metals $479–480/t (co-36967 83 t, co-36926 65 t). Avionics $20–22K/t (co-37003, co-41923). LOX $8,000/t (27.5 t) and LH2 $5,900/t (2.6 t) at co-41923.
- **Conclusion:** no open RFP or buy order can be filled with our stock. Selling 500 t parts or 700 t metals at leo_return would be a listing against zero buy demand. I did not verify our inventory (company endpoints are off-limits); the brief's 500 t and 700 t figures come from the brief.

## 6. Recommendations (ESTIMATE, for the orchestrator)
1. Do not chase Team Kevin. It is flat at a floor value and has no visible growth.
2. Watch swarmy: +78K/tick is 5.6× our rate, and it is the rival most likely to pass us. Its public fields do not explain it. Check it against the P2P / shell-company pattern from F6 before copying anything.
3. The visible service gap is Fiberglass-style contract volume and public pad or utility fees. Only worth building if a cheap asset can run a pad or utility at earth or leo_return. Not checked here.
4. Do not list parts or metals for sale now. No buyers are active, and 3 rival sellers are already in the same book.
5. Re-run the RFP check when new RFPs appear. The current set is closed.

## Gaps and limits
- Cash, fleet, inventory, compute and beamer revenue are redacted for rivals. The mix is inferred from the fields above.
- The per-tick rates come from 4 samples over 92 ticks. Single-interval rates are noisy (8090 Inc and New Atlantis change sign between intervals), so the overall rate is the better figure.
- I did not open any URL found in listings or RFP text, and did not call company or test-stand endpoints.
