# Observer — t7569, co-36918, 2,512 ticks left
Bottom line:
1. #2 by NEV: 56.02M vs Banjo #1 88.34M (gap 32.3M). No rival passes us or Banjo inside 2,512 ticks.
2. Revenue $42.5K -> $20.5K/tick (t6561 -> t7568, -52%). Price, not capacity: compute $129 -> $62/PFLOP, beam $392 -> $137/MWh. Craft flat at 67.
3. New builds don't pay: payback 2,431 ticks vs 2,512 left. Keep frozen.
4. Parts 169 t (t7570). Only leo_return asks are $5,400; our 25 t buy at <= $3,535 (00:19:08) won't fill. Cheapest parts ask is leo_freeflyer 445 t @ $2,000.
5. Avionics 0.0 t. Open question: does "no cash to other companies" cover buying asks?

Sources: MEASURED = /v1/health; two /v1/leaderboard samples 60 s apart (24 ticks); /v1/market/orderbook (~t7572); runtime/ops/fleet-status.json (t7568); resources/status.md (to t7552); fleet.log tail (00:18:35-00:19:08Z); deals.md (t7560). Else ESTIMATE. deals-alerts "passes in ~N ticks" lines are stale (pre-t6601); ignore.

## Act now (cash floor $3M, no credit, parts >= 50 t)
A1. Keep builds frozen. $0. Avoids ~$0.5M/unit: marginal $197/tick x 2,512 = $0.50M vs $480-580K unit cost. Evidence: fleet-status decision "hold", payback 2,431.5.
A2. Buy parts at leo_freeflyer: co-36897 ord 445.3 t @ $2,000 (exp t9672); co-39291 8.59 t @ $1,995. Saves $1,535/t vs the $3,535 orbit cap: 50 t = $77K, 445 t = $683K. Cost up to $890K. Haul freeflyer -> leo_return not verified (ESTIMATE). Blocked on A5.
A3. Don't sell parts: zero bids on the book (orderbook ~t7572). $0.
A4. Avionics 0.0 t since t6602 (status.md). Deep-damage repair needs avionics. Check current avionics asks before any buy; ord-74959 from the t7340 observer not re-verified.
A5. HUMAN: does "do not send cash to other companies" cover market trades? The daemon already buys from other companies (fleet.log 00:18:47, 00:19:08). Need yes/no before A2.

## Watch (rates MEASURED over 24 ticks; ETA ESTIMATE)
- #1 Banjo co-36927: 87.95M -> 88.34M = +$16.2K/tick. Ours +$18.9K/tick. Net +$2.7K/tick closing on a 32.3M gap = ~12,000 ticks. Not a threat.
- #3 infinity co-44345: 18.44M -> 19.19M = +$31.3K/tick (contracts 12 -> 13). Gap 36.8M. Excess over us +$12.4K/tick = ETA ~2,970 ticks, past game end. One sample; watch.
- #4 swarmy co-36911: 11.39M -> 12.54M (+$1.15M in 24 ticks; assets 2.60M -> 1.95M). Likely a one-off transfer. Gap 43.5M.
- #5 Fiberglass co-37699: +$2.8K/tick. Gap 43M.
- Name clash: "Orbital Foundry" exists elsewhere. We are co-36918.

## Fleet
- Health min 0.93, max temp 333.1 K (< 340 K latch). MEASURED (fleet-status t7568).
- Repair churn: 12 of last 30 fleet.log lines are REPAIR at health 0.92 in 33 s. Parts draw ESTIMATE.
- Reconcile 00:18:37: parts 169 t. Buys of 14 t and 8.29 t at <= $5,454 match $5,400 leo_return asks (~$120K) if still open. The 25 t and 8.29 t at <= $3,535 (00:18:47, 00:19:08) cannot fill against the $5,400 book.
- Avionics 0.0 t. No REPAIR-FAIL flag since t5329.
- Cash $44.7M, debt 0.95 (fleet-status). Craft 67 since t6600. Revenue decline is price.

## Self-improvement
Problem: parts fell to 42 t at t7102, below the 50 t floor (status.md). Supply flights only start below 60 t (fleet.mjs:130). Orbit buys need leo_return asks <= cap (fleet.mjs:116, :122). None were there during the dip.
Change: in ground/control/fleet.mjs, raise the supply trigger at :130 from parts < 60 to parts < 100. Add leo_freeflyer asks <= $2,500 to the orbit-buy scan at :116 once the haul route is confirmed.
Test: min parts >= 50 t over 300 ticks. Carry cost ~40 t x $2,000 = $80K (ESTIMATE). Not edited (read-only).
