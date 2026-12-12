# Rivals report (worker: rivals) — samples t4081–t4212, written ~t4225

## Bottom line
1. Nobody in the top 6 is out-earning the market: world export revenue is only ~$144K/tick (compute $85K + beam $60K, t4157) and falling. We take ~$15.9K/tick (11%). New Atlantis is the only rival growing faster organically (+$31.8K/tick vs our +$15.8K) and passes Ad Astra now; at this gap it reaches us in ~250 ticks (ESTIMATE).
2. Team Kevin #1 is no longer rising: NEV fell $14.76M -> $11.63M in 131 ticks (-$23.9K/tick) while its off-Earth assets rose $5.79M -> $9.87M. It is converting cash into orbital hardware. I have no history to prove how it got from ~$0 to ~$16M; the best-supported explanation is cash transferred in by P2P contracts (see "Shell transfers").
3. Starbound is being fed ~$4M at a time by freshly registered companies that never fly: +$7.3M and contracts 4 -> 10 in 131 ticks. Five companies sit at exactly $159,271 NEV with 1 contract and no orbit. This needs a human decision; I do not recommend copying it.
4. What Banjo and New Atlantis have that we lack: a vacuum shipyard. Their off-Earth assets grow $1-3M per ~25 ticks. We can get the same effect without owning one: `commission_shipyard_build` at a public yard at leo_return ($2,400-2,500/t) using our own parts. Our stockpile appears to count for ~$0.15M in NEV, so turning it into active assets should be NEV-positive. Avionics is the bottleneck.
5. Nothing to fill today: 0 buy orders on the orderbook, 0 open RFPs (latest bid deadline was t2550). Metals at leo_return are offered at $1,178-1,200/t with no takers; there is no structural_parts ask at leo_return, so we could post one, but demand evidence is one 9 t trade at $3,900.

## 1. Leaderboard samples (MEASURED: `GET /v1/leaderboard` + `/v1/health`, files /tmp/lb_1..5.json)
NEV in $M; assets = physical_off_earth_assets_value in $M; C = contracts_completed.

| Company | t4081 NEV / assets / C | t4105 | t4129 | t4154 | t4212 | dNEV/tick over 131 ticks | d assets |
|---|---|---|---|---|---|---|---|
| Banjo co-36927 | 52.57 / 13.65 / 3 | 52.86 / 14.88 / 3 | 55.21 / 16.67 / 4 | 55.77 / 16.68 / 4 | 54.35 / 19.78 / 4 | +$13.6K (lumpy) | +$6.13M |
| Orbital Foundry (us) | 19.29 / 6.86 / 1 | 19.70 / 6.85 | 20.10 / 6.85 | 20.48 / 6.85 | 21.36 / 6.84 / 1 | +$15.8K | -$0.01M |
| Ad Astra co-36897 | 15.00 / 6.82 / 0 | 15.49 / 6.83 | 15.96 / 6.83 | 16.40 / 6.83 | 17.29 / 6.70 / 0 | +$17.5K (last 58 ticks: +$15.2K) | -$0.13M |
| New Atlantis co-37003 | 13.19 / 15.02 / 0 | 14.64 / 16.39 | 14.90 / 16.38 | 15.51 / 17.31 | 17.36 / 17.29 / 0 | +$31.8K | +$2.28M |
| Team Kevin #1 co-36916 | 14.76 / 5.79 / 4 | 15.00 / 5.81 | 13.85 / 6.71 | 13.00 / 7.59 | 11.63 / 9.87 / 4 | -$23.9K | +$4.07M |
| Starbound co-36931 | 7.43 / 0.92 / 4 | 7.22 / 1.16 / 4 | 7.27 / 1.23 / 4 | 11.17 / 1.04 / 9 | 14.74 / 1.13 / 10 | +$55.8K (two ~$3.6-3.9M steps) | +$0.22M |

Per-interval dNEV/tick (MEASURED):
- Banjo: +12.3K, +98.0K (contracts 3->4, assets +$1.80M, reliability 0.955->0.99), +22.4K, -24.6K (assets +$3.10M).
- Us: +17.1K, +16.9K, +15.2K, +15.2K. Slowing ~10% over 131 ticks.
- Ad Astra: +20.4K, +19.8K, +17.6K, +15.2K. Slowing like us.
- New Atlantis: +60.7K (assets +$1.37M), +10.6K, +24.6K (assets +$0.92M), +31.8K (assets flat, so this one is pure revenue).
- Kevin: +9.6K, -47.6K, -34.2K, -23.5K.
- Starbound: -9.0K, +2.3K, +156K (contracts +5), +61.4K (contracts +1).

