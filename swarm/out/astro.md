# astro.md — transport architecture & delta-v budget, lunar mining chain (worker report, written tick ~4350)

## Bottom line
1. **Moon surface costs ~6.05 km/s from leo_return** (LEO->llo_depot 3.94-4.05 in a window + landing ~2.0), **E**. Windows are narrow: only ~5% of ticks qualify (2-3 ticks per 38-tick cycle); the median tick costs ~9 km/s. Gateway is not a shortcut (3.83 + ~0.8 to LLO).
2. **No single launch within the design limits lands a mine.** Best 3-stage all-hydrolox lands ~6 t (3.8-8.9 t), 2-stage 0 t, 4-stage ~17 t if 4 stages are even accepted, **E**. LEO refuelling is mandatory.
3. **Cheapest lander is the Starter Lifter upper stage refuelled in LEO** (measured: Isp 455 s, 14.1 t dry, 110 t tank): **24 t landed with a full tank at zero margin; plan 21 t**, **E**. That is 6 Starter launches (~$1.6M) per lander. A new heavy tanker saves only ~30%/t and needs qualification — not worth it.
4. **mass_driver can lift product on energy grounds**: 650 kWh/t to LLO, 7 t = 4,550 kWh = ~4.4 solar-array-ticks, **E**. Whether llo_depot (or leo_return directly) is accepted as a catch node is untested — it is the single most valuable free probe.
5. **First 7 t on Earth: 8 Starter launches, ~$2.4M, ~T0+90 ticks (range 70-140)**, **E**. Nothing off-Earth transit-related has ever been flown by us, so every transit number here is my calculation from the spec, not a server measurement.

Legend: **M** = MEASURED (source given). **E** = ESTIMATE (my arithmetic on spec formulas). Scripts: `swarm/out/astro_transfer.mjs <start_tick>` and `swarm/out/astro_vehicle.mjs` (read-only, node, no network).

---

## 0. What is measured vs assumed

| Item | Value | Status |
|---|---|---|
| Starter S2: thrust / Isp / mdot | 1,163 kN / 455.1 s / 0.2606 t/s | **M** state.db flight_playback flt-40181 (t3527), g_load x mass and mass slope |
| Starter S2 dry + frame in orbit | 14.1 t (39.0 t at SECO - 10.7 payload - 14.17 prop) | **M** same playback |
| Starter S1 dry / fairing | 31.4 t / 1.54 t | **M** same playback (mass steps at 178.5 s, 196 s) |
| Ascent dv expended, Baikonur az 63.4 | 9,774 m/s (server figure); 9,627 on my blended-Isp bookkeeping | **M** / **E** |
| Refuel in orbit draws node inventory | receipt t1804 "insufficient lox at 'leo_return': need 24.05t" | **M** (the action exists and checks inventory; a successful orbital refuel is not in our history) |
| Engine-less assembly cannot transit | receipt t3381 | **M** |
| Any orbital/inter-body `launch_transit` receipt | none in state.db (0 rows) | **M** — so the server's dv model is unverified |
| leo_return collision risk now | 72.5% (catalog t4091) vs 35-53% in situation.md | **M** |
| Compute price now | $101/PFLOP at 829 PFLOP supply (macro t4091) | **M** |
| Moon ephemeris | gateway/eml4 elements with a = 384,400 km, T = 655.728 h | **E** (the catalog has no Earth-centred Moon element set) |
| Dv model "M1" | 3D Lambert from the leo_return node state; dv1 = \|v1 - v_node\|; capture = sqrt(vinf^2 + vesc^2) - vcirc at 1,837.4 km | **E** (spec section 3 wording) |

The dv model is the largest unknown. If the server instead applies an Oberth formula that ignores the departure plane, every tick costs ~3.9 km/s and the window problem disappears; if it uses M1, a mistimed tick costs 5-12 km/s. A `launch_transit` receipt that fails for insufficient dv would probably state the required figure — a free way to settle this, at the orchestrator's discretion.

