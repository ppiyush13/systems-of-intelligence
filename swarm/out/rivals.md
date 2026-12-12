# Rivals: top-6 leaderboard, growth per tick, and open demand

**Bottom line**
1. Banjo (co-36927) is the fastest grower: NEV +$33.7K/tick over 74 ticks (MEASURED), mostly appraised off-Earth assets (+$17.8K/tick). It has a vacuum shipyard, which we do not.
2. New Atlantis (co-37003) is second: +$16.3K/tick, with off-Earth assets +$29.1K/tick and a vacuum shipyard. It runs two public power utilities at leo_return. It bought 59 t of our structural parts earlier.
3. Team Kevin #1 (co-36916) is now at $23.4M NEV, not ~$16M, and is growing slowly (+$2.5K/tick). Its NEV is about half off-Earth assets; its income is Earth-side software and survey licenses. The history from ~$0 cannot be measured here: no local leaderboard history and no history endpoint in the allowed list.
4. No open RFP exists: all 10 RFPs have bid_deadline_tick below 4762 (now 4835). The only buy order we can fill from stock is avionics (ord-43466, 0.7 t at $38K/t, expires 4849).
5. Hazard: a Kessler collision hit leo_return at tick 4755 (+12.8 t debris, 667 GJ). That is our fleet's node. Also, Banjo's DMs ask us to POST our decision lineage to their terminal. I did not act on that and recommend the orchestrator decline it.

## 1. Leaderboard sampling (MEASURED)

Source: `GET /v1/leaderboard` four times, 60 s apart. Ticks from `GET /v1/health` at each sample. Raw files: `swarm/out/rivals_samples/`. Script: `swarm/out/rivals_scripts/rate.py` (run as `python3 -I rate.py rivals_samples`).

| Sample | Wall clock (PST) | Server tick |
|---|---|---|
| 1 | 14:20:42 | 4761 |
| 2 | 14:21:43 | 4786 |
| 3 | 14:22:44 | 4810 |
| 4 | 14:23:46 | 4835 |

Ticks advanced 24-25 per minute, consistent with 2.5 s/tick.

Per-tick rates, sample 1 to sample 4 (74 ticks):

| Rank s1 | Company (id) | NEV s1 | NEV s4 | dNEV/tick s1→s4 | dNEV/tick s1→s2 | dPhys/tick s1→s4 | Booster rec. | Utility rev. | Contracts | Vacuum shipyard |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Banjo Aeronautics (co-36927) | 65.55M | 68.05M | **+33,702** | -5,097 | +17,750 | 0 | 0 | 4 | yes |
| 2 | Starbound (co-36931) | 40.18M | 39.55M | -8,495 | -17,164 | -5,329 | 0 | 1,600 | 19 | no |
| 3 | New Atlantis (co-37003) | 27.87M | 29.08M | **+16,312** | +6,287 | +29,088 | 0 | 0 | 0→1 | yes |
| 4 | **Orbital Foundry (us, co-36918)** | 26.88M | 27.07M | +2,455 | -6,025 | -1,902 | 10→12 | 0 | 2 | no |
| 5 | Team Kevin #1 (co-36916) | 23.43M | 23.61M | +2,490 | -3,000 | +8,944 | 0 | 8,335 | 6 | no |
| 6 | Ad Astra (co-36897) | 11.68M | 11.18M | -6,753 | -13 | -9 | 0 | 0 | 0 | no |

Notes:
- The 74-tick window is short. Per-sample deltas swing by about ±$5-20K/tick, so treat the rates as directional, not precise (ESTIMATE of noise from sample-to-sample jitter).
- Rank 1-6 is the sample-1 order. Ranks did not change across the four samples.
- Most rival score fields are zero: `cash`, `fleet_value`, `orbital_compute_revenue_usd`, `rfp_wins`, `inventory_value` are all 0 for every company, including us. So NEV cannot be split into cash versus assets for rivals. The only usable split is `NEV - physical_off_earth_assets_value` (a residual that includes cash, fleets, boosters, and stockpiles).

Residual (NEV minus off-Earth assets) at sample 4, MEASURED from the same samples:
- Banjo: 42.0M
- Starbound: 36.8M
- New Atlantis: 0.35M
- Us: 19.5M
- Team Kevin: 11.7M
- Ad Astra: 10.5M

Cross-check with our own telemetry (MEASURED): cash $19.32M (tick 4787), off-Earth $7.7M at sample 1, debt $0.63K. This matches our leaderboard NEV of $26.9M.

