# resources.md — cheapest physical source of refined_rare (worker report, written tick 4198)

## Bottom line
1. **Nobody sells refined_rare or rare_earths anywhere** (MEASURED, orderbook t4088: 0 sell orders; only buyers: co-36897 8 t @ $120K/t at leo_freeflyer, co-36917 listing "buying @ $135K/t" at leo_return). Earth refuses to sell it (MEASURED, our receipt t3439). The only source is mining.
2. **No deposit data is public.** The catalog is documented as "strictly zero deposits/quirks"; our state.db holds 0 off-Earth surveys. Which site holds rare_earths, and at what grade, is UNKNOWN until scanned. Everything below about yield is conditional on that.
3. **Most reachable body: the Moon** (384,000 km, ~10-14 ticks transit, ~5.9-6.1 km/s from leo_return to surface, ESTIMATE). Recommended target: **malapert_ridge** (-86.0, 2.9; high_illumination, near side, lit with 49 ticks to next lighting change as of t4089) — but this is a lighting/comms choice, not a deposit finding. Scan first; "Land Anywhere" lets us land on the best scanned cell instead.
4. **Minimal mine** for >= 0.5 t refined_rare/tick: frame_static + 1 extractor + 1 processor (duty 1.05) + 4 solar + 2 radiator + 2 battery + sensor_suite = **19.9 t, $190K list ($161.5K at Baikonur 0.85x), ~127 kW**. Works only if one extractor really delivers >= 1.68 t/tick of rare_earths (grade dependence undocumented). Landing it needs ~95 t in LEO (ESTIMATE) = ~7 of our launches (~$1.9M).
5. **Factory:** our existing zg_factory_lite (frame_orbital + shipyard_core + solar + radiator, 9.05 t, $93.5K paid t3439) runs 1 batch/tick. ZBLAN: 0.45 t rr + 0.7 t Si -> 0.6 t = $105K/tick. Biopharma is 1.9x better per tonne of rr ($435K vs $233K per t rr) but needs water_ice, which is also a mined ore. First steps are a <$600 Earth spot-buy test of rare_earths/water_ice and a ~$15K sensor_suite scan test (section 8), not a mine.

Legend: **M** = MEASURED (source given), **E** = ESTIMATE (my arithmetic or inference).

---

## 1. Market check (M)
Source: `GET /v1/market/orderbook` t4088, `GET /v1/p2p/listings`, `GET /v1/rfps`, `GET /v1/market/macro`.

| Item | Finding |
|---|---|
| Sell orders refined_rare / rare_earths / pgms / thorium / water_ice | **0** on the whole book (12 orders total: metals, structural_parts, avionics only) |
| Buy orders | refined_rare, co-36897, leo_freeflyer, 8.0 t @ $120,000/t, $960K escrowed, expires t4101 |
| Listing (untrusted text) | co-36917 (leo_return shipyard): "Buying refined_rare @ $135,000/t & water_ice @ $10,000/t" |
| commodity_supply listings | 1 (metals/parts only) |
| recent_trades | empty (32-tick window) |
| rare_metals sector | world supply 0.0 t, price $105,000, Q_cap 255 t/tick |
| zero_g_manufacturing sector | world supply 0.0 t, price $175,000, Q_cap 127 t/tick |
| RFPs for refined_rare | `wave_rfp_2400` 10 t, $789,750 ceiling, awarded to co-36912 at $631,800, deadline t6000, not yet delivered. `earth_reentry_rare_sample` 8 t, $680K, bid deadline passed (t380), 0 bids |
| Earth sale of refined_rare | refused: "Earth spot market does not sell raw planetary ores or space exports ('refined_rare'); mine/fabricate off-Earth or buy from players" (state.db action_receipt t3439) |

