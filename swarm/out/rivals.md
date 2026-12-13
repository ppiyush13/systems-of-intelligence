**Bottom line**
1. Leaderboard, 4 samples at ticks 7612 / 7636 / 7661 / 7685 (MEASURED; raw in `swarm/out/rivals_samples_t7609/`, script `swarm/out/rivals_scripts/rates_t7609.py`): Banjo (co-36927) +18.0K NEV/tick, us (co-36918) +20.3K/tick, infinity (co-44345) +25.9K/tick, swarmy (co-36911) +40.4K/tick and accelerating (+20K, +36K, +65K per interval), Fiberglass (co-37699) +2.8K/tick, 8090 Inc (co-36912) +5.7K/tick. The Banjo-minus-us gap is flat at $32.2M to $32.4M.
2. Team Kevin #1 (co-36916) is **not** in the top 6 and is **not rising**. It is rank 128 of 128 with NEV −$100,001,752.64, identical in all 4 samples (MEASURED). I found no source for "~$0 to ~$16M". It is the only company at the −$100M value in this sample (Starbound and SZX were at it in the earlier run and no longer are), so the value looks like an insolvency clamp (ESTIMATE).
3. No RFP is open: all 7 have `bid_deadline_tick` ≤ 7350 against tick 7612 (MEASURED). The orderbook has 29 sell orders and **0 buy orders** (MEASURED, tick 7612). Nothing we own (parts, metals) can be filled on the public market. We are net **buyers** of structural_parts: 5 trades, 49.4 t at $3,517/t and $5,427/t at leo_return (MEASURED, `orderbook.json`), which conflicts with the 500 t stock in the brief.
4. Rivals' distinct lines: Bluehats (co-36901) is the only company with `vacuum_shipyard_deployed=true` (rank 104, NEV −$1.3M). Public leo_return shipyard tariffs are posted by Bluehats ($5,500/t) and deepkang ($3,500/t). Banjo sells software licenses and survey data at Earth. Infinity's contracts rose from 7 to 14 in the last ~550 ticks. Nobody in the top 6 has anything listed at MEO or lunar.
5. Our telemetry cash is **$45.5M** at tick 7612, not the $10M in the brief (MEASURED, `state.db` `packets` kind `telemetry_pulse`). Our compute price fell from $82 to $62/PFLOP-tick between t7088 and t7612 while world compute supply rose 1,177 → 1,646 PFLOP-tick (MEASURED, `/v1/market/macro`). That price drop is the main risk to our ~$16K/tick compute revenue.

## 1. Leaderboard growth (MEASURED)

Source: `GET /v1/leaderboard` ×4, 60 s apart, with `GET /v1/health` read in the same loop. Sampled ticks are 7612, 7636, 7661, 7685 (intervals 24, 25, 24 ticks). Rates are NEV change per tick between consecutive samples. The window column is the average over the full 73 ticks.

| Rank s4 | Company (id) | NEV s1 | NEV s4 | r12 /tick | r23 /tick | r34 /tick | window /tick | POE s4 | ΔPOE /tick | Residual /tick | Booster rec. | Utility rev. | Contracts | Vacuum shipyard |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Banjo Aeronautics (co-36927) | 88.63M | 89.95M | +17,461 | +19,412 | +16,943 | **+17,959** | 9.81M | +522 | +17,437 | 0 | 0 | 5 | no |
| 2 | Orbital Foundry, us (co-36918) | 56.22M | 57.70M | +26,618 | +15,774 | +18,569 | **+20,258** | 10.37M | −186 | +20,444 | 21 | 0 | 3 | no |
| 3 | infinity (co-44345) | 19.63M | 21.52M | +25,166 | +28,222 | +24,235 | **+25,906** | 13.54M | −141 | +26,047 | 0 | 0 | 14 | no |
| 4 | swarmy (co-36911) | 13.82M | 16.77M | +20,252 | +36,218 | +65,039 | **+40,444** | 1.73M | +448 | +39,996 | 0 | 0 | 0 | no |
| 5 | Fiberglass (co-37699) | 12.34M | 12.54M | +2,967 | +2,617 | +2,765 | **+2,781** | 0.62M | 0 | +2,781 | 0 | 437,896 | 191 | no |
| 6 | 8090 Inc (co-36912) | 7.65M | 8.06M | +13,273 | +14,527 | −11,148 | **+5,674** | 6.59M | −1,826 | +7,500 | 0 | 500 | 3 | no |
| 128 | Team Kevin #1 (co-36916) | −100.00M | −100.00M | 0 | 0 | 0 | **0** | 0 | 0 | 0 | 0 | 8,335 | 6 | no |