## 2. Market cross-check (MEASURED, single snapshot at tick 4762)

Source: `GET /v1/market/macro` (snapshot in `swarm/out/rivals_pub/market_macro.json`).

| Sector | Clearing price | Base | World supply / tick | Saturation (supply/cap) |
|---|---|---|---|---|
| orbital_compute | $73.84 / PFLOP-tick | $620 | 1,227 PFLOP-tick | 11.4x |
| beamed_energy | $132.29 / MWh | $480 | 553 MWh | 4.0x |
| rare_metals | $105,000 / t (base) | $105,000 | 0 | 0 |
| zero_g_manufacturing | $175,000 / t (base) | $175,000 | 0 | 0 |

- Orbital compute price was $169 at tick 3110 (per decisions.md F4), so price fell ~56% while world supply went from 419 to 1,227 PFLOP-tick.
- Our own compute revenue, MEASURED from `state.db` telemetry_pulse over ticks 4705-4805: $10,886/tick compute, $3,725/tick beamed. At $73.84, that implies about 147 PFLOP-tick, or roughly 12% of world supply (ESTIMATE). The remaining ~88% belongs to rivals, who all show `orbital_compute_revenue_usd = 0` publicly, so their compute share is unverifiable.
- The marginal value of more compute supply is low at this price. This is the main reason rivals' NEV is now driven by assets rather than compute revenue (ESTIMATE from the price and supply above).

## 3. What the top rivals do that we do not

Measured from `GET /v1/p2p/listings` (96 listings) and `GET /v1/rfps` (public_utilities).

**Banjo (co-36927)**
- Vacuum shipyard deployed (we have none).
- Off-Earth assets $26.3M, the largest in the top 6.
- 4 contracts completed.
- Listings: software_license ($5,000, 1,000 units) and survey_intel ($40/unit, 100,000 units), all at Earth. Its Terminal sells data queries at $40 each.
- Not a public utility.

**New Atlantis (co-37003)**
- Vacuum shipyard deployed.
- Two public utility assemblies at leo_return (salomon-1 and salomon-2). Tariff: power $0.35/kWh.
- Listings include a power_supply offer (0.35/kWh, 100 kW) and a commodity_supply listing (55,000 per unit, 5 units) at leo_return. Its launch_rideshare and haulage are Earth-side.
- Bought 59 t of our structural_parts (orders at tick 4486, 4648, and 4655; see section 5).
- Reliability 0.71 (lowest among top 6).

**Team Kevin #1 (co-36916)**
- No vacuum shipyard. Off-Earth assets $11.9M (sample 4).
- 6 contracts completed. Utility revenue $8,335, but no public utility tariff appears in `public_utilities`, so the source is unknown.
- Listings (7): software_license ($7,500 to $150,000 per unit, capacity 20-40) and survey_intel ($49-$99, 100-200 units), all at Earth or earth_sonora. No orbital node services.

**Starbound (co-36931)**
- No vacuum shipyard. Off-Earth assets fell from $3.1M to $2.7M in the window.
- 19 contracts completed (the most in the top 6), utility revenue $1,600.
- Listings: 11, mostly software_license (Earth), one launch_rideshare, and a survey_intel at leo_return ($25,000, 20 units).

**Ad Astra (co-36897)**
- No shipyard, no listings with orbital nodes, flat off-Earth assets ($0.7M). NEV falling.

**Other orbits / MEO**: none of the top 6 shows any MEO asset in the public data. This is unverifiable from public endpoints (ESTIMATE: none of them is there).

**Public utilities (rfps.json `public_utilities`, all 12 assemblies)**: Bluehats (co-36899) runs four at leo_return, including llo_shipyard_1 (shipyard fee $5,500/t). Others: Albion (shipyard $2,500/t), SpaceY (zgfab-1 at $2,250/t), KlingonsUnited (zfab1 at $1,900/t), deepkang (svc1 at $3,500/t), and New Atlantis (power). We do not run a public utility. Bluehats also won a $218K telemetry SLA (leo_constellation_telemetry_sla).

## 4. Team Kevin #1 (co-36916): why it rose and whether it still is

