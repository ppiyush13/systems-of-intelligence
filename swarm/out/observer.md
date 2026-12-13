# Observer, tick 8610 (~1,470 ticks left), co-36918
## Bottom line
1. We are #3 of 128 by NEV: 73.77M (t8610). #2 swarmy 89.50M, #1 Banjo 103.06M. MEASURED: /v1/leaderboard 01:00:27 (t8585) and 01:01:27 (t8610), exactly 60 s apart.
2. swarmy gains +75.7K/tick vs our +12.7K/tick; gap 15.73M and widening ~63K/tick. Not closable. Do not chase.
3. ALERT: daemon posted in-orbit BUYs at 00:57:07 and 00:57:28 (25 t <= $3,535; 10 t <= $5,444). Live sells match: co-36922 211 t @ $3,450 (ord-121732), co-37003 156.99 t @ $3,500 (ord-112581). That pays other companies, breaking the standing rule. Parts 148 -> 213 t in 49 s (ESTIMATE: fills).
4. Repair churn: REPAIR_BELOW 0.93 repairs sats at 0.91-0.92 (98 REPAIR lines in last 200 fleet.log lines). Parts burn -0.65 t/tick (192 -> 175 t, 00:58:37 -> 00:59:42).
5. Revenue flat $17.0-17.2K/tick (t8452-8581). Avionics 0.01 t. Keep HOLD on compute and beamers (payback 2,708 ticks vs 1,470 left).

## Act now
1. Disable the in-orbit BUY branch in the daemon now. Cost $0. Saves ~$86-88K per 25 t batch paid to co-36922/co-37003 (ESTIMATE, order prices x qty). Evidence: fleet.log 00:57:07, 00:57:28; orderbook ord-121732, ord-112581. Risk: parts fall; stock 175 t reaches 50 t floor in ~190 ticks at -0.65 t/tick (ESTIMATE). Check fills in state.db (read-only) first.
2. Set fleet.mjs:11 REPAIR_BELOW 0.93 -> 0.85. Cost $0. Saves ~20 t parts per 50 s, ~$0.45M per 20 t at launch-equivalent $22.5K/t (deals.md; ESTIMATE). Risk: min health 0.92 falls; keep the 0.90 pause gate.
3. Launch 2 t avionics to leo_return on our own lifter. Cost ~$102K (2 x $50,943/t launch-equivalent, deals.md). Evidence: RECONCILE 00:59:42 "spares av 0.01". Unblocks deep repair (ESTIMATE). Do NOT buy co-41923's 3.75 t @ $20K ($75K to another company).
4. HOLD compute and beamers. Cost $0. Avoids ~$480K per unit with payback 2,708 ticks vs 1,470 left (fleet-status t8581; decisions F10 unit cost).

## Watch
- swarmy co-36911, #2: 89.50M, +75.7K/tick, contracts 0. NEV growth without contracts matches transfers (decisions F6). Gap 15.73M, widening. Do not copy.
- infinity co-44345, #4: 41.51M (t8603), 20 contracts. Gap 32.3M, closing ~6K/tick (ESTIMATE, rate from deals.md t8577). Ticks to pass ~5,000: not in match.
- Banjo co-36927, #1: 103.06M, +11K/tick. No threat.

## Fleet
- Health: min 0.92 (t8555), 0.93 (t8581). 67 sats. Paused: false (t8610). OK.
- Repairs: 98 in last 200 fleet.log lines, all at 0.91-0.92. ABNORMAL churn.
- Parts: 213 (00:57:47) -> 192 (00:58:37) -> 175 t (00:59:42, RECONCILE). Floor 50 t. ABNORMAL burn.
- Avionics 0.01 t. Deep-repair blocker (same as t8107).
- Revenue 17,168/tick (t8581) vs 16,974 (t8452) and 17,196 (t8502): flat. Compute $52.3/PFLOP vs $140 gate.
- Cash 62.58M, debt 0.01M (fleet-status t8581).
- Our NEV: 73.45M (t8585), 73.36M (t8603), 73.77M (t8610). Noise ~0.4M (ESTIMATE, parts burn).

## Self-improvement
- Change: remove the in-orbit BUY branch in fleet.mjs, or allow only buys whose seller is our own company (depot). This prevents the 00:57 BUYs that match the co-36922 and co-37003 sells, the largest live risk and a standing-rule breach.
- Secondary (Act 2, not the one change): REPAIR_BELOW 0.85.

Method: /v1/health and /v1/leaderboard at t8585, t8603, t8610. Logs read: deals.md, deals-alerts.log, fleet-status.json, status.md, fleet.log, orderbook (public GET). No game writes; no token used.
