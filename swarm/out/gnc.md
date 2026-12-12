# GNC worker report — lunar descent + Stage 1 recovery (written ~tick 4380)

## Bottom line
1. Both programs are written, pass `tools/lint-vm.js` and an AST grammar check, and land on the local RK4 twin. Neither has flown on the paid stand or live. Everything below is twin evidence, not server evidence.
2. `booster_landing.py`, standalone stand start state: touchdown 1.5 m/s (limit 3.5), ~330 km downrange (corridor 20-680), peak Q 42-55 kPa (limit 72), peak 9.0-9.4 g (limit 14.5), for any start fuel from 5 t to 82 t. Below ~5 t it runs dry. **The stand's start fuel is unknown** — that is the main thing a paid run settles.
3. `lunar_descent.py`, 100 km circular lunar orbit: touchdown 0.9-2.0 m/s (limit 7.5), 1,320-1,530 s flight, 1,790-2,070 m/s delta-v for wet lunar TWR 1.15-6.6. **No lander blueprint exists and the stand's powered_descent start state is unknown.**
4. One drag-model reading breaks the booster program: if the recovery drag area follows *remaining* fuel (7 m²) rather than Stage 1 *capacity* (24.95 m²), it only lands with 30-41 t at start. I judge capacity the likelier reading; not verified.
5. Recovery on a real launch is not available today: `ascent_v2` burns Stage 1 to 0.0 t. On the twin it needs ~25-30 t held back, and `ascent_v2` then fails to make a valid orbit, so it needs new upper-stage guidance first.

## Files
| File | Purpose |
|---|---|
| `ground/flight/onboard/booster_landing.py` | 8,682 bytes (limit 24,576) |
| `ground/flight/onboard/lunar_descent.py` | 5,374 bytes |
| `swarm/out/twin/sim.py`, `fly.py` | RK4 twin (PHYSICS_SPEC 4.1-4.3) and runners |
| `swarm/out/twin/check_ascent.py` | twin validation against a paid stand trace |
| `swarm/out/twin/test_*.py`, `matrix_*.py`, `extras.py`, `combined.py` | test matrices |
| `swarm/out/twin/results.txt` | full output of the final runs |

Re-run everything: `cd swarm/out/twin && python3 test_booster.py && python3 matrix_booster.py && python3 test_lunar.py && python3 matrix_lunar.py && python3 extras.py && python3 combined.py`

## Twin validity
MEASURED (`check_ascent.py`): flying `ascent_v2.py` on the twin against `runtime/ops/stand-flight-1797107853996.json` (13.5 t, az 63.4°, wind 6.52):

| t (s) | alt twin / stand (m) | v_r twin / stand | v_t twin / stand | mass (t) | Q (Pa) |
|---|---|---|---|---|---|
| 45 | 2,675 / 2,659 | 142.1 / 141.2 | 298.9 / 298.6 | 477.86 / 477.86 | 9,030 / 8,939 |
| 90 | 15,484 / 15,399 | 460.1 / 457.8 | 463.1 / 461.6 | 374.77 / 374.77 | 18,738 / 18,744 |
| 135 | 45,036 / 44,854 | 810.2 / 808.4 | 1,213.5 / 1,208.1 | 271.69 / 271.69 | 2,354 / 2,391 |
| 180 | 89,428 / 89,119 | 1,219.1 / 1,211.0 | 2,614.0 / 2,598.2 | 139.19 / 139.19 | 30 / 31 |

- Stage 1 flight agrees within 0.7% in state, exactly in mass flow; peak Q 24.7 vs 24.6 kPa, peak g 4.77 vs 4.75. This validates thrust, backpressure, atmosphere, ascent drag and the integrator.
- **Not validated by any server data:** the booster-recovery drag model, touchdown detection, and every airless-body behaviour. No `booster_landing` or `powered_descent` run exists in `runtime/`.
- After MECO the twin diverges from the stand trace because I do not know the `target_alt_m` the stand passed; irrelevant to these two programs.

Stage 1 parameters used (MEASURED, `runtime/ops/telemetry-last.json` blueprint `bp_starter_lifter_mk1`): dry 31.627 t, 9 × 890 kN vac, eps 16, methalox, 410 t capacity. Derived Isp_vac 356.6 s, sea-level thrust factor 0.84.

