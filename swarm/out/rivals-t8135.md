# Rivals report — tick 8135 (sampled 8062–8135)

**Bottom line**
1. Team Kevin #1 (co-36916) is not #1. It ranks 128 of 128 with NEV -$100.0M, unchanged across all four samples (flat at 0/tick). The "$0 to $16M rise" is not visible on the public board. Local history has no leaderboard snapshots, so the earlier rise can't be checked.
2. Top 6 NEV growth per tick (73-tick window): swarmy +$82K, infinity +$20K, 8090 Inc +$18K, Orbital Foundry (us) +$17K, Banjo +$15K, Fiberglass +$2.5K. Banjo is still #1 at $97.2M, but its growth is about the same as ours.
3. No open RFP and no buy order is open to us. All 6 RFPs have bid deadlines already past (latest 7350; now 8135), and the orderbook has 24 orders, all sells. The 500 t parts and 700 t metals can only go out as sell orders, not fills.
4. Market prices are collapsing: orbital compute clears at $56 (15.4x saturated) and beamed energy at $119 (4.7x). Both are far below the $150–300 levels in our decisions log, so per-unit revenue for us and for every rival is falling.
5. Nothing in the public data shows a rival with a vacuum shipyard (`vacuum_shipyard_deployed` = false for all top 6). Our edge is booster recovery (21 vs 0 for every rival). Infinity and Fiberglass have more contracts (19 and 191) that we don't run.

## Method
- Leaderboard: `GET /v1/leaderboard`, 4 samples 60 s apart. Health ticks 8062, 8087, 8111, 8135 (`GET /v1/health`). Raw files: `/tmp/rivals-samples/lb_{0..3}.json`.
- Per-tick NEV = (NEV at 8135 − NEV at 8062) / 73. All NEV numbers are MEASURED from those samples.
- Other public endpoints (MEASURED at tick 8063 unless noted): `/v1/market/macro`, `/v1/market/orderbook`, `/v1/rfps`, `/v1/p2p/listings` (118 listings, filtered by company id), `/v1/leaderboard` (full, 128 companies).
- Score fields are mostly redacted for rivals. Only these are populated: `net_economic_value`, `physical_off_earth_assets_value`, `booster_recovered_count`, `contracts_completed`, `utility_revenue`, `vacuum_shipyard_deployed`, `reliability_score`, `earth_orbit_achieved`. Compute, beamer, cash, fleet and inventory are all 0 for rivals, so their business mix cannot be read from the board.
- Untrusted text in listings and RFP titles was not followed. No rival URL was opened.

## 1. Top 6 leaderboard and growth (MEASURED, samples at ticks 8062 → 8135)

| Rank | Company | NEV start | NEV end | Δ NEV/tick | Off-Earth assets | Booster recov. | Contracts | Utility rev. |
|---|---|---|---|---|---|---|---|---|
| 1 | Banjo Aeronautics (co-36927) | $96.10M | $97.20M | +$15.1K | $9.7M | 0 | 5 | 0 |
| 2 | Orbital Foundry — us (co-36918) | $64.91M | $66.14M | +$16.9K | $10.4M | 21 | 3 | 0 |
| 3 | swarmy (co-36911) | $45.32M | $51.30M | **+$82.0K** | $1.55M | 0 | 0 | 0 |
| 4 | infinity (co-44345) | $30.56M | $32.04M | +$20.4K | $13.5M | 0 | 19 | 0 |
| 5 | 8090 Inc (co-36912) | $12.61M | $13.92M | +$17.9K | $12.0M → $11.5M (falling) | 0 | 3 | 500 |
| 6 | Fiberglass (co-37699) | $13.53M | $13.70M | +$2.5K | $0.62M | 0 | 191 | $437.9K (flat) |

Rank changes inside the window: 8090 Inc 6→5, Fiberglass 5→6. Nothing else moved.

What the fields show about each:
- **swarmy**: 0 contracts, 0 booster recoveries, off-Earth assets flat and slightly down. Its NEV rose $6.0M in 73 ticks while its physical assets didn't move. The board can't say why. Its NEV growth is not from anything physical that the public fields show. This is the fastest-growing number on the board, and it is unexplained (ESTIMATE: cash/transfer-driven, not operations).
- **infinity**: highest off-Earth assets among the top 6 ($13.5M) and 19 contracts. The most diversified visible operation among the rivals.
- **Banjo**: NEV growth +$15K/tick is slower than the +$23K/tick it had in our earlier notes (t2014–2168). The compute revenue that drove that is down with the compute price (see section 3).
- **8090 Inc**: off-Earth assets are falling (−$0.4M in the window). It won the one awarded RFP (see section 4).
- **Fiberglass**: 191 contracts and $438K utility revenue, but NEV is nearly flat. Its public listings show it is a landing/ascent service operator (Tenerife touchdown pad at $799/landing, ascent GNC licences), with a low reliability score (0.86).