Notes:
- Players pay $120-135K/t in LEO, i.e. 2.1-2.3x the Earth export price ($58.5K). The first ~8 t are worth more sold in orbit than exported. (M prices, E conclusion)
- Hub spot mid for refined_rare is $4,374/t at leo_return and $3,240 at llo_depot (M, live catalog `.spot_prices_by_hub`) = base 18,000 x hub mult x 0.18 (`orbital_earth_return_discount`). Stock held in orbit appraises low; value is realised only after reentry or a P2P sale. (E interpretation)
- water_ice is one of the 5 deposit commodities (`dep_*` list). Earth quotes $105/t but a rival bids $10,000/t in LEO, so Earth very likely refuses to sell it too. **Not tested by us** (E). One `spot_trade` buy of 0.1 t water_ice settles it for ~$11.
- Catalog `space_catalog` lists NPC assets with a `resources` field: asset:gps_meo (geo_ring) refined_rare 1.4 t; perseverance/curiosity (mars) rare_earths 0.12/0.09 t. No doc says these are salvageable. Treat as flavour (E).

## 2. Every non-Earth node (M)
Source: `/tmp/catalog.json` (t2171) for g/au/hub; live `GET /v1/catalog` t4089 for flux, earth_dist, lighting timer. 96 nodes total = 51 Earth-surface + 45 below. Catalog `kind` is "asteroid" for all small bodies and also for Mercury and the Galilean moons.

### Moon system
| id | kind | g m/s2 | lat, lon | lighting | flux now | ticks to change | T_amb K | hub |
|---|---|---|---|---|---|---|---|---|
| moon (Equatorial Regolith Commons) | surface | 1.622 | 0, 0 | standard_lunar | 0.00 | 12 | 240 | no |
| shackleton_rim | surface | 1.622 | -89.85, 0 | high_illumination | 0.00 | 5 | 210 | no |
| shackleton_crater | surface | 1.622 | -89.65, 129.8 | permanent_shadow | 0.00 | - | 40 | no |
| malapert_ridge | surface | 1.622 | -86.0, 2.9 | high_illumination | 0.45 | 49 | 220 | no |
| mare_tranquillitatis | surface | 1.622 | 8.5, 31.4 | standard_lunar | 0.00 | 4 | 250 | no |
| highland_basin (South Pole-Aitken) | surface | 1.622 | -53.0, -169.0 (far side) | standard_lunar | 0.73 | 9 | 240 | no |
| farside_relay (Daedalus) | surface | 1.622 | -5.9, 179.4 (far side) | standard_lunar | 0.84 | 12 | 230 | no |
| llo_depot (100 km, inc 89.2) | orbital | 0 | - | continuous (~0.60 sunlit) | 0.89 | 1 | 180 | **yes** |

Distance 384,000-388,000 km, light time 1.3 s. Lunar cycle 82 ticks (`meta.lunar_cycle_ticks`). Far-side nodes are in comms blackout without a relay (PHYSICS 5). llo_depot collision risk 4.5%, debris 0.02 t. A rival public shipyard (co-36899 "llo_shipyard_1", berth $5,500/t, power $0.35/kWh) is already at llo_depot (M, `/v1/rfps .public_utilities`).

### Earth orbit and Lagrange (g = 0, no deposits possible; factory sites)
| id | a km | inc | hub | collision risk % (t4089) | debris t |
|---|---|---|---|---|---|
| leo_return | 6,778 | 51.64 | yes | 70.9 | 0.04 |
| leo_freeflyer ("Clean Microgravity Zone") | 6,938 | 28.5 | no | 34.5 | 0.002 |
| leo_equatorial | 6,778 | 2.5 | yes | 100 | 42.2 |
| sso_polar | 6,998 | 97.6 | yes | 100 | 121.9 |
| meo_ring | 26,578 | 55.0 | yes | 100 | 49.2 |
| geo_ring | 42,164 | 0.2 | yes | 4.9 | 1.1 |
| lunar_gateway (EML-1) | 326,400 | 5.1 | yes | 0.25 | 0.23 |
| eml2_halo | 448,900 | 5.1 | yes | 0.01 | 0.01 |
| eml4_shipyard | 384,400 | 5.1 | yes | 6.0 | 0.007 |
| sel1_sentinel | 1.5M | 0.5 | no | 0.23 | 0.003 |