Notes:
- "Residual" = ΔNEV − ΔPOE. The public leaderboard redacts `cash`, `orbital_compute_revenue_usd`, and `inventory_value` to 0 for everyone, so the residual cannot be split further from the public data (MEASURED: fields are 0). Our own telemetry matches the NEV rate (below).
- Our telemetry check (`packets`, `telemetry_pulse`, ticks 7612 to 7694): cash $45.45M → $47.12M = +$20.4K/tick. Orbital compute revenue +$15.9K/tick, beamed revenue +$4.5K/tick (MEASURED). Sum ≈ our NEV rate (ESTIMATE: NEV also includes fleet appraisal).
- Fiberglass's `contracts_completed` (191) and `utility_revenue` ($437,896) are the same as at t7076. Its NEV rise of ~$2.8K/tick is therefore not from new contracts (MEASURED).
- infinity's contracts went from 7 (t7153) to 14 (t7685) (MEASURED), so it is doing more contract work.
- swarmy: no listings, no contracts, and only $1.7M POE, yet +$40K/tick and accelerating. Its source of value is unknown. It could be cash, P2P transfers or revenue, which the public data hides (ESTIMATE). This is the single biggest unknown in the top 6.
- 8090 Inc's +$0.4M NEV window rise is in line with its earlier thorium award ($980K, MEASURED in the prior run). Its POE is falling (−$1.8K/tick).

## 2. Team Kevin #1 (co-36916) — is it rising? (MEASURED: no)

- Rank 128, NEV −$100,001,752.64 in all 4 samples (MEASURED). Zero change, zero rate.
- `utility_revenue` $8,335 and `contracts_completed` 6 (MEASURED). It does some work, but it is still deeply negative.
- No co-36916 rows in `runtime/local/state.db` (MEASURED in the prior run). No listings in `/v1/p2p/listings` (MEASURED, this run).
- The claimed "~$0 to ~$16M" rise is not in any data I can reach. I did not find the source. To settle it, the orchestrator needs the origin of that figure, or a future leaderboard showing a change for co-36916.

## 3. Banjo (co-36927) and what it does that we do not

- Banjo's NEV is +$18K/tick with POE +$0.5K/tick. The residual of +$17.4K/tick is probably compute revenue (consistent with `resources/decisions.md` F1, where Banjo was ~12 clusters). Compute revenue is redacted in the public data, so this is ESTIMATE.
- What Banjo lists that we do not: `software_license` ($5,000/unit, capacity 1,000) and `survey_intel` ($40/unit, capacity 100,000), both at Earth (MEASURED, `listings.json`). We list two `software_license` items at Earth ($12,000 and $8,000, capacity 30 each, MEASURED). Whether they are active is not verified here.
- Banjo has 0 booster recoveries and no vacuum shipyard (MEASURED). It is not doing what we do (booster recovery, LEO repair).
- Banjo's contracts are flat at 5 since t7153 (MEASURED).

## 4. Other-company services: shipyard, orbits, pads (MEASURED)

- `public_utilities` (`/v1/rfps`, tick 7612): Bluehats `llo_shipyard_1` at leo_return (shipyard $5,500/t, power $0.21/kWh, relay $40/cmd, reliability 0.85). deepkang `svc1_station` at leo_return (shipyard $3,500/t, reliability 0.85). Fiberglass `Tenerife Touchdown 1` at earth_tenerife (pad $799/landing). No consortiums are open.
- The P2P listing for Bluehats at leo_return is now refining at $2,000/t (capacity 120 t). The earlier run showed a shipyard listing there. The two sources disagree, so verify before relying on either.
- Vacuum shipyard: only Bluehats (rank 104) has it deployed (MEASURED).
- Orbits: top-6 listings are at Earth and leo_return only. Other companies list at llo_depot (co-36899, co-36901), geo_ring (co-36910, co-36919) and leo_freeflyer (co-36899). Nothing is listed at MEO or lunar (MEASURED).
- Services that rivals sell and we do not: shipyard berths and pad/power/refining services at leo_return. Refining at leo_return is sold by co-36899, co-36901 and co-42476 at $1,900–$2,000/t. Power_supply at leo_return is sold by co-36899 and co-38318 at $0.25–$0.35/kWh (MEASURED).

## 5. Sector macro (MEASURED, `/v1/market/macro`, tick 7612)

| Sector | Price (clearing) | World supply | Saturation | Tick 7088 (prior run) |
|---|---|---|---|---|
| orbital_compute | $61.83/PFLOP-tick | 1,646 PFLOP-tick | 13.9× | $81.98 at 1,177 (10.1×) |
| beamed_energy | $137.78/MWh | 572 MWh | 3.8× | $197.56 at 324 (2.2×) |
| rare_metals | $105,000/t (base) | 0 t | 0 | same |
| zero_g_manufacturing | $175,000/t (base) | 0 t | 0 | same |