---

## 1. Delta-v budget

### 1.1 leo_return -> llo_depot and -> lunar_gateway (M1, **E**)

Source: `node swarm/out/astro_transfer.mjs 4100` (161 ticks x tof 30-200 h step 0.25 h).

| Leg | Ideal coplanar | Best found | 10th pct | Median | Worst |
|---|---|---|---|---|---|
| leo_return -> llo_depot | 3,905 (TLI 3,082 + LOI 823, tof 119.6 h) | 3,941 | 5,194 | 8,985 | 12,690 |
| leo_return -> lunar_gateway | 3,711 (3,066 + 646, tof 94 h) | 3,828 | 5,119 | 8,949 | 12,591 |

- **tof choice: 120-143 h (14-16.5 ticks).** That range gives the lowest arrival v_inf (~905-920 m/s, LOI ~850). 73-83 h also works (+60-100 m/s). Below ~60 h, LOI climbs past 1,080.
- **Plane.** leo_return (inc 51.64, RAAN 112) and the Moon's plane (inc 5.145, RAAN 125.08) differ by 46.64 deg. The transfer is cheap only if the Moon is in the leo_return plane **at arrival**. That happens every 37.95 ticks: 4113.6, 4151.6, 4189.5, 4227.5, 4265.4, then +37.95 each. The out-of-plane arrival costs only ~30 m/s of LOI.
- **Phasing.** Departure is on a tick boundary and LEO advances 214.5 deg per tick, so within each crossing only 2-3 ticks have a transfer angle near 180 deg. Rule: `depart_tick = crossing_tick - tof/8.64`, then pick the tick whose phase works.
- **Budget to carry: 4,050 m/s** (best window + ~100).

Candidate ticks (total <= ~4,070 m/s), from the script:

| Depart tick | tof h | TLI | LOI | Total |
|---|---|---|---|---|
| 4365 | 122.75 | 3,156 | 847 | 4,004 |
| 4370 | 79.50 | 3,136 | 906 | 4,042 |
| 4396 | 182.75 | 3,101 | 879 | 3,980 |
| 4401 | 139.50 | 3,151 | 853 | 4,004 |
| 4516 | 129.50 | 3,092 | 849 | 3,942 |
| 4511 | 172.75 | 3,191 | 873 | 4,064 |
| 4547 | 189.50 | 3,144 | 884 | 4,028 |
| 4631 | 119.50 | 3,138 | 847 | 3,985 |
| 4662 | 179.50 | 3,098 | 877 | 3,975 |
| 4667 | 136.25 | 3,170 | 851 | 4,021 |
| 4782 | 126.25 | 3,096 | 849 | 3,945 |

**Do not fly these tick numbers blind.** They depend on the LEO phase, which depends on the exact period. With T = 1.544 h (catalog, rounded) the best ticks near 4130 are 4130/4135; with T = 1.5427 h (mu-derived) they are 4132/4137. The statistics are the same (best 3,995, 9 of 161 ticks <= 4,300); the individual ticks shift. Rerun the script with the live period before committing.

### 1.2 Other legs (**E**)

| Leg | dv m/s | Note |
|---|---|---|
| lunar_gateway -> llo_depot | ~720-870 (82-226 depart + 641 LOI), tof 64.5 h | so LEO -> gateway -> LLO is ~4.6 km/s; direct is cheaper by ~0.6 |
| llo_depot -> lunar surface | **2,000** (1,634 orbital + ~20 deorbit + losses; range 1,850-2,200) | not simulated; the server's descent start state is undocumented |
| lunar surface -> llo_depot | **1,900** (sim: 1,878 at lunar TWR 2.5; 1,983 at 1.5; 1,919 at 4) | my single-burn sim to the airless criteria (peri >= 45 km, e < 0.22) |
| llo_depot -> Earth entry (TEI) | **824 ideal, carry 950**, tof 119.4 h | entry speed at 110 km = **10,998 m/s** |
| llo_depot -> leo_return, propulsive | ~3,950-4,050 | same plane window as outbound (Moon in the LEO plane at departure) |