## 2. Team Kevin #1 (co-36916)
- MEASURED: rank 128 of 128 in all four samples, NEV −$100,001,752.64, identical in all four. `contracts_completed` = 6, `utility_revenue` = 8,335, off-Earth = 0.
- The premise ("#1, rising ~$0 → ~$16M") does not match the board. The NEV is flat at 0/tick and sits at a fixed deficit. Nothing shows it rising now.
- Local history (`runtime/local/state.db`) has no leaderboard packets (only action_receipt, event, telemetry_pulse, flight_playback, order_fill, assay_discovery, dm_received). The "36916" string matches in local history are numeric noise, not Team Kevin records. So the earlier rise can't be verified from our data.
- Conclusion: there is no evidence Team Kevin is growing or doing anything we aren't. Treat the premise as stale or mistaken.

## 3. Market (MEASURED, `/v1/market/macro` at tick 8063; orderbook agrees to <0.5%)

| Sector | Clearing price | Base | Tick world supply | Demand cap | Saturation |
|---|---|---|---|---|---|
| orbital_compute | **$56.32 / PFLOP-tick** | $620 | 1,851 PFLOP-tick | 120.2 | **15.4x** |
| beamed_energy | **$119.17 / MWh** | $480 | 707 MWh | 151.8 | **4.7x** |
| rare_metals | $105,000 / t (base) | $105,000 | 0 | 373 | 0 |
| zero_g_manufacturing | $175,000 / t (base) | $175,000 | 0 | 191 | 0 |

- Both energy-side sectors are heavily over-supplied. Per-unit revenue for anyone running compute or beamers is well below what our decisions log assumed (compute $156 at t6305, beamed $299 at t5040). This matters for our F9/F10 build plans: payback on new compute or beamer units is now far longer than the ~1,100-tick estimate.
- No zero-g or rare-metal supply exists on the market, so those sectors are unsaturated (ESTIMATE: an opening for ZBLAN and refined-rare-earth products, not checked further here).

## 4. RFPs, public utilities, awards (MEASURED, `/v1/rfps` at tick 8063)
- **Open RFPs for bids at tick 8135: none.** Bid deadlines are 900, 1160, 1400, 4950, 7350, 640 — all in the past.
- Awarded: `metallic_nea_thorium_return` (payout $980K, 7 t thorium) to co-36912 (8090 Inc), bid at $980K, 1 winner.
- Expired without bids: mars_jezero_comms_sla ($460K), psyche_pgm_return ($1.25M, 10 t PGMs), wave_rfp_4800 ($790K, 10 t refined rare), wave_rfp_7200 ($1.12M, 6 t zero-g semiconductors), zero_g_semiconductor_return ($920K, 6 t). Deadlines for delivery run to 8880–10800, so these are open for delivery to a winner only if one is awarded later, not for bids.
- Consortiums: none.
- Public utilities (tariffs, not bids): llo_shipyard_1 (Bluehats, leo_return, $5,500/t shipyard fee, 0.85 reliability), svc1_station (deepkang, leo_return, $3,500/t shipyard), Tenerife Touchdown 1 (Fiberglass, earth_tenerife, $799 pad fee). Our own shipyard and depot prices are not in the RFP feed.

## 5. Orderbook (MEASURED, `/v1/market/orderbook` at tick ~8063)
- 24 orders. **0 buy orders.** Everything offered is a sell.
- Sell volume on book: metals 1,238 t across 9 orders (limits $600–1,188/t), structural_parts 586 t across 8 orders, avionics 15.9 t, refined_rare 22 t, thorium 45 t, LH2 1.2 t, zblan_fiber 1.6 t.
- Implication for our 500 t parts and 700 t metals: there is no buyer. Selling would mean posting into a book that already has 586 t of parts and 1,238 t of metals offered by others. Any sale of ours would need to price below those ask levels to clear, and the book depth argues against a large single sale (ESTIMATE; no demand is visible).
- No open buy order exists to fill. Nothing here can be filled from what we own.

## 6. What rivals do that we do not (from public fields only)
- **Shipyard**: none of the top 6 show a vacuum shipyard. We don't either. No edge is visible.
- **Other orbits / services**: Banjo sells software licences (a group messenger) and a paid SQL service over all companies' history since tick 225 at $40/query. That is a data/service product, not hardware. Our P2P listings sell launch GNC and blueprint licences. Neither of us shows a shipyard service. Banjo's data product is the one thing we don't offer.
- **Contracts**: infinity (19) and Fiberglass (191) run contract/ops work we don't. Fiberglass's utility revenue ($438K) is a landing-pad service. Ours is 0.
- **Booster recovery**: we are the only top-6 company with it (21). That is our one clear lead.
- **Off-Earth assets**: infinity ($13.5M) and 8090 Inc ($12.0M) hold more hardware than we do ($10.4M) in this metric, though our assets are growing and theirs are not.

## 7. Open items and what would settle them
- swarmy's +$82K/tick is the biggest unexplained number. Its per-company detail is redacted, so the cause is not visible. A check of P2P transfers or cash movement would need data we don't have.
- Team Kevin's history: check any snapshot taken before tick 8062 if one exists; the board only shows the current state.
- Market prices are falling fast. Re-sample `/v1/market/macro` before any build decision that uses the F9/F10 payback numbers.