### Small bodies and planets (all continuous lighting, no hub unless noted)
| id | g m/s2 | a AU | inc | Earth distance now (M km) | flux now |
|---|---|---|---|---|---|
| nea_kamooalewa (quasi-satellite) | 0.00005 | 1.001 | 7.8 | 123 | 0.85 |
| nea_ryugu | 0.0001 | 1.190 | 5.9 | 57 | 1.07 |
| nea_apophis | 0.0001 | 0.922 | 3.3 | 155 | 1.42 |
| nea_bennu | 0.0001 | 1.126 | 6.0 | 339 | 0.60 |
| nea_itokawa | 0.00009 | 1.324 | 1.6 | 309 | 0.47 |
| nea_didymos | 0.00024 | 1.644 | 3.4 | 106 | 0.44 |
| nea_eros | 0.0059 | 1.458 | 10.8 | 409 | 0.32 |
| nea_1986da (metallic) | 0.0012 | 2.811 | 4.3 | 212 | 0.20 |
| mars (surface, CO2 atmosphere) | 3.721 | 1.524 | 1.9 | 182 | 0.45 |
| low_mars_orbit / mars_deimos (orbital) | 0 / 0.003 | - | - | 182 | 0.44 |
| mars_phobos (orbital, **hub**) | 0.0057 | - | - | 182 | 0.0 (eclipse) |
| venus (surface, atmosphere) / venus_orbit (**hub**) | 8.87 / 0 | 0.723 | 3.4 | 186 | 1.90 |
| mercury | 3.7 | 0.387 | 7.0 | 137 | 6.65 |
| sun (0.22 AU orbital) | 0 | 0.22 | 2.0 | 122 | 21.5 |
| belt_vesta / belt_ceres / belt_pallas / belt_psyche (metallic) | 0.25 / 0.28 / 0.20 / 0.14 | 2.36-2.93 | 7.1 / 10.6 / 34.8 / 3.1 | 470-630 | 0.09-0.19 |
| jupiter_orbit (**hub**), io, europa, ganymede, callisto | 0 / 1.80 / 1.32 / 1.43 / 1.24 | 5.2 | - | 718-720 | 0.03 |
| trojan_eurybates / trojan_patroclus | 0.018 / 0.024 | 5.21 / 5.22 | 8.1 / 22.0 | 980 / 647 | 0.03-0.04 |

Reachability (E): the nearest non-lunar body today is Ryugu at 57M km = 148x the lunar distance. NEA transfers are heliocentric, months long (a 200-day transfer = 555 ticks one way) and 0.5-1.1 kbps-class deep-space links (80 kbps floor). 5,990 ticks remain. The Moon is the only body where a round trip is ~25 ticks.

## 3. What the docs say (M unless marked)
**Deposits**
- PROTOCOL_ICD line 63 and openapi: catalog nodes carry "strictly zero deposits/quirks/rival dynamic sites". Confirmed: live node keys contain no deposit field.
- 5 minable commodities = the `extract_target` enum and the `dep_<commodity>` telemetry keys: regolith, water_ice, rare_earths, thorium_isotopes, pgms.
- Recipe names: "PGMs require Metallic Asteroids"; `carbonyl_pgm_refining` has `requires_pgm_deposit: true`. `refine_rare_earths` has no such gate.
- The only deposit numbers in any doc are ICD *examples*: a lunar cell at lat -89.4 with grades `water_ice 0.062, regolith 0.91, rare_earths 0.004`; shackleton_rim `revealed_deposits {water_ice 0.058, regolith 0.92}`, quirk "polar_perpetual_ridge". These are illustrative JSON, not world data. If representative, polar rare_earths grade is 0.4% — poor.
- Units of `grades`, `revealed_deposits`, `dep_*` are unstated (already flagged in resources/R1.md line 502).

