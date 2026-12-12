# Observer — t5531 (leaderboard 22:52:59Z + 22:53:59Z), co-36918
Bottom line:
1. NEV $20.65M, #2. Banjo #1 at $46.32M: gap $25.7M and widening ~+36K/tick. No rival within $15M is closing.
2. Revenue $22.1K/tick (t5531), off the $25.1K peak (t5429). Compute $210/PFLOP and falling (world 332 PFLOP vs our 125 cap).
3. Live risk: avionics 0.0 t vs 0.18 t per deep repair. The next deep-damage craft cannot be repaired.
4. Repair loop: same craft re-repaired every 1-5 min at health 0.92 (fleet.log). Health not rising. Parts cost unverified.
5. Cash $16.18M, parts 94 t (floor 50). Standing rules hold; no purchases from other companies.
Sources: MEASURED = /v1/leaderboard x2 (24 ticks apart), /v1/health (t5533), runtime/ops/fleet-status.json (t5531), resources/status.md (t5529), fleet.log, deals.md (t5527). Other figures ESTIMATE.

## Act now (cash floor $3M, no credit, parts >= 50 t, no cash to other companies)
A1. Launch 0.5 t avionics to leo_return on ascent_v2. Cost ~$25K (ESTIMATE: 0.5 x $50,943/t, deals.md #4). Covers ~2.8 deep repairs (0.18 t each). Protects a $390-486K sat. Risk: launch failure (3 overshoot RUDs, t5040-5095). Evidence: status.md t5529 "avionics 0.0 t".
A2. Launch beamer batch of 3 (daemon rule). Cost $1.17M (3 x ~$390K). Cash $16.18M -> $15.0M. Gates pass: beam $283 >= $180, parts 94 >= 60, min health 0.92 >= 0.90 (status.md t5529). Value ~$480/tick each x 4,549 ticks - $390K = ~+$1.8M net per unit (ESTIMATE, undiscounted). Beam price falls ~0.4%/unit.
A3. Hold compute at 28 sats (125 PFLOP dish cap). Value $0 added; avoids a ~$486K unit. Evidence: fleet-status decision "hold", marginal $401/tick, payback 972 ticks; price $228 -> $210 (t5429 -> t5531).
A4. Queue a parts supply flight when parts < 70 t. Parts 136 -> 94 t over t5479-5529 (MEASURED, -0.84 t/tick). Repairs take 1.04 t each on deep damage. Keeps the A2 gate open.
Not doing: co-37699 asks (structural 5 t @ $6.5K, avionics 0.9 t @ $42K, silicon 17.8 t @ $4.5K) are purchases from other companies (rule). MEO beamer deal ($2.7M, deals.md #1): no MEO repair; beamer_meo2 absent from t5110 alive list.

## Watch (ticks-to-pass; ESTIMATE from one 24-tick pair)
- Banjo #1: 45.28 -> 46.32M (+43.2K/tick). Gap $25.7M, widening. Pass: n/a.
- Ad Astra #4: 4.338 -> 4.340M (flat). Gap to us $16.3M. Pass: n/a.
- AmazeAmazeAmaze #5: 4.171 -> 4.250M (+3.3K/tick). Gap to us $16.4M. Pass: n/a.
- plantastic #3 4.73M and Southworks #6 4.18M: flat.
- Alert "Southworks passes in ~389 ticks" (deals-alerts t5104): not reproduced; Southworks closing rate 0/tick now.
- Starbound and Team Kevin (named in old observer.md) are not in the 85 entries above $1M in either sample. Untracked.

## Fleet
- Health: min 0.92 (t5529), 0.95 (fleet-status t5531). maxTemp 332.2 K vs cool-down latch 340 K (8 K margin).
- Repairs: last 4 status windows (t5379-5529) 1,114/1,114 OK (MEASURED). The cumulative 27% REPAIR-FAIL flag (t5329) is stale. The avionics gap is the live risk.
- Repair loop (fleet.log): beamer_7 re-repaired >= 12 times in 21:19-21:40Z; c2_25, c2_27-32, beamer_22-25, fabt_1, cfs_1 likewise. Health stays 0.92. POST 200 each. Parts and avionics per repair: UNKNOWN, verify.
- Parts: 232 (t5379), 99 (t5429), 136 (t5479), 94 t (t5529). Floor 50 t. Min since t5088: 1 t.
- Avionics 0.0 t (status) / 0.02 t (repair flag). Need 0.18 t per deep repair.
- Cash: $16.18M (t5531), down from $20.6M (t5181). Headroom over $3M floor: $13.2M. NEV: $20.65M vs peak $27.07M (t4846).
- Launch freeze from t7650 (fleet-status). ~2,100 ticks of launches left.

## Self-improvement
Most recent problem in logs: the repair loop above. Change ground/control/fleet.mjs: keep per-craft last-repair tick. Skip a repeat unless health rose >= 0.02 since the last repair. Log REPAIR-NOOP when a repair leaves health unchanged. This stops the repeats and shows whether repairs do anything. Check: count REPAIR lines per craft in fleet.log after the patch; expect <= 1 per 20 ticks.