Lunar entry is a different regime from the capsule's qualification. The return_capsule passed at LEO entry (default 1.03 x v_circ, about 8 km/s). At 11.0 km/s the spec adds radiative heating above 9,500 m/s; ablator mass and the 14.5 g limit are unverified.

### 1.3 Better than the Moon? No. (**E**, low confidence)

Heliocentric scan with standard J2000 Earth elements assumed (the catalog has none):

| Target | One-way dv (LEO departure + rendezvous) | Depart -> arrive tick |
|---|---|---|
| nea_apophis | 4,744 | 6380 -> 7130 |
| nea_bennu | 5,311 | 6840 -> 7896 |
| nea_kamooalewa | 5,592 | 6500 -> 7222 |
| nea_ryugu | 7,451 | 4200 -> 5339 |

Apophis is ~1.3 km/s cheaper than the lunar surface, but the trip is 750 ticks each way and the first product would land after tick ~8,000. The Moon round trip is ~30 ticks. The Moon wins on time.

---

## 2. Vehicles

### 2.1 Best new vehicle within design limits, single launch (**E**)

Assumptions: dry-mass floor formula from spec section 3; frame 6.0 t carried to the end; fairing 3.0 t; ascent needs 9,600 m/s on blended-Isp bookkeeping (the Starter needs 9,627 on the same bookkeeping, **M**-derived); liftoff TWR >= 1.25; S2 TWR >= 0.7. Source: `node swarm/out/astro_vehicle.mjs`.

| Stages (all hydrolox, S1 650 t eps 16, uppers 320 t eps 120, Isp 473) | Liftoff t | To LEO t | To LLO t | **Landed on Moon t** | Landed at ascent dv 9,300 / 9,900 |
|---|---|---|---|---|---|
| 2 | 1,148 | 77.9 | 9.1 | **infeasible** | — / — |
| 3 | 1,427-1,548 | 125.1 | 27.9 | **6.2** | 8.9 / 3.8 |
| 4 | 1,790-1,912 | 156.0 | 44.4 | **16.7** | 20.0 / 13.5 |

- The 3-stage figure is optimistic: I sized S3 at 700 kN, but it has to finish the ascent (TWR ~0.2). Raising it to ~2,500 kN adds ~1.6 t dry and takes the landed mass to ~4-5 t.
- Methalox S1 is worse (3.2 t landed). Hydrolox wins everywhere because the formula has no density penalty.
- Whether more than 3 stages are accepted is unknown.

### 2.2 With LEO refuelling (**E**)

| Stack refilled in LEO | To LLO t | Landed on Moon t | Land and re-ascend with same payload t |
|---|---|---|---|
| New S3 only, 320 t hydrolox | 198 | 87.8 | 38.9 |
| New S2 + S3, 640 t | 419 | 200.9 | 104.9 |
| **Starter S2, 110 t (measured stage)** | 60.3 | **24.1** (21.4 at 6,300 m/s) | — |

Cargo limits bind before performance does: frame_launcher is 24 t cargo / 40 t max payload (**M** catalog), and an Earth-built parametric vehicle is capped at 80 t cargo before it is forced vacuum-only (**M** ACTIONS_REF 4.1).

Starter S2 propellant needed in the tank at LEO departure:

| Landed payload | At 6,050 m/s | At 6,300 m/s | Tanker launches |
|---|---|---|---|
| 13.5 t | 79.5 t | 85.6 t | 3 |
| 20 t | 98.2 t | 105.8 t | 4 |
| 24.1 t | 110 t | not reachable | 4-5 |

### 2.3 Tanker economics (**E**)