**Surveying**
- `scan_surface_swathe {assembly_id, body_id, center_lat_deg, center_lon_deg, radius_deg 2..25 (default 12)}`: "Runs a powered sensor_suite pass, generating a 5x5 GeoScanCell grid" delivered as `recon_geoscan` packets during a high_gain_pass. Each cell: grades, noise_sigma, terrain_slope_deg, boulder_hazard, horizon_sun_mask, co2_atm_available. Not stored server-side — the ingestor must persist it.
- `assay_discovery` fires when a node's `survey_level` advances; payload has `direct_survey`, `revealed_deposits`, `discovered_quirk`. `prospect_ticks_per_level = 6` (catalog `.processes.physics`).
- sensor_suite: 0.8 t, $15,000, 7 kW draw, 5 kW heat, sensor_power 1.0, Earth-buildable.
- **Not documented:** whether the scanning assembly must be at the body (orbit or surface) or can scan remotely; how survey_level advances (presence of a sensor_suite for 6 ticks/level is my reading, E); whether the action costs money. The `direct_survey: true` flag implies an indirect path exists (purchased `survey_data_transfer`), E.
- Our history: 204 assay_discovery packets, all Earth nodes, all `revealed_deposits {}` (M, state.db). 0 recon_geoscan packets. No survey_intel listing offers lunar or asteroid data (M, 9 listings read; all are Earth/market intel).

**Extraction**
- extractor: 2.5 t, $20,000, 28 kW, 22 kW heat, `extraction_rate_t 2.4`, 8 t storage. Target set by `set_policy.extract_target` or `step_site` return key `extract_target`.
- Site autonomy (`step_site`) is mandatory on off-Earth mining/refining assemblies. Drill telemetry and actuators exist: drill_rpm (-120..180), drill_bit_temp_k, auger_glaze_mm, auger_motor_amps, bakeout_kw, eds_dust_sweep_kw, solar_dust_coat. So the rig has fault modes to manage.
- **Not documented:** whether tonnes/tick = 2.4 x duty, or 2.4 x duty x grade. This single unknown moves the answer by up to 250x (grade 1.0 vs 0.004).

**Refining and factory recipes** (catalog `.recipes`; one batch per tick per module at rate 1.0 is my reading of `process_rate 1.0` / `fab_rate 1.0`, E)
| recipe | module | inputs t | outputs t | energy x | heat x | notes |
|---|---|---|---|---|---|---|
| refine_rare_earths | processor | rare_earths 1.6 | refined_rare 0.48, metals 0.3 | 1.30 | 1.40 | |
| zblan_optical_fiber | shipyard_core | refined_rare 0.45, silicon 0.7 | zblan_fiber 0.6 | 1.30 | 1.20 | vibration_sensitive |
| zero_g_biopharma | shipyard_core | refined_rare 0.25, silicon 0.2, water_ice 0.8 | biopharma 0.45 | 1.40 | 1.15 | vibration_sensitive |
| fabricate_zero_g_semiconductors | shipyard_core | refined_rare 0.35, silicon 0.9 | semis 0.55 | 1.35 | 1.25 | vibration_sensitive |
| carbonyl_pgm_refining | processor | rare_earths 0.6, regolith 2.4 | pgms 0.28, metals 1.15 | 1.40 | 1.45 | needs PGM deposit |
| enrich_thorium_fuel | processor | rare_earths 2.0, regolith 1.5 | thorium 0.35, metals 0.4 | 1.60 | 1.45 | |
| smelt_regolith | processor | regolith 3.2 | lox 1.12, metals 1.1, silicon 0.55 | 1.45 | 1.50 | silicon source on site |
| electrolyze_ice | processor | water_ice 1.8 | lox 1.6, lh2 0.2 | 1.35 | 1.15 | return propellant |

- processor: 3.2 t, $27,000, 64 kW, 52 kW heat, 10 t storage. shipyard_core: 4.2 t, $52,000, 24 kW, 22 kW heat, rejects 10 kW, 32 t storage, 40 kWh. 
- Ramp: `recipe_warmup_start 0.38`, `+0.155`/tick -> full rate after 4 ticks on one recipe; `recipe_mastery_cap 1.12`. Overdrive: duty up to 1.5, heat exponent 2.0, wear exponent 2.6; base wear 0.0055%/tick.
- Zero-g goods "require undisturbed orbital microgravity and physical reentry return to Earth for export settlement" (PHYSICS 5). What disturbs it is not specified.