## (b) booster_landing.py
**Method.** Thrust always opposes surface-relative velocity.
1. Range guard (above 45 km): if the ballistic arc would land beyond 620 km, burn horizontally retrograde. Never fires from the standalone start state.
2. Entry burn: predicts the peak Q of the unpowered fall (Allen-Eggers with a gravity correction) and burns until the prediction is under 36 kPa. Drag area is measured in flight from deceleration, not from `g_load`. Engine count is capped for ≤ 9 g. A Q > 78%-of-limit backstop fires regardless.
3. Landing burn: up to 3 engines down to 30 m/s, then one engine on a speed-vs-height curve to 1.5 m/s, held over the last 4 m.

**Twin results, standalone start (62 km, 95 km downrange, v_r +380, v_t = v_rot + 1550), all MEASURED on twin.**

| Start fuel (t) | Result | v_td (m/s) | Fuel left (t) | Peak Q (kPa) | Peak g | Downrange (km) |
|---|---|---|---|---|---|---|
| 2 | FAIL, dry | 23.7 | 0 | 52.2 | 5.4 | 333 |
| 3 | pass | 1.51 | 0.03 | 53.6 | 7.1 | 333 |
| 4 | pass (nominal only) | 1.49 | 0.03 | 48.5 | 6.7 | 332 |
| 5 | pass | 1.49 | 0.24 | 45.2 | 9.0 | 332 |
| 6 | pass | 1.51 | 0.66 | 44.0 | 9.0 | 332 |
| 10 | pass | 1.49 | 2.56 | 43.7 | 8.3 | 331 |
| 20 | pass | 1.52 | 6.91 | 48.7 | 8.9 | 330 |
| 41 | pass | 1.50 | 15.46 | 51.2 | 9.0 | 325 |
| 82 | pass | 1.50 | 27.47 | 54.8 | 9.0 | 317 |

- With no burn at all the booster hits at 142-239 m/s and peak Q is 48.8 kPa (empty) to 147 kPa (40 t fuel). So an entry burn is required above ~8 t of fuel.
- Robustness matrix (`matrix_booster.py`, 12 variations × 4 fuel loads): 46/48 pass. Variations: atm_disp ±1.5%, thrust_disp ±1%, v_rot 0 / 465, pad elevation 0 / 1500 m, `g_load` zero or absent, `isp_eff_s` and `max_q_limit_pa` absent, `max_thrust_kn` reported as the vacuum value. Worst v_td among passes: 1.93 m/s (vacuum-thrust telemetry case).
- The 2 failures are both at 4 t start fuel (atm_disp 0.985 and v_rot 0): ran dry, 3.9 m/s. **Treat 6 t as the minimum start fuel**, not 4.
- Seeded Monte Carlo (inline script calling `matrix_booster.flown`, seed 7, not saved as a file) over the spec's atm and thrust dispersion ranges, 40 runs each at 5 / 6 / 8 / 20 / 41 t: 0 failures in 200, max v_td 1.52 m/s, max peak Q 53.6 kPa. Minimum fuel left at 5 t was 0.11 t.
- VM budget proxy (ESTIMATE, AST nodes on executed lines): worst ~870 per step against 4,000; ~0.3 M per flight against 12 M.

**Drag-area ambiguity (MEASURED on twin, unverified on server).** PHYSICS_SPEC 4.2 gives `A_ref = clamp(6.5 + 0.045 * m_prop_s1_t, 7, 28)`. All results above read `m_prop_s1_t` as the 410 t capacity (24.95 m²). If it means remaining fuel, the area is 7 m², terminal Q is near the limit, and the program fails below ~30 t start fuel (peak Q 63-192 kPa, or dry), passes at 30 and 41 t, and fails at 82 t on Q (74.0 kPa). I did not tune further for that reading.

**Recovery on a real launch (ESTIMATE, `combined.py`).** The wrapper forces `stage_sep` at a chosen Stage 1 fuel level, then flies the booster from the twin's separation state:

| S1 fuel held back (t) | Sep state (alt km / v_r / v_h) | Booster | Upper stage under `ascent_v2` |
|---|---|---|---|
| 0 (today) | 88.8 / 1,221 / 2,318 | FAIL: no fuel, 877 km, peak Q 128 kPa | 162 × 219 km, 12.3 t left |
| 15 | 80.6 / 1,132 / 2,061 | FAIL: dry | 168 × 8,495 km, 0 t left |
| 20 | 78.3 / 1,106 / 1,989 | FAIL: 16.3 m/s, dry | 166 × 7,665 km, 0 t left |
| 25 | 76.1 / 1,082 / 1,917 | pass, 1.50 m/s, 529 km, 0.26 t left | 164 × 6,918 km, 0 t left |
| 30 | 73.5 / 1,054 / 1,831 | pass, 1.50 m/s, 563 km, 1.05 t left | 162 × 6,100 km, 0 t left |
| 40 | 69.3 / 1,012 / 1,697 | pass, 1.51 m/s, 498 km, 7.48 t left | 159 × 4,991 km, 0 t left |

- Booster side: needs about 25-30 t held back; the range guard pulls the landing in from ~840 km to ~530 km.
- Upper-stage side: with an early MECO, `ascent_v2` burns the upper stage dry into an apoapsis of 5,000-8,500 km, which fails the `apoapsis < 4 × target` rule. The energy is there with 13.5 t payload, but the guidance is not. I did not touch `ascent_v2`.
- The 0 t row reproduces the paid stand reasonably (stand: 171 × 428 km, 11.7 t left), with my guessed `target_alt_m` of 188 km.

## (a) lunar_descent.py
**Method.** mu is derived as `local_g_ms2 * r_m²`.
- ph 0, deorbit: retrograde burn until periapsis ≤ `PERI_TGT_M` (default −200 km, i.e. a steep sub-surface arc). Skipped if the start orbit already dips below 20 km or the start is not orbital.
- ph 1, coast, engine off.
- ph 2, braking at full throttle: the horizontal component kills surface-relative speed; the vertical component follows a linear-acceleration law to reach 600 m at −15 m/s when horizontal speed is gone.
- ph 3, terminal: nulls the horizontal residual and follows a speed-vs-height curve to 1.5 m/s, held over the last 3 m. Uses fewer engines when thrust is too high for one throttle range.
- Also commands `divert_cmd_ms = 12` below 800 m when `terrain_slope_deg > 24`, and `anchor_grapple` below 40 m on bodies with g0 < 0.05.

**Twin results (MEASURED on twin).** Reference lander assumed: 6 t dry + 8 t methalox, eps 60 (Isp 380 s), thrust varied.

| Wet lunar TWR | Engines | v_td (m/s) | Delta-v (m/s) | Flight (s) |
|---|---|---|---|---|
| 1.15 | 1 | 1.50 | 2,065 | 1,534 |
| 1.3 | 1 or 3 | 1.50 | 1,997 | 1,484 |
| 2.0 | 1 / 3 | 1.09 / 1.50 | 1,891 / 1,888 | 1,408 |
| 2.6 | 1 / 3 | 0.91 / 1.50 | 1,850 / 1,849 | 1,382 |
| 4.0 | 1 / 3 | 2.01 / 1.50 | 1,818 | 1,358 |
| 6.6 | 1 / 3 | 2.77 / 0.98 | 1,798 / 1,801 | 1,332-1,343 |
| 13.2 | 1 / 3 | **4.80** / 1.83 | 1,782 / 1,788 | 1,318 |

- Start-state and vehicle matrix (`matrix_lunar.py`): 16/16 land at ≤ 1.97 m/s. Covered: 100 km circular prograde and retrograde, 50 km and 15 km circular, 100×15 km at apoapsis and periapsis, 100×8 km at periapsis, suborbital at 20 km, hover at 5 km, falling at −80 m/s from 2 km, thrust ±1%, hydrolox, a 44 t and a 4.6 t lander.
- Horizontal speed at touchdown ≤ 0.07 m/s in every passing case.
- Sizing rule from these runs: budget **2,000 m/s** from 100 km orbit (2,100 below TWR 1.3). That is 41% of wet mass as propellant at Isp 380 s.
- Keep wet lunar TWR between 1.3 and ~6, or use ≥ 3 engines. A single engine at TWR 13 cannot throttle low enough and lands at 4.8 m/s (still under 7.5).
- VM budget proxy (ESTIMATE): worst ~580 per step; ~1.2 M per flight at the default setting.