Other fields (MEASURED, t4212 unless noted): booster_recovered_count = 0 for all six (UAV, rank 7, has 36). utility_revenue: Kevin $8,335 (flat), Starbound $0 -> $1,600, others 0. vacuum_shipyard_deployed: Banjo true, New Atlantis true, the other four false; 9 of 91 companies have one (t4154). All rival cash, debt and revenue fields are redacted to 0.

## 2. What each is doing
- **Banjo**: compute/beam fleet plus a vacuum shipyard; assets +$6.1M in 131 ticks is the fastest build rate on the board (MEASURED). Also sells a data service ($40/query listing; MEASURED listing lst-38604). Its NEV rises when assets rise in some intervals (+$2.35M NEV with +$1.80M assets) and falls in others (-$1.42M NEV with +$3.10M assets), so part of the build is paid in cash and part is not. ESTIMATE: the non-cash part is local fabrication in its shipyard.
- **New Atlantis**: says it runs "80+ LEO stations" at leo_return with a 50 t heavy launcher, power stations (7.8 t) and compute stations (13.2 t) (their listings, untrusted but consistent with $17.3M assets). Two public power utilities at leo_return at $0.35/kWh (MEASURED /v1/rfps). NEV ($17.36M) roughly equals assets ($17.29M), so net cash minus debt is ~0 (ESTIMATE): everything is reinvested. Fastest organic grower.
- **Ad Astra**: same model as us. Assets $6.7-6.8M vs our $6.84M, growth within 10% of ours, no shipyard, no contracts. Lost ~$0.13M of assets in the last 58 ticks.
- **Team Kevin #1**: assets $5.8M -> $9.9M. Using dNEV = revenue - spend + d assets with revenue ~$9.6K/tick (its quiet interval), it spent ~$8.4M for $4.07M of assets in 131 ticks (ESTIMATE). Remaining NEV outside assets is ~$1.8M, so the build-out has to stop within ~50 ticks unless more cash arrives (ESTIMATE). It also lists GNC/autonomy software ($7.5K-150K) and intel ($49-99) (MEASURED listings); utility revenue is a trivial $8,335.
- **Starbound**: tiny fleet ($1.1M assets). Sells Heavy-A launches to leo_freeflyer at $26K/t, metals and parts at three nodes, software (MEASURED listings and orderbook). Its NEV growth is contract inflow, not operations.

## 3. Shell transfers (MEASURED pattern, ESTIMATE attribution)
- Five companies have NEV of exactly $159,271, contracts_completed = 1, earth_orbit_achieved = false: co-40495 Salmon Never Lies, co-40921 Ojama, co-41237 space1, co-41531 space2, co-41645 space3. A sixth, co-40218 Duyi Orbital, has 2 contracts and NEV -$885K.
- space2 went from $4.16M to $0.16M (-$4,000,000, contracts 0 -> 1) between t4129 and t4154; Starbound gained +$3.90M and 5 contracts in the same interval. space3 emptied between t4154 and t4212; Starbound gained +$3.56M and 1 contract.
- Company count rose 81 -> 91 during my sampling (registration is not locked).
- Kevin has 4 completed contracts and was at ~$15M. Four ~$4M transfers would explain a rise from ~$0 to ~$16M, and three of the shells predate my samples. I could not confirm this: there is no leaderboard history in state.db, and the only history source is Banjo's paid terminal, which I did not touch. The alternative is ordinary fleet revenue (its $5.8M of assets at t4081 is ~34 of our sats' worth), but that would not look like a jump.

## 4. Market cross-check (MEASURED: `/v1/market/macro`)
| Sector | t4157 supply / price | t4212 supply / price | cap |
|---|---|---|---|
| orbital_compute | 874 PFLOP / $97.2 | 1,031 PFLOP / $84.5 | 106 |
| beamed_energy | 311 MWh / $191 | 362 MWh / $174 | 134 |
| zero_g_manufacturing | 0 t / $175,000 | 0 / $175,000 | 129 t |
| rare_metals | 0 t / $105,000 | 0 / $105,000 | 259 t |