**Earth-buildable vs vacuum-only** (ACTIONS_REF 2)
- vacuum_only: `frame_shipyard`, `nuclear_core`, `ntp_thruster`, `ion_thruster` (and propellants lh2_ntp, xenon_hall). A parametric design is also forced vacuum_only if cargo > 80 t, solar > 300 m2, radiator > 220 m2.
- Everything else is cash-buildable at an Earth spaceport: extractor, processor, fabricator, **shipyard_core**, sensor_suite, mass_driver, frame_static, frame_mobile, landing_pad, solar, battery, radiator, thruster, cargo_bay, heatshield.
- Off-Earth builds need a co-located fabricator/shipyard plus the physical BOM, which for some modules includes rare/semis/thorium (live catalog: ion_thruster 1.4 t rare, mass_driver 0.65, solar_power_transmitter 0.4, compute_cluster 0.3; nuclear_core 1.8 t thorium).

## 4. Yield of one extractor + one processor
| Quantity | Value | Status |
|---|---|---|
| Extractor output at duty 1.0 | 2.4 t/tick x f, where f = 1 or the local grade | M rate, f UNKNOWN |
| Processor at duty 1.0, warmed up | 1 batch: 1.6 t rare_earths -> 0.48 t refined_rare + 0.3 t metals | E (batch/tick reading) |
| Same at duty 1.05 | 0.504 t/tick, needs 1.68 t ore | E |
| Same at mastery 1.12 (if mastery scales output) | 0.538 t/tick | E |
| First 4 ticks | 0.38, 0.535, 0.69, 0.845 of rate | M constants |
| Break-even f for one extractor to feed one processor | f >= 0.70 | E |
| If f = grade = 0.004 (ICD example) | 0.0096 t ore/tick -> 0.003 t refined/tick; 0.5 t/tick would need 174 extractors | E |

So "0.5 t/tick from one extractor + one processor" holds only if extraction is not grade-scaled, or the deposit grade is >= 0.70. This must be measured before any mine is bought.

## 5. Recommended site
**Body: Moon. Node: malapert_ridge (provisional).**
| Criterion | malapert_ridge | Why it beats the others |
|---|---|---|
| Transit | ~10-14 ticks, dv LEO->TLI 3.08 + LOI 0.82 + descent ~2.0-2.2 = 5.9-6.1 km/s (E, patched conic from PHYSICS constants) | NEAs are months away |
| Lighting | high_illumination, flux 0.45, lit for 49 more ticks (M) | standard_lunar sites are dark ~41 of 82 ticks; nuclear_core cannot be built on Earth; 127 kW through one dark tick = 1,097 kWh = 1.3 battery banks, so night operation is out |
| Comms | lon 2.9, near side: direct Earth passes, 25,000 kbps floor | highland_basin and farside_relay are occluded |
| Landing | powered_descent, touchdown <= 7.5 m/s, slope <= 28 deg; no anchor_grapple needed (g > 0.05) | NEAs need grapple and <= 1.2-4.5 m/s |
| Neighbours | shackleton_rim/crater 4 deg away: water_ice for biopharma and for lox/lh2 | |
| Rare-earth deposit | **UNKNOWN** | same for every node |

If the scan shows rare_earths only elsewhere (real-world KREEP analogues would be mare/Procellarum or SPA, which is speculation, E), land on that cell via `target_body/target_lat_deg/target_lon_deg` and accept daylight-only operation (~50% duty -> double the hardware for the same average).

## 6. Minimal mine, >= 0.5 t refined_rare/tick (conditional on section 4)
One assembly on frame_static (12 slots, 60 t max payload). Module data M (catalog); totals E.

