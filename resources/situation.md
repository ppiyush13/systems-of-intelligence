# Situation (Fable) — written tick ~2790

## What changed vs BRIEF
- Money-maker is **orbital compute**, not beamers. A 2-cluster LEO sat (13.2 t, fits the Starter Lifter) earns ~$1.2-1.7K/tick; unit cost $486K.
- LEO (`leo_return`) is survivable **with repair**: debris 2-5 t, risk 35-53% (was 100%). Erosion comes in bursts (0.3-0.8%/tick for ~60 ticks at t2590).
  Repair = `repair_assembly`, needs a co-located fabricator (cfs_1), >=15 kWh on the target battery, structural_parts, and avionics for deep damage.
- MEO/GEO route is closed for now: ion/NTP are vacuum-only (orbital shipyard), leo_return->meo_ring needs ~52 deg plane change (~4.5-5 km/s).
- Flight telem lost `body_mu_m3_s2`; ascent_v2 derives mu from local_g. 13.5 t to LEO qualified and flown 13 times.
- The server rolled back ~45 ticks at t2702 -> the daemon now reconciles state every 40 ticks.

## Fleet
cfs_1 (compute + fabricator, repair tender), c2_1..c2_12 except c2_9 (2-cluster compute), beamer_2. Depot at leo_return: ~150 t parts, ~200 t metals, ~2 t avionics.

## Ground segment
- `ground/ingestor` -> `runtime/local/state.db` (unchanged, running).
- `ground/control/fleet.mjs` (tmux window `fleet`): repair, reinvest (marginal-payback rule), repay credit, reconcile after rollbacks. KPIs in `runtime/ops/fleet-status.json`, log `runtime/ops/fleet.log`.
- `ground/ops/campaign.mjs`: build -> fuel -> launch -> deploy -> bind -> scrap stage. `ground/ops/sr.mjs`: one-off CLI.
- Onboard: `ascent_v2.py`, `compute_sat_v3.py`, `beamer_sat.py`.

## Market (t2754)
compute $240/PFLOP at 244 PFLOP world supply (cap ~100); we are ~1/3 of supply. Each extra unit cuts price ~2%. beamed energy $427/MWh, 19% saturated.