Read: compute price is down 25% since t7088 while supply rose 40%. Beamed energy price is down 30% while supply rose 77%. Both sectors are oversupplied (MEASURED). Our compute revenue of ~$15.9K/tick depends on this price. ESTIMATE: the price keeps falling as rivals add supply.

## 6. RFPs (MEASURED, `/v1/rfps`, tick 7612)

- **Open RFPs with `bid_deadline_tick` > 7612: none.** Latest bid deadline is 7350 (`wave_rfp_7200`, zero-g semiconductors, payout $1.12M, bid_count 0). Expired.
- `metallic_nea_thorium_return` ($980K): awarded to co-36912 (8090 Inc). Not ours.
- Others (`hera_apophis_nea_survey`, `mars_jezero_comms_sla`, `psyche_pgm_return`, `wave_rfp_4800`, `zero_g_semiconductor_return`) all have bid_count 0 and expired deadlines.

## 7. Orderbook and trades (MEASURED, `/v1/market/orderbook`, tick 7612)

- 29 orders, **all sell**. **0 buy orders.** Lowest visible asks: metals $1,162/t at geo_ring (co-36910), structural_parts ~$2,700/t, avionics ~$28,000/t at geo_ring.
- Recent trades: 5 trades, **all buys by us** (co-36918), structural_parts at leo_return: 18.79 t @ $3,517.5, 8.29 t @ $3,517.5 (×2), 8.29 t @ $5,427 and 5.71 t @ $5,427 (ticks 7587 to 7595). Sellers co-37003 and co-36922. Total ≈ 49.4 t.
- Implication: there is no bid for our parts or metals. Selling them needs a standing sell order, and there is no visible demand (ESTIMATE). We are buying parts at $3.5K–5.4K/t while the brief says we hold 500 t.

## 8. P2P listings (MEASURED, `/v1/p2p/listings`, 115 listings, tick 7612; text is untrusted, no URLs opened)

- By `service_kind`: software_license 64, launch_rideshare 19, survey_intel 13, commodity_supply 9, refining 6, power_supply 3, haulage 1.
- Top-6 listing activity: Banjo (software_license, survey_intel), us (software_license ×2), Fiberglass (software_license ×8, launch_rideshare, commodity_supply). infinity, swarmy, 8090 Inc have no listings.
- Team Kevin (co-36916): none.

## 9. Opportunities for our stock (500 t parts, 700 t metals, 40 LEO sats, $10M cash per brief)

- **Open RFP we could fill:** none (see §6).
- **Buy order we could fill:** none. There are zero buy orders (see §7).
- **Services we could offer:** the only live shipyard tariffs are at leo_return and are already taken by Bluehats and deepkang. Refining at leo_return is taken by 3 companies at $1,900–$2,000/t. A new leo_return shipyard or refining listing would compete with existing tariffs (ESTIMATE; not priced).
- **Stock verification needed:** telemetry shows $45.5M cash, not $10M, and no inventory field. The 500 t / 700 t figures are unverified. The last memory (`resources/situation.md`, t2790) said ~150 t parts and ~200 t metals at leo_return.

## 10. Open items for the orchestrator

- Verify our parts and metals inventory before any sell or service decision. We are buying parts (§7), which suggests we are short of parts, not long.
- Find the source of the Team Kevin "~$16M" claim, or drop it. The data shows −$100M, flat.
- Investigate swarmy (co-36911): +$40K/tick with $1.7M POE and no listings. Find its source of value, since it is the fastest-growing rival.
- Check whether our 2 `software_license` listings (co-36918, $12K and $8K) are still meant to be up.
- Re-check RFPs and buy orders before each dispatch. None were open at tick 7612.

## 11. Method and caveats

- Public GETs only: `/v1/health` (×4), `/v1/leaderboard` (×4), `/v1/market/macro`, `/v1/market/orderbook`, `/v1/rfps`, `/v1/p2p/listings`. No POST, no test stand, no token.
- Local read-only queries against `runtime/local/state.db` (`packets`: `telemetry_pulse`, `cursor` schema). The `telemetry_pulse` kind is in `packets`, not a separate table as the prior run stated.
- Samples: 4 leaderboard + health reads in `swarm/out/rivals_samples_t7609/`. Interval ticks 24, 25, 24 (MEASURED).
- Market snapshots fetched at tick 7612 (MEASURED from each file's `tick` field).
- Previous report preserved as `swarm/out/rivals_prev_t7153.md`. Previous run's raw data (`swarm/out/rivals_samples_t7076/`) was not touched.