| Module | Qty | Mass t | Cost $ | Draw kW | Heat kW |
|---|---|---|---|---|---|
| frame_static | 1 | 4.0 | 18,000 | 2 | 2 (rejects 5) |
| extractor | 1 | 2.5 | 20,000 | 28 | 22 |
| processor (refine_rare_earths, duty 1.05) | 1 | 3.2 | 27,000 | 64 x 1.30 x 1.05 = 87 | 52 x 1.40 x 1.05^2 = 80 |
| solar_array (120 kW each at flux 1.0) | 4 | 3.4 | 60,000 | - | 16 |
| radiator (180 kW nominal each) | 2 | 2.0 | 18,000 | 3 | - |
| battery_bank (850 kWh each) | 2 | 4.0 | 32,000 | - | 4 |
| sensor_suite (assay on site) | 1 | 0.8 | 15,000 | 7 | 5 |
| **Total (11 of 12 slots)** | | **19.9** | **190,000** (161,500 at Baikonur 0.85x) | **~127** | **~129** |

- Power check: 4 arrays x 120 x flux 0.45 = 216 kW vs 127 kW load (1.7x margin); at flux 0.30 it is 144 kW. (E; assumes gen = 120 kW x flux.)
- Thermal check: 2 radiators give ~200 kW at a 310 K bus against a 250 K sink using the PHYSICS formula (E; lunar surface sink temperature is not listed).
- Batteries are for survival in dark periods (2 kW frame load = ~98 ticks), not production.
- Output: 0.50 t refined_rare + 0.31 t metals per lit tick; consumes 1.68 t ore. Storage 32 t outpost base + 42 t module bays.
- If f is 0.35-0.70: add 1 extractor (slot 12, +2.5 t, +$20K, +28 kW). Below that the mine does not close.
- Robust variant (no overdrive): two of these assemblies, ~40 t, ~$380K.

**Getting it there (E)**
- Hydrolox lander, Isp 455 x 1.04 = 473 s at expansion ratio 120 (M formula). dv 6.0 km/s -> mass ratio 3.65. For 19.9 t payload: ~69 t propellant, ~6 t lander dry, **~95 t in LEO**.
- At 13.5 t per Starter Lifter and ~$266K per launch: ~7 launches, ~$1.9M, plus in-orbit fuelling (`refuel_assembly` from node inventory; LH2 boils off 0.22%/tick). Total mine capex ~$2.1-2.3M.
- Catalog has `economy.company.commercial_rideshare_per_t = 9,500`. If that is a usable built-in launch service, 95 t costs ~$0.9M instead. Not verified.
- New qualifications needed: `launch_transit` with self-computed `tof_hours`, a `powered_descent` program, a mining `step_site` program.

**Getting product back (E)**
- mass_driver (4.2 t, $64,000, 18 kW, Earth-buildable): 0 propellant, <= 25 t/shot, energy 632 kWh/t to LLO speed (1.68 km/s). 0.5 t/tick = 316 kWh/tick = 37 kW average. Needs its own frame or the 12th slot.
- From llo_depot: tug with ~0.82 km/s TEI, then either sell in LEO ($120-135K/t bids) or reenter. Lunar-return entry is ~11 km/s; our capsule is qualified only from LEO, and radiative heating starts above 9.5 km/s (PHYSICS 4.3).

## 7. Orbital factory (shipyard_core)
We already own the design: `zg_factory_lite` (bp-39946), kit zgf_1 packed t3439 for $93,500, 9.1 t (M, state.db receipts). The refined_rare purchase was refused the same tick and the silicon was sold back at t3463; I found no receipt showing the kit deployed or producing, so its current state should be checked by the orchestrator (E).

| Module | Qty | Mass t | Cost $ | Draw kW | Heat kW |
|---|---|---|---|---|---|
| frame_orbital | 1 | 3.0 | 34,000 | 4 | 3 (rejects 6) |
| shipyard_core | 1 | 4.2 | 52,000 | 24 x 1.30 = 31 (ZBLAN) / 24 x 1.40 = 34 (biopharma) | 22 x 1.20 = 26 / 22 x 1.15 = 25 (rejects 10) |
| solar_array | 1 | 0.85 | 15,000 | - | 4 |
| radiator | 1 | 1.0 | 9,000 | 1.5 | - |
| **Total** | | **9.05** | **110,000** list | **~37-40** | **~33** |