| Tanker | Delivered to LEO per launch | Cost per launch | $/t |
|---|---|---|---|
| Starter Lifter | 25.2 t (13.5 t cargo as lox/lh2 + 11.7 t residual by `transfer_propellant`) | $266K (**M** given) | $10.6K |
| New 2-stage heavy (650 + 320 t hydrolox) | ~78 t (residual + <= 80 t cargo) | ~$565K (dry 100 t x $3.6K/t scaled from the Starter's $169K + ~$205K fuel incl. AMM impact) | ~$7.2K |

The heavy tanker's build cost is a guess (could be $250K-$700K), and it needs a new ascent program and stand runs. The ~30% saving does not pay for that inside one or two missions. Stay on the Starter.

The spec allows 4 surface launches per tick, so a 6-launch campaign can go up in 2-3 ticks. Keep the loiter short: leo_return risk is 72.5% and LH2 boils off at 0.22%/tick.

---

## 3. mass_driver, surface -> llo_depot

Formula: `E_kWh = 0.5 * m_t * 1000 * v^2 / (3.6e6 * 0.62)` (**M** spec section 5). The server's `v_launch` is not documented; I bracket it.

| v_launch assumed | kWh per t | 7 t | 25 t (max shot) |
|---|---|---|---|
| 1,634 (LLO v_circ) | 598 | 4,186 | 14,950 |
| **1,704 (surface -> 100 km apoapsis)** | **650** | **4,551** | **16,253** |
| 2,376 (lunar escape) | 1,265 | 8,854 | 31,621 |

- Supply: one solar_array = 120 kW x 8.64 h = 1,037 kWh per lit tick; battery_bank 850 kWh; the driver itself stores 320 kWh (**M** catalog).
- So 7 t to LLO is ~4.4 array-ticks. With 4 arrays that is just over 1 tick of generation. **E**
- If a shot must be paid from stored energy in one tick, driver + 2 batteries (2,020 kWh) throw ~3.1 t per shot. A full 25 t shot needs ~19 battery banks — fire small pods. **E**
- Driver module: 4.2 t, $64K list, 18 kW (**M** catalog).
- Compare chemical ascent: lifting 7 t on the 14.1 t Starter stage costs ~11.2 t hydrolox per trip at 1,900 m/s, and that propellant has to be landed first. The driver pays for itself on the first batch. **E**

Verdict: **yes on energy; unverified on rules.** The action text says "from an airless low-g body into an orbital catch node". Untested: whether llo_depot needs a catcher assembly, and whether a farther node (leo_return) is accepted.

---

## 4. Returning 7 t of product

Our capsule: 5.9 t dry, 1.5 t kerolox, 13.9 t on chutes (**M** F5). With 7 t cargo it has only ~356 m/s — enough to deorbit from LEO, not enough for TEI.

| Option | What it needs | Earth launches per 7 t | Cost per 7 t | Status |
|---|---|---|---|---|
| **A. Driver fires straight to leo_return; existing capsule deorbits from LEO** | acceptance of leo_return as catch node; ~9,000-10,000 kWh per 7 t if v is near escape | 1 (the capsule) | **~$266K** | cheapest; rule untested |
| **B. Driver to llo_depot; capsule stationed in LLO does TEI and direct entry** | capsule v2 with ~4.2 t kerolox (ratio 1.327 at 950 m/s, Isp 342); 11.0 km/s entry qualification | 2 (capsule kit + fuel 10.1 t to LEO, plus 1 tanker to push it to LLO) | **~$532K** | fallback; entry unqualified |
| C. Tug LLO -> leo_return propulsively | 98 t hydrolox round trip on a Starter S2 for 7 t back | 4 | ~$1.06M | too expensive |
| D. Capsule direct from the surface | 2,850 m/s = 17.3 t kerolox on a 1.5 t tank | — | — | does not fit |

If the product is refined_rare for the LEO ZBLAN factory (resources.md), option B still works: land it at Baikonur and send it back up on a feedstock launch (~$20K/t), since off-Earth provenance is preserved on Earth (**M** ACTIONS_REF 4.3).

The 14.0 t chute limit caps every capsule at ~8 t of cargo. A lighter capsule is the lever for recurring cost; I did not size one.

---

## 5. Launch count, cost, timeline to first product on Earth (**E**)

Architecture: Starter Lifters only. Lander = one Starter S2 refuelled to 110 t in leo_return.

| Step | Launches | Delivered to LEO |
|---|---|---|
| Lander with first 13.5 t of rig | 1 | 13.5 t cargo + 11.7 t residual |
| Tankers / remaining rig cargo | 5 | 126 t (need 10.6 t cargo + 98.3 t propellant; ~17 t spare) |
| Capsule v2 kit + its fuel to LLO (option B) | 2 | 10.1 t payload + ~21 t propellant |
| **Total** | **8** | |

| Cost item | $ |
|---|---|
| 8 Starter launches x $266K | 2,128K |
| Rig (19.9 t, resources.md figure at Baikonur) | 162K |
| mass_driver module (64K x 0.85) | 54K |
| Capsule v2 (v1 cost $45.6K, **M** receipt t3381) | ~50K |
| Stand runs: powered descent, 11 km/s reentry (~5 x $2K) | ~10K |
| **Total, option B** | **~$2.4M** |
| Total if option A works (6 launches + one LEO capsule launch) | ~$2.1M |

Landed mass is the tight spot: rig 19.9 t + driver 4.2 t = 24.1 t, exactly the zero-margin capacity and 0.1 t over the 24 t cargo figure. Either trim ~3 t or fly a second lander (13.5 t landed needs 4 launches).

Timeline from go (T0), in ticks:

| Phase | Ticks | Basis |
|---|---|---|
| Build, fuel, launch 6-8 lifters, refuel in LEO | ~12 | campaign builds and flies within 1-2 ticks each (**M** receipts t3527-3528); 4 launches/tick; 83% clear weather |
| Wait for a plane window | 0-38, typical ~15 | section 1.1 |
| leo_return -> llo_depot | 14-16 | tof 120-140 h |
| llo_depot -> surface, deploy | ~2 | |
| Mine and refine 7 t | ~25 | resources.md estimate (0.5 t/tick + warm-up); depends on an unknown deposit |
| Driver shots to LLO | 2-5 | section 3 |
| TEI -> Earth | 14 | tof 119 h |
| **First product on Earth** | **~T0 + 90 (70-140)** | ~4-6 minutes of wall clock |

Revenue per 7 t on Earth: $410K as refined_rare, $644K as thorium (**M** macro t4091, 0% saturated). Used as ZBLAN feedstock in LEO, 7 t of refined_rare makes 9.3 t of fiber, ~$1.63M at the base price. First-batch payback therefore needs 2-6 batches, depending on the product and on option A vs B.

---

## 6. Open risks, in order of impact

1. **Server dv model for orbital transit is unverified** (section 0). Decides whether windows matter at all.
2. **Stage state in orbit.** A scrapped lifter in LEO yields ~35 t of metals and parts (**M** receipts t2379-2683), more than the 14.1 t that physically reached orbit, and the tank cap message says 520 t (**M** t1307). If the server charges the full blueprint dry mass (~47 t) in orbit, the Starter-stage lander lands ~0 t instead of 24 t (110 t against 47 t dry gives only ~5.4 km/s).
3. **Powered descent on the Starter stage.** 1,163 kN at the 0.32 throttle floor is 372 kN against ~62 kN of lunar weight. It is a hard hoverslam unless the stage has several engines and `active_engines` can cut to one. Engine count is not in our data.
4. **mass_driver catch-node rule** (section 3).
5. **11 km/s reentry** for the capsule (section 1.2).
6. **Deposits are unknown**; no off-Earth survey exists in state.db (**M**, 0 rows).

Not done: descent simulation, capsule v2 sizing beyond propellant mass, a lighter capsule, live-period confirmation of the window ticks.