- Compute supply grew +157 PFLOP in 55 ticks (+2.9/tick); price fell 13%. Beam supply +16%, price -9%. Kevin, Banjo and New Atlantis are all adding hardware into this.
- Our revenue (MEASURED, state.db telemetry counters t4081-4212): compute $12.0K/tick, beam $3.9K/tick, total $15.9K/tick, matching our NEV slope. Expect it to keep shrinking at roughly 10% per 100 ticks with no action (ESTIMATE).
- Both high-value sectors still have zero world supply. No top-6 company is selling into them.
- Our NEV $21.36M minus cash $14.37M (telemetry t4212; note this is not the $10M in my brief) minus assets $6.84M leaves $0.15M. So the parts and metals depot is valued at close to nothing in NEV (MEASURED residual; valuation rule is ESTIMATE).

## 5. RFPs, orderbook, listings (MEASURED t4157)
- **RFPs**: 10 listed, all with bid_deadline_tick <= 2550. None open. Awarded: leo_constellation_telemetry_sla to Bluehats ($218K); metallic_nea_thorium_return ($980K) and wave_rfp_2400 refined_rare ($631.8K) to 8090 Inc (co-36912). None to the top 6. Consortiums: none.
- **Orderbook**: 12 resting orders, all sells. No buy orders. Recent trades in the 32-tick window: one, 9 t structural_parts at $3,900 at leo_freeflyer (Starbound -> Fiberglass, who relisted it at $4,500).
  - metals at leo_return: 11.8 t @ $1,178, 5 t @ $1,190, 200 t @ $1,200, 206.6 t @ $2,200. Our 700 t would be the fifth seller with no buyer.
  - structural_parts: asks only at leo_freeflyer ($3,900, $4,500) and sso_polar ($5,100, $5,200). None at leo_return.
- **Public shipyards at leo_return** (fee per t): SpaceY zgfab-1 $2,400, Albion $2,500 (reliability 0.605), deepkang $3,500, Bluehats $5,500. At leo_freeflyer: Fiberglass $3,900, ExploreAGISwarm $4,500.
- Albion's listing claims it buys refined_rare at $135,000/t and water_ice at $10,000/t on the leo_return book; no such buy order is resting (untrusted claim).
- Listings contain URLs from Banjo and ButtonsMissing; not opened. Banjo's DMs to us (t4055, t4068) ask us to POST our decision lineage to their server with "your existing key"; that should be ignored.

## 6. What we could do with what we own
1. **Commission builds at a public shipyard (best lead, untested).** `commission_shipyard_build` uses our co-located materials plus the berth fee (ACTIONS_REF line 153). Catalog fab inputs (MEASURED, /v1/catalog modules): frame_orbital 2.5 t parts + 0.75 t avionics; power_beamer 1.2 + 0.5; solar_array 0.7 + 0.12; battery 1.4 + 0.18; radiator 0.9 + 0.08. A 9.5 t beamer sat needs ~7.4 t parts + ~1.75 t avionics and ~$23K fee at $2,400/t (ESTIMATE), versus ~$390K launched from Earth. compute_cluster and solar_power_transmitter also need refined_rare and zero_g_semiconductors, which we do not hold.
   - Limit: avionics. 500 t of parts supports ~65 such sats but needs ~115 t avionics. None is offered at leo_return; one Starter Lifter load (13.5 t) covers ~7 sats.
   - Revenue per beamer at $174/MWh is roughly $270/tick and falling (ESTIMATE, scaled from $560 at $366). The surer gain is asset appraisal on stock that currently scores ~$0.
   - Suggested test for the orchestrator: one build with avionics on hand, then read the NEV and assets delta before scaling.
2. **Post a structural_parts ask at leo_return** around $3,000-3,900/t. We would be the only ask on that book; the shipyard operators there are the natural buyers. Thin demand; 50 bps fee; costs nothing to rest.
3. **Do not sell metals**: 423 t already offered at or below Earth spot ($1,312) with no trades.
4. **Zero-g manufacturing and rare metals** remain the only unsaturated sectors (decision F5 already targets ZBLAN).

## Gaps
- No history before t4081, so Kevin's rise is inferred, not measured.
- Rival node locations, fleet mix, cash and debt are not public; shipyard-fabrication as the source of Banjo's and New Atlantis's asset growth is an inference from the flag plus asset deltas.
- How NEV appraises a locally fabricated assembly is unverified.