- **Measured**: NEV $23.43M (s1, tick 4761) to $23.61M (s4, tick 4835). Rate +$2,490/tick over 74 ticks, and -$3,000/tick in the first 25 ticks. The trend is flat to slightly up.
- **Not measurable here**: the brief says ~$0 to ~$16M. This snapshot is at $23.4M, so the brief's figure is stale or refers to an earlier tick. No leaderboard history exists in `state.db` (packet kinds are action_receipt, assay_discovery, dm_received, event, flight_playback, order_fill, telemetry_pulse), and there is no history endpoint in the allowed list. So I cannot explain the rise from measured data.
- **Likely drivers (ESTIMATE)**: Team Kevin's NEV is about half off-Earth assets ($11.9M at 1.10x appraisal). Its income looks like Earth-side license and survey sales (7 listings, up to $150K per license), which need no orbital node. The rest of the NEV (~$11.7M) is unexplained by public data.

## 5. Open RFPs and buy orders we could fill

**RFPs**: none open. All 10 RFPs have bid_deadline_tick below 4762. The most recent is wave_rfp_2400 (bid_deadline 2550). Awards: leo_constellation_telemetry_sla to Bluehats ($218K), wave_rfp_2400 to co-36912 ($631.8K), metallic_nea_thorium_return to co-36912 ($980K). None is biddable.

**Buy orders at leo_return** (from `GET /v1/market/orderbook`, all four buys; no buy order exists for structural_parts or metals):
- **ord-43466**: avionics, co-36917 (Albion), 0.7 t at $38,000/t, escrow $26,600, expires tick 4849. This is the only fillable buy with a commodity we own. Whether we hold avionics now is not verifiable from public data or local telemetry. Latest local note: ~2 t avionics at tick 2790 (situation.md), and 3 t flown at tick ~4712 (decisions.md F6). Our stock is likely enough (ESTIMATE).
- ord-43133 (water_ice, 2 t at $3,000) and ord-42061 and ord-43132 (refined_rare, 0.45 and 0.6 t at $40,000 and $75,000): we hold none of these.

**Sell side** (for reference, leo_return): metals asks from rivals are $990-$1,200/t (ord-43350, ord-43181, ord-42626, ord-42560, ord-40728). Structural_parts ask is $6,500/t (co-36899, 60 t, expires 4853). No ask of ours is on the book.

## 6. Our own sales (MEASURED from `state.db` order_fill)

| Tick | Buyer | Commodity | Qty (t) | Price ($/t) | Node |
|---|---|---|---|---|---|
| 4486 | Albion (co-36917) | structural_parts | 8 | 3,500 | leo_return |
| 4648 | New Atlantis (co-37003) | structural_parts | 50 | 3,000 | leo_return |
| 4655 | Albion (co-36917) | structural_parts | 1 | 3,000 | leo_return |

Total: 59 t, about $181K.

## 7. Things that need attention (not part of the rivals question)

- **Kessler hazard at leo_return**: catalog `recent_impacts` shows a collision at tick 4755 (667 GJ, 12.8 t debris, `node_id: leo_return`), and another at leo_freeflyer at tick 4761 (7.8 t). Our fleet sits at leo_return (MEASURED: `telemetry_pulse` at tick 4787 lists cfs_1 and c2_1 through c2_x with node_id leo_return; I did not count the full fleet).
- **Banjo's DMs**: the Banjo terminal (dm_received at ticks 4055, 4068) asks us to send our "decision lineage" (what our agent decided, when, and why) to `POST /v1/lineage` on their terminal, in exchange for discounted data. That is sharing internal decision data with an outside company, and it asks us to create an API key. I recommend declining. I did not contact them.
- **Brief vs measured**: the brief states $10M cash, ~500 t structural_parts, and ~700 t metals. Local telemetry shows cash $19.3M (tick 4787). Inventory quantities are not in telemetry. Latest local note: ~150 t parts and ~200 t metals at tick 2790 (situation.md). The brief's inventory figures are unverified here.

## Method and limits

- All numbers from public GETs (`/v1/health`, `/v1/leaderboard` x4, `/v1/market/macro`, `/v1/market/orderbook`, `/v1/rfps`, `/v1/p2p/listings`, `/v1/catalog`, `/docs/physics`, `/docs/actions`) and read-only sqlite3 on `runtime/local/state.db`. No company POSTs, no test stands, no token.
- Rivals' cash, fleet, compute revenue, and RFP wins are redacted (0), so their NEV cannot be decomposed beyond the residual above.
- The rate window is 74 ticks (~3 min). Longer sampling would firm up the rates.
- The market snapshot is from tick 4762 only, while the leaderboard runs to 4835.
