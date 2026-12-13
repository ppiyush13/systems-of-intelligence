# Strategy — tick 7490 (2,590 ticks left; freeze t7650 in 160)

**Bottom line**
1. Rank #1 is out of reach: NEV 54.18M (#2) vs Banjo 86.54M, gap 32.4M. Gap closes ~2.5K/tick (MEASURED: t7348→t7490, us +22.4K/tick, Banjo +19.8K/tick). Optimise NEV only.
2. Unused lever: the compute dish cap is 250 PFLOP/tick (300 Mbps / 1200 kbps, PHYSICS_SPEC §5), not 125. Raw output sits just above it; cap binds about 2/3 of ticks (ESTIMATE, ops Q2).
3. Capital is not the constraint: cash ~$42.5M (t7452) vs $3M floor. Price and physics are. Compute $67.7/PFLOP at 1,482 PFLOP-tick supply; beamed $144/MWh at 534 MWh (MEASURED, /v1/market/macro t7490).
4. Stop: unit builds (beamer/compute payback is past the match end at current price), spot parts above $3.0K/t, and the zero-g/rare path (premise checked: supply is 0, not non-zero).
5. Premise corrections (MEASURED t7490): rare_metals and zero_g_manufacturing tick_world_supply both 0.0 t; dish cap is 250 not 125; relay boost is inferred, not proven.

**Ranked options (NEV gain by t10,080, ESTIMATE)**

| # | Option | Cost | Gain | Payback | Main failure |
|---|---|---|---|---|---|
| 1 | v5 duty fix: thermal ramp 326→335 K (physics derate starts at 335 K), drop self-imposed health<0.96 duty cap (ops Q2 A+B). Stage: 3 sats, 30 ticks | $0 | +$0.5–1.0M | immediate | Thermal runaway (collapse t5078 at ~398 K). Keep 340 K latch; check max bus temp and erosion 0.34%/tick |
| 2 | Second Earth pad + dish (build_earth_pad: $650K pad + $250K dish, 12 ticks; ACTIONS_REF) | $0.9M | +$1.0–2.5M, only with #1 (headroom ~26 PFLOP → ~$1.5K/tick net of price hit) | ~600 ticks | Cap may not add across dishes (unverified). Price slide ($80→$68 in 267 ticks) can halve it |
| 3 | Second comms_relay to raise 1.35× boost uptime (ops: boost on 15–35% of ticks, inferred) | $65K kit + ~$300K launch | $0 to +$1.5M (low confidence) | uncertain | Boost not gated by relay count (task reports the first relay did not help) → −$0.4M. Test first: tag revenue ticks against relay pass windows |
| 4 | Parts: buy only at leo_return asks ≤$3.0K/t (orderbook t7490: 25 t @ $3,015; 47.29 t ask); no fab until silicon is for sale | ~$0.1M | +$0.2–0.6M | immediate | Fab route needs silicon; none on book at t7490 |

Option 1 is first because it is free and rides on the cap that binds most ticks. Option 2 is worth building only if #1 holds and the boost data shows the cap is not the ceiling.

**Stop doing**
- Unit builds. Beamer NEV payback passes tick ~8,200–8,800 at flat rivals and never if beamed growth (+0.63 MWh/tick) continues (ops Q4). Compute adds ~0 while the cap binds. Keep frozen.
- Buying parts above $3.0K/t. NEV values parts at ~$2.2K/t (ops Q5), so each t bought above that costs ~$0.8K NEV.
- Zero-g/ZBLAN. Zero supply, no rare_earths mined (catalog: refine_rare_earths needs 1.6 t rare_earths → 0.48 t refined_rare). Chain needs ≥4 launches before t7650. No record that the F5 factory ever flew.
- Selling metals/parts/refined to the book. No buy orders (t7490). Non-export metals sell to Earth at 0.5× (R2.md). Our 315 t metals ≈ $0.3M.
- RFP chasing. None open at t7490; wave_rfp_7200 bid deadline 7350 passed.

**Measured state (t7490, MEASURED)**
- /v1/health tick 7490, not paused. Leaderboard NEV: Banjo co-36927 86.54M, us co-36918 54.18M, infinity co-44345 16.37M (13.03M at t7348, observer), Fiberglass co-37699 12.00M.
- Macro: compute $67.7, supply 1,482, cap 118 (12.6×). Beamed $144.2, supply 534, cap 149 (3.6×). rare_metals $105K and zero_g $175K base, supply 0.
- /v1/rfps: no bid deadline after t7490 is open.
- Revenue ~$22K/tick (ESTIMATE: 250 PFLOP × $68 + 24 beamers × ~1.39 MWh × $144).

**Verify before acting (read-only)**
1. Whether pass caps add per dish: read the high_gain_pass rule (PHYSICS_SPEC §5) and the compute_cluster formula before buying a pad.
2. Whether boost ticks track relay pass windows, using telemetry_pulse in state.db.
3. Whether cfs_1's fabricator runs and where silicon can be bought.