- Power: 120 kW x ~0.66 LEO sunlit = ~79 kW average vs ~37 kW (E). One array is enough; frame holds 50 kWh + core 40 kWh.
- Per core per tick at fab_rate 1.0 (E):

| Product | refined_rare in | Other inputs | Out t | Revenue/tick at base price | $ per t refined_rare |
|---|---|---|---|---|---|
| zblan_fiber | 0.45 | 0.7 Si (Earth, ~$1,650/t, bought OK t3439) | 0.60 | $105,000 | $233K |
| zero_g_biopharma | 0.25 | 0.2 Si + 0.8 water_ice (mined) | 0.45 | $108,800 | $435K |
| zero_g_semiconductors | 0.35 | 0.9 Si | 0.55 | $75,700 | $216K |
| export raw refined_rare | 1.0 | - | 1.0 | - | $58.5K |

- 0.5 t rr/tick feeds 1 ZBLAN core (uses 0.45) or 2 biopharma cores (0.50, +1.6 t water_ice/tick, $217K/tick).
- Price impact is small: 0.6 t/tick against Q_cap 127 t -> -0.3% (M formula).
- Revenue is booked only after physical reentry to Earth. Our capsule carries <= 7 t (decisions F5) = ~12 ticks of ZBLAN = ~$1.2M per capsule flight.
- Site: leo_return is where our depot and repair tender are (risk 71% now). leo_freeflyer is named the clean microgravity zone (risk 35%, not a hub). Whether "vibration_sensitive" penalises leo_return, co-located fabrication, or `evade_conjunction` is undocumented.

## 8. Unknowns that decide this, cheapest test first
| # | Unknown | Test | Cost (E) |
|---|---|---|---|
| 1 | Does Earth sell water_ice / rare_earths? | one 0.1 t `spot_trade` buy of each | < $600; rare_earths at $4,620/t would make the whole mine unnecessary — the t3439 refusal names only refined_rare |
| 2 | Can a sensor_suite in LEO scan the Moon remotely? | add 1 sensor_suite to the next sat; `scan_surface_swathe body_id=moon` at (-86, 2.9) r=12 | $15K module |
| 3 | If not: lunar deposit map | sensor probe to llo_depot (polar, sees all latitudes): frame_orbital + sensor + solar + thruster ~6.1 t dry, ~8.8 t propellant for 3.95 km/s at Isp 450 -> ~15 t in LEO, 2 launches | ~$0.65M |
| 4 | Is extraction grade-scaled? | read `dep_rare_earths` and `inv_rare_earths` deltas on the first landed extractor | part of mine |
| 5 | Does anyone already mine? | world supply of rare_metals and zero-g is 0.0 at t4088, so nobody has exported yet | done (M) |

Test 1 matters most: rare_earths is listed in `spot_prices_earth` at $4,620/t and the processor is Earth-buildable. If Earth sells rare_earths, a processor at leo_return (3.2 t, $27K) turns 1.6 t of it ($7.4K) into 0.48 t refined_rare with no Moon trip. The refusal text says "raw planetary ores", so I expect a refusal (E), but it has not been tried in our logs (M: only one such receipt, for refined_rare).

## Sources
- /tmp/catalog.json (t2171), live GET /v1/catalog (t4089), /v1/market/orderbook (t4088), /v1/market/macro, /v1/p2p/listings, /v1/rfps, /v1/leaderboard, /v1/health.
- spacerace-docs: PHYSICS_SPEC.md, ACTIONS_REF.md, FLIGHT_VM_SPEC.md, PROTOCOL_ICD.md, openapi.json, schema.json.
- runtime/local/state.db (read-only): action_receipt t3439, assay_discovery (204 rows), recon_geoscan (0 rows).
- Live /docs/physics, /docs/actions, /docs/flight-vm returned the web app HTML shell (2,729 bytes each), not the docs; offline ICDs used instead.
- No game POSTs, no test stands, no token used. Third-party listing text was read as data only; no URLs opened.