**Flight-time knob (`extras.py`).** If the stand has a time cap I don't know about, change one constant:

| `PERI_TGT_M` | Flight (s) | Delta-v (m/s) | v_td (m/s) |
|---|---|---|---|
| +10,000 | 3,324 | 1,826 | 0.90 |
| 0 | 2,855 | 1,830 | 1.16 |
| −50,000 | 2,060 | 1,838 | 1.11 |
| **−200,000 (default)** | 1,382 | 1,850 | 0.91 |
| −600,000 | 902 | 1,872 | 1.87 |
| −1,500,000 | 610 | 1,929 | **15.5, crash** |

Do not go below −600 km.

## Assumptions I could not verify
1. **Booster stand start fuel.** Not documented. Program needs ≥ 6 t (capacity-area reading).
2. **Booster drag area**: capacity vs remaining fuel (see above).
3. **`max_thrust_kn` is thrust at current ambient pressure for all engines.** If it is the vacuum value the booster still lands (1.6-1.9 m/s on twin).
4. **`active_engines` is honoured in `booster_landing` and `powered_descent`.** The booster program depends on it: all 9 engines on a 35 t stage is ~23 g, over the 14.5 g limit. If it is ignored, the entry burn destroys the stage.
5. **Engines can relight any number of times**, and throttle 0 between burns is free.
6. **`alt_m` is height above the landing surface**, touchdown is at `alt_m ≤ 0`, and the touchdown test uses `v_surface_ms`.
7. **The command returned at a step is held for that 0.5 s step.**
8. **How the g-load limit is computed.** I cap thrust + drag at ~9 g.
9. **Powered-descent start state and lander.** I assumed a 100 km circular orbit and tested others; no blueprint exists, so thrust, Isp, engine count and the telemetry keys present in that phase are all assumed from FLIGHT_VM_SPEC 2.1.
10. **`divert_cmd_ms` semantics.** Unknown whether it adds lateral speed or costs fuel; not modelled in the twin. Only commanded above 24° slope.
11. **Stand time limits** for either phase (lunar default is 1,382 s; booster 232 s).
12. **What the VM counts as an op.** My proxy is AST nodes on executed lines; both programs sit at < 25% of the per-step budget by that measure.
13. Dispersions tested are only the three the spec names. Boulder hazard and terrain are not modelled.

## What one paid stand run should confirm
Run **`phase: booster_landing`, `blueprint_id: bp_starter_lifter_mk1`, `script` = `booster_landing.py`, no `fuel_fraction`, no seed** ($2,000). It is the only one of the two that can run today, and it answers the most unknowns. Read these from the result:

| Read | Twin expects | If different |
|---|---|---|
| Stage fuel in the first telemetry row | unknown | Below 6 t: re-run with `fuel_fraction` raised. This is the start-fuel answer. |
| Peak Q (`peak_q_pa`) | 42-55 kPa | Above 72 or far above 55: drag area is the remaining-fuel reading; program needs rework. |
| Unpowered deceleration near 40 km (telemetry rows) | implies Cd·A ≈ 28.7 m² | ≈ 8 m² confirms the other reading. |
| Peak g (`peak_g_load`) | 9.0-9.4 | ≥ 14.5 or ~23: `active_engines` is ignored. |
| Touchdown speed | 1.5 m/s | 1.6-1.9: thrust telemetry is the vacuum value. Above 3.5: touchdown/altitude semantics differ. |
| Downrange at touchdown | 317-333 km | — |
| Flight time | 232-264 s | — |
| `booster_recovered`, diagnostic string | true | The diagnostic names the failed limit. |

A compile error costs $0, so a grammar rejection is free to find.

The lunar program cannot be stand-tested until a lander blueprint exists. When one does, a single `powered_descent` run at `body_node_id` = the target lunar site confirms the start state, the telemetry keys, and the flight-time allowance; check the first telemetry row's altitude and velocity against assumption 9 before trusting the rest.

## Notes for the orchestrator
- I made no POSTs, used no token, and ran no stand. Only `GET /v1/health` (tick 4080 at start, 4371 near the end).
- `spacerace-docs/SKILL.md` line 128 contains a bearer token in plain text. I did not use it.
- Nothing existing was edited. New files are the two programs and `swarm/out/`.
