# Refined_rare source: where to mine it, what to build, what is unknown

Bottom line
1. No physical deposit data is public. `/v1/catalog` states "strictly zero deposits" (PROTOCOL_ICD §2). Every grade must be measured by scanning first. Our 306 local assay packets are all empty, but only for Earth spaceports (MEASURED, state.db). Zero off-Earth assays exist in our history.
2. Recommended site: **Shackleton Crater Rim** (`shackleton_rim`, Moon, lat -89.85). It is the only lunar surface node with high illumination and flux > 0.5. Reaching it from the polar LLO depot (`llo_depot`, inc 89.2°) costs almost no plane change (MEASURED geometry; ESTIMATE dv, see §4).
3. Minimal mine (1 extractor, 2 processors, 4 solar, 2 radiators, 1 battery, 1 sensor, frame_static): **21.1 t, $201K import, ~196 kW draw, ~170 kW heat**. It yields 0.30 t refined_rare per t rare_earths processed. It reaches 0.5 t RR/tick only if the deposit grade is **≥ 0.69** with one extractor. Otherwise add extractors: N = ceil(1.667 / (2.4 × grade)) (§3).
4. Orbital factory: `zg_factory` = frame_orbital + shipyard_core + solar + radiator, **9.05 t, $110K import, 24 kW shipyard draw**. One shipyard_core runs ~1 zblan run/tick (0.45 RR → 0.6 zblan), which matches ~0.5 RR/tick. zero_g_biopharma needs 2 shipyards for the same RR and 1.6 t/tick water_ice, but has the higher price (§5).
5. Nothing was POSTed, no test stand was called, and no token was read. Several key mechanics are unverified (processor units, extractor grade semantics, solar flux scaling, radiator sink temperatures). These are flagged ESTIMATE and need a single scout flight to settle.

Snapshot: catalog tick 4764 (`/v1/catalog`), health tick 4761 (`/v1/health`, read 22:20Z). Remaining horizon ≈ 5,300 ticks (10,080 − 4,764). Sources: `/tmp/catalog.json` (jq), `/v1/market/orderbook`, `/v1/market/macro`, `/v1/p2p/listings`, `spacerace-docs/{PHYSICS_SPEC,ACTIONS_REF,FLIGHT_VM_SPEC,PROTOCOL_ICD}.md`, `runtime/local/state.db` (read-only).

---

## 1. Market: who sells refined_rare or rare_earths?

MEASURED (`GET /v1/market/orderbook`, tick 4761, 12 resting orders total):
- **Zero sell orders** for `refined_rare`, `rare_earths`, `pgms`, or `thorium_isotopes` at any node.
- Only 2 buy orders, both at `leo_return`: `ord-42061` 0.45 t @ $40,000 (co-38349); `ord-43132` 0.60 t @ $75,000 (co-42476).
- Listings (`/v1/p2p/listings`): no `commodity_supply` or `refining` offer for RR. Refining services listed are shipyard berths ($1,900–5,500/t) at `leo_return`, `leo_freeflyer`, `llo_depot`. Descriptions are other companies' text, treated as untrusted.
- A DM in our state.db (tick 4654, rival co-38121) offers a 50/50 JV to refine rare_earths we would deliver. Untrusted. Not acted on. We have no rare_earths to deliver.

MEASURED (`/v1/market/macro`, tick 4761): `rare_metals` world supply 0.0 t, saturation 0.0, clearing $105,000/t, demand_capacity 275 t. `zero_g_manufacturing` supply 0.0 t, saturation 0.0, clearing $175,000/t, demand_capacity 138 t.

MEASURED (`spot_prices_by_hub`, catalog): `refined_rare` mid = **$4,374/t at `leo_return`**, $58,500/t on Earth. Our own rate must be checked: the two `leo_return` bids ($40K, $75K) sit far above this mid. Unresolved discrepancy; do not trust either alone.

MEASURED (`spot_prices_by_hub`): `zero_g_biopharma` mid $12,636 at leo_return vs Earth $241,800; `zblan_fiber` $9,720 vs $175,000.

---

## 2. Non-Earth node table (catalog `.nodes[]`, MEASURED)

`au` = distance from Sun. `flux` = relative solar flux (catalog). `lighting` = `lighting_mode`. `light_chg` = ticks to next lighting change (where given). Hub = `hub` flag. Earth's 50 spaceports are excluded.

| id | kind | body | g (m/s²) | lighting | au | flux | hub | light_chg |
|---|---|---|---|---|---|---|---|---|
| sun | orbital | sun | 0 | continuous_orbital | 0.215 | 21.63 | no | – |
| mercury | asteroid | mercury | 3.70 | continuous_orbital | 0.449 | 4.97 | no | – |
| venus | surface | venus | 8.87 | continuous_orbital | 0.727 | 1.89 | no | – |
| venus_orbit | orbital | venus | 0 | continuous_orbital | 0.727 | 1.89 | **yes** | 4 |
| moon | surface | moon | 1.622 | standard_lunar | 0.99 | 0.37 | no | 3 |
| **shackleton_rim** | surface | moon | 1.622 | **high_illumination** | 0.99 | 0.56 | no | 9 |
| shackleton_crater | surface | moon | 1.622 | permanent_shadow | 0.99 | 0.00 | no | – |
| malapert_ridge | surface | moon | 1.622 | high_illumination | 0.99 | 0.00 | no | 26 |
| mare_tranquillitatis | surface | moon | 1.622 | standard_lunar | 0.99 | 0.00 | no | 36 |
| highland_basin (SPA) | surface | moon | 1.622 | standard_lunar | 0.99 | 0.28 | no | 41 |
| farside_relay | surface | moon | 1.622 | standard_lunar | 0.99 | 0.00 | no | 3 |
| llo_depot | orbital | moon | 0 | continuous_orbital | 0.99 | 0.00 | **yes** | 1 |
| lunar_gateway | orbital | earth | 0 | continuous_orbital | 0.989 | 1.02 | **yes** | – |
| geo_ring | orbital | earth | 0 | continuous_orbital | 0.989 | 1.02 | **yes** | – |
| leo_return | orbital | earth | 0 | continuous_orbital | 0.989 | 0.00 | **yes** | 1 |
| leo_freeflyer | orbital | earth | 0 | continuous_orbital | 0.989 | 1.02 | no | 4 |
| leo_equatorial | orbital | earth | 0 | continuous_orbital | 0.989 | 1.02 | **yes** | 3 |
| sso_polar | orbital | earth | 0 | continuous_orbital | 0.989 | 0.98 | **yes** | – |
| meo_ring | orbital | earth | 0 | continuous_orbital | 0.989 | 1.02 | **yes** | – |
| eml2_halo | orbital | earth | 0 | continuous_orbital | 0.99 | 1.02 | **yes** | – |
| eml4_shipyard | orbital | earth | 0 | continuous_orbital | 0.991 | 1.02 | **yes** | – |
| sel1_sentinel | orbital | earth | 0 | continuous_orbital | 0.979 | 1.04 | no | – |
| low_mars_orbit | orbital | mars | 0 | continuous_orbital | 1.485 | 0.00 | no | 1 |
| mars (Arcadia/Jezero) | surface | mars | 3.721 | continuous_orbital | 1.485 | 0.45 | no | – |
| mars_phobos | orbital | mars | 0.0057 | continuous_orbital | 1.485 | 0.45 | **yes** | 3 |
| mars_deimos | orbital | mars | 0.003 | continuous_orbital | 1.485 | 0.45 | no | – |
| jupiter_orbit | orbital | jupiter | 0 | continuous_orbital | 5.183 | 0.04 | **yes** | – |
| nea_apophis | asteroid | – | 0.0001 | continuous_orbital | 0.747 | 1.79 | no | – |
| nea_bennu | asteroid | – | 0.0001 | continuous_orbital | 0.931 | 1.15 | no | – |
| nea_ryugu | asteroid | – | 0.0001 | continuous_orbital | 1.415 | 0.50 | no | – |
| nea_eros | asteroid | – | 0.0059 | continuous_orbital | 1.687 | 0.35 | no | – |
| nea_itokawa | asteroid | – | 0.00009 | continuous_orbital | 0.963 | 1.08 | no | – |
| nea_kamooalewa | asteroid | – | 0.00005 | continuous_orbital | 1.106 | 0.82 | no | – |
| nea_didymos | asteroid | – | 0.00024 | continuous_orbital | 1.901 | 0.28 | no | – |
| nea_1986da | asteroid | – | 0.0012 | continuous_orbital | 4.455 | 0.05 | no | – |
| belt_vesta | asteroid | – | 0.25 | continuous_orbital | 2.498 | 0.16 | no | – |
| belt_ceres | asteroid | – | 0.28 | continuous_orbital | 2.603 | 0.15 | no | – |
| belt_pallas | asteroid | – | 0.20 | continuous_orbital | 2.526 | 0.16 | no | – |
| belt_psyche | asteroid | – | 0.14 | continuous_orbital | 2.974 | 0.11 | no | – |
| trojan_eurybates | asteroid | – | 0.018 | continuous_orbital | 5.588 | 0.03 | no | – |
| trojan_patroclus | asteroid | – | 0.024 | continuous_orbital | 4.494 | 0.05 | no | – |
| jupiter_io | asteroid | jupiter | 1.796 | continuous_orbital | 5.194 | 0.04 | no | – |
| jupiter_europa | asteroid | jupiter | 1.315 | continuous_orbital | 5.196 | 0.04 | no | – |
| jupiter_ganymede | asteroid | jupiter | 1.428 | continuous_orbital | 5.186 | 0.04 | no | – |
| jupiter_callisto | asteroid | jupiter | 1.235 | continuous_orbital | 5.205 | 0.04 | no | – |

Notes (MEASURED, catalog): `shackleton_crater` (PSR, lon 129.8) has flux 0 and 40 K sink. `malapert_ridge` and `mare_tranquillitatis` read flux 0 at this tick, but their light changes are 26 and 36 ticks out. `flux` is an instantaneous reading, not a mean (ESTIMATE; treat as snapshot). `leo_return` flux 0.00 is an eclipse snapshot. Lunar tick-average duty per PHYSICS §5: `~0.60` LLO, `~0.66` LMO; surface nights are real diurnal nights.

---

## 3. Mining chain: what the docs say

### 3.1 Deposits
- No public deposit data. Catalog `.nodes[]` has no deposit fields (MEASURED). `PROTOCOL_ICD §2`: "strictly zero deposits/quirks/rival dynamic sites."
- Deposits come from scanning and assaying. Site telemetry exposes `dep_<commodity>` for `regolith`, `water_ice`, `rare_earths`, `thorium_isotopes`, `pgms` (FLIGHT_VM_SPEC §3). Readable only by a bound `step_site` program at the site.
- The ICD sample `recon_geoscan` shows `rare_earths: 0.004` at a lunar cell, next to regolith 0.91. Illustrative only, not measured (PROTOCOL_ICD §5.4). If that is a mass fraction, it is far below what one extractor needs (§3.3).

### 3.2 Surveying
- `scan_surface_swathe` (ACTIONS_REF §4.5): needs `assembly_id`, `body_id`, `center_lat/lon`, optional `radius_deg` 2–25 (default 12). Runs a powered `sensor_suite` pass (7 kW draw, MEASURED module). Produces a 5×5 `GeoScanCell` grid.
- Scan output (`recon_geoscan`) is buffered and flushes only during a Tier-1 `high_gain_pass` (PROTOCOL_ICD §5.4). It is not in `/v1/company/telemetry`; persist from the stream.
- Assay (`assay_discovery`): `revealed_deposits` appears when a node's `survey_level` advances (PROTOCOL_ICD §5.5). Catalog `processes.physics.prospect_ticks_per_level = 6` (MEASURED). ESTIMATE: ~6 ticks per survey level.
- Our history: 306 `assay_discovery` packets, all Earth nodes, all `revealed_deposits: {}` (MEASURED, state.db). No off-Earth assay in history.
- Data rate for a Moon scan (ESTIMATE from Friis formula, PHYSICS §5): one 150 Mbps dish at r=0.99 AU gives ~390 kbps per Tier-1 pass. Floor 80 kbps. A 5×5 scan at this rate flushes within one pass.
- Open question: can `scan_surface_swathe` run from an orbit (e.g., `llo_depot`) and not just on the surface? ACTIONS_REF does not say. Test with a cheap scout.

### 3.3 Extraction
- `extractor` (MEASURED catalog): `extraction_rate_t` **2.4** per tick, power 28 kW, heat 22 kW, cargo 8 t, mass 2.5 t, $20,000.
- Routing: `set_policy` with `extract_target` (commodity string), `duty_cycle` 0–1.5, `recipe`, `priority` 1–5, `enabled` (ACTIONS_REF §4.5; FLIGHT_VM_SPEC §3).
- ESTIMATE: 2.4 t/tick is gross deposit throughput. Output RE per tick = 2.4 × grade. Grade is unknown until a scan.
- Cargo 8 t buffers 3.3 ticks at full rate. Pair with a processor (10 t) or site storage, or the extractor stalls.

### 3.4 Refining recipes (MEASURED, `catalog.recipes`)
| recipe | inputs | outputs | module | energy × | heat × | vibration | notes |
|---|---|---|---|---|---|---|---|
| `refine_rare_earths` | 1.6 rare_earths | **0.48 refined_rare** + 0.30 metals | processor | 1.30 | 1.40 | no | no CO2, no PGM deposit needed |
| `distill_xenon` | 1.2 RE + 0.08 thorium | 0.16 xenon + 0.80 metals | processor | 1.65 | 1.45 | no | not needed |
| `carbonyl_pgm_refining` | 0.6 RE + 2.4 regolith | 0.28 pgms + 1.15 metals | processor | 1.40 | 1.45 | no | needs metallic-asteroid Fe-Ni-PGM deposit |
| `zblan_optical_fiber` | 0.45 RR + 0.70 Si | 0.60 zblan_fiber | **shipyard_core** | 1.30 | 1.20 | **yes** | orbital shipyard only |
| `zero_g_biopharma` | 0.25 RR + 0.20 Si + 0.80 water_ice | 0.45 biopharma | **shipyard_core** | 1.40 | 1.15 | **yes** | orbital shipyard only |
| `zero_g_semiconductors` | 0.35 RR + 0.90 Si | 0.55 semis | shipyard_core | 1.35 | 1.25 | **yes** | orbital shipyard only |
| `fabricate_avionics` | 0.30 metals + 0.35 RR + 0.80 Si | 0.65 avionics | fabricator | 1.25 | 1.30 | no | |

- RR yield per RE: 0.48/1.6 = **0.30** t/t (MEASURED recipe ratio).
- Processor duty: `process_rate` 1.0 (MEASURED). **Units ambiguous** (UNVERIFIED): either 1.0 t of input/tick, or 1.0 recipe run/tick (= 1.6 t RE/tick). Under the t-input reading, 1 processor gives 0.30 RR/tick. Under the run reading, 0.48 RR/tick. Sizing below uses the conservative t-input reading (2 processors).
- Processor power: 64 kW × energy_mult 1.30 = **83.2 kW** draw per processor (ESTIMATE: recipe energy multiplier scales draw). Heat: 52 kW × 1.40 = **72.8 kW** (ESTIMATE, same logic).
- Recipes require no CO2 atmosphere. `refine_rare_earths` is not vibration-sensitive, so it can run on the lunar surface.

### 3.5 What one extractor + one processor yields
- Extractor: 2.4 t/tick deposit feed (MEASURED). Processor: 1.0 t RE/tick (t-input reading, UNVERIFIED).
- 1 extractor (grade g) + 1 processor: RR/tick = **min(2.4 g, 1.0) × 0.30**. At g ≥ 0.42 the processor is the bottleneck at 0.30 RR/tick.
- To reach 0.5 RR/tick you need **1.667 t RE/tick** processed (2 processors) and extracted: 2.4 g × N ≥ 1.667 → **N = ceil(1.667 / (2.4 g))**.

| grade g (RE fraction of feed) | extractors N | RR/tick |
|---|---|---|
| 0.69+ | 1 | 0.50 |
| 0.50 | 2 | 0.50 |
| 0.25 | 3 | 0.50 |
| 0.10 | 7 | 0.50 |
| 0.05 | 14 | 0.50 |
| 0.004 (ICD sample) | 174 | 0.50 (not viable) |

ESTIMATE. The grade is the single decisive number and no public source gives it.

---

## 4. Which node to mine: Shackleton Crater Rim

Ranking criteria: lighting (solar power without multi-week nights), reachability (plane change from the nearest hub), and known deposit info (none for any node).

- **Lighting:** `shackleton_rim` is `high_illumination`, flux 0.56, next light change in 9 ticks (MEASURED). Nearby `malapert_ridge` is also high_illumination but flux 0 now, with light change in 26 ticks. `mare_tranquillitatis` and the Far-side node are `standard_lunar` with 36 and 3 ticks. Only the rim combines high illumination with a non-zero flux right now.
- **Reachability:** `llo_depot` (polar, inc 89.2°, hub, MEASURED) is the lunar staging hub. Its plane matches the polar rim (lat -89.85) closely. A plane change from the depot to an equatorial site such as Mare Tranquillitatis (lat 8.5) costs dv_plane = 2·v·sin(|Δi|/2). With v_LLO = 1.634 km/s (PHYSICS §4 constants, `v_circ`), Δi ≈ 89° gives **~2.3 km/s** (ESTIMATE, formula MEASURED). The rim costs ~0 plane change.
- **Shackleton crater itself** is permanent shadow (flux 0, 40 K sink). Solar power does not work there. Use the rim for solar and scan the crater rim-to-floor only by orbit if that works.
- **Deposit:** none known. A scout scan is mandatory before committing mass to a mine.

Risk: the rim is near the south pole. A scout must confirm solar output and night duty. Scan first; mine second.

---

## 5. Minimal mine (≥ 0.5 t RR/tick) and orbital factory

All module figures MEASURED from catalog (mass, import_cost, power_draw, heat). Draw/heat at recipe multipliers are ESTIMATE.

### 5.1 Mine at `shackleton_rim` (assumes grade g ≥ 0.69; else add extractors per §3.5)
| qty | module | mass t | import $ | draw kW | heat kW | notes |
|---|---|---|---|---|---|---|
| 1 | frame_static | 4.0 | 18,000 | 2.0 | 2.0 | 12 slots, 24 t cargo |
| 1 | extractor | 2.5 | 20,000 | 28.0 | 22.0 | 2.4 t/tick feed; extract_target `rare_earths` |
| 2 | processor | 3.2 each | 27,000 each | 83.2 each (×1.3) | 72.8 each (×1.4) | process_rate 1.0; 10 t cargo |
| 4 | solar_array | 0.85 each | 15,000 each | +120 peak each | 4 each | flux-scaled (ESTIMATE): 120 × 0.56 ≈ 67 kW each at the rim |
| 1 | battery_bank | 2.0 | 16,000 | – | 2.0 | 850 kWh (≈ 0.5 tick of mine load) |
| 2 | radiator | 1.0 each | 9,000 each | 1.5 each | – | 180 kW reject cap each (ESTIMATE: ~130 kW each at T_bus 320 K, 250 K sink) |
| 1 | sensor_suite | 0.8 | 15,000 | 7.0 | 5.0 | scout/scan; keep for survey |
| | **total** | **21.1 t** | **$201,000** | **≈196 kW (mine) + 7 kW sensor** | **≈170 kW** | 11 slots of 12 |

- Mine power per tick: 196 kW × 8.64 h = **1.70 MWh/tick**. Heat rejected per tick: 1.47 MWh.
- Solar needed: 196 / 67 ≈ 2.9 arrays in full lunar sun. 4 arrays cover the margin (ESTIMATE).
- Night: the rim is high-illumination, so no 14-day night (MEASURED lighting mode). The battery covers ~12 h of shortfall (ESTIMATE).
- Site autonomy: `upload_site_autonomy` + `bind_site_autonomy` are **mandatory** for off-Earth mining (FLIGHT_VM_SPEC §1). Not priced in the catalog.
- Earth build: cash builds are restricted to Earth spaceports, scaled by `manufacturing_cost_mult` (ACTIONS_REF §4.4). Off-Earth builds need local fabrication plus BOM. Bootstrap: launch the mine as kits.
- Launch: a 21.1 t lunar payload is above the Starter Lifter (13.5 t to LEO, MEASURED from decisions.md F1). Needs a heavier stack (ESTIMATE). Not costed here.

Scout (step 1, before the mine): frame_static + sensor_suite + 1 solar_array + battery_bank ≈ 5.6 t, ≈ $48K. Purpose: scan the rim, read assay after ~6 ticks per survey level, and measure solar output and `dep_rare_earths`.

### 5.2 Orbital factory `zg_factory` (at `leo_return`; matches our existing zg_factory_lite)
| qty | module | mass t | import $ | draw kW | heat kW | notes |
|---|---|---|---|---|---|---|
| 1 | frame_orbital | 3.0 | 34,000 | 4.0 | 3.0 | 8 slots, 18 t prop |
| 1 | shipyard_core | 4.2 | 52,000 | 24.0 (×1.3 ≈ 31.2) | 22.0 (×1.2 ≈ 26.4) | fab_rate 1.0; `zblan_optical_fiber`, `zero_g_biopharma` need it |
| 1 | solar_array | 0.85 | 15,000 | +120 peak | 4.0 | LEO eclipse avg duty ~0.66 (PHYSICS §5) → ~79 kW avg; load ~37 kW |
| 1 | radiator | 1.0 | 9,000 | 1.5 | – | 180 kW reject cap; ~76 kW at 300 K, 255 K sink (ESTIMATE) |
| | **total** | **9.05 t** | **$110,000** | **~37 kW** | **~30 kW** | matches F5 "zg_factory_lite" 9.05 t |

- Storage: frame_orbital 50 kWh + shipyard_core 40 kWh cover LEO eclipse (~0.5 h dark, ~20 kWh) without a battery (ESTIMATE).
- Throughput: 1 shipyard_core → ~1 recipe run/tick (fab_rate 1.0, ESTIMATE). Per run: 0.45 RR → 0.60 zblan_fiber (MEASURED recipe). So 0.5 RR/tick feeds **1.1 runs/tick** = 1 shipyard + surplus, or 0.67 t zblan/tick.
- Feedstock per tick at 0.5 RR: 0.78 t silicon (Earth spot Si $1,800/t, MEASURED; cost to ship up).
- Value (gross, ESTIMATE): zblan at Earth index $175K/t → **$117K/tick** gross at 0.67 t/tick. Biopharma: 0.5 RR → 2 runs/tick → **0.9 t/tick × $241.8K = $218K/tick** gross, needs 1.6 t/tick water_ice and 0.4 t/tick Si, and 2 shipyard_cores (+$52K each).
- Demand headroom: zero_g_manufacturing saturation is 0.0 and demand_capacity 138 t (MEASURED). Our 0.67–0.9 t/tick is ~0.5–0.7% of capacity, so the price impact is small (ESTIMATE).
- Export: zero-g products must physically reenter to Earth for settlement (PHYSICS §5). Reentry needs a capsule; we flew a 5.9 t return capsule that lands ≤ 7 t cargo (decisions F5).

### 5.3 Logistics (open)
- RR moves Moon → leo_return (or llo_depot ↔ leo_return). Mass: 0.5 t/tick = 50 t per 100 ticks. Lunar ascent and transfer Δv were not computed here (ESTIMATE: multi-stage, several trips per 100 ticks).
- Option: place the factory at `llo_depot` to cut the RR haul, but then zblan must reenter from lunar orbit (higher Δv). Keep the factory at leo_return unless the haul is cheaper than the return.

---

## 6. Build on Earth vs vacuum-only (MEASURED from catalog and ACTIONS_REF)

- **Buildable on Earth (cash build at a spaceport):** frame_static, frame_mobile, frame_orbital, frame_launcher, extractor, processor, fabricator, shipyard_core (no vacuum flag in catalog; decisions F5 confirms "not vacuum-only, 4.2 t"), solar_array, battery_bank, radiator, sensor_suite, comms_relay, landing_pad, cargo_bay, propellant_tank, heatshield, thruster, heavy_booster, power_beamer, mass_driver, compute_cluster, solar_power_transmitter.
- **Vacuum-only:** frame_shipyard (auto-enforced, ACTIONS_REF §4.1), nuclear_core, ntp_thruster, ion_thruster. Also auto-vacuum at vehicle level for cargo > 80 t, solar > 300 m², radiator > 220 m², or any nuclear/electric stage.
- **Off-Earth builds** need `use_local_fabrication: true`, an operational fabricator or shipyard, and local BOM (ACTIONS_REF §4.4). Modules that need refined_rare in their own BOM: ion_thruster (1.4 t), mass_driver (0.65 t), compute_cluster (0.3 t), solar_power_transmitter (0.4 t) (MEASURED `fab_rare_t`).
- **Earth cost multiplier:** import_cost in the catalog is the base; Earth cash builds are scaled by the spaceport's `manufacturing_cost_mult` (0.84–1.25, MEASURED). Pick Kourou-class or Jiuquan-class pads per cost; spaceports are in `earth_spaceports[]`.

---

## 7. Unknowns that need a scout flight

1. Deposit grade of `rare_earths` at the rim (decides N extractors: 1 if ≥ 0.69).
2. Processor `process_rate` units (t-input vs runs). Decides 1 vs 2 processors.
3. Whether scan works from orbit (llo_depot). Would make the survey cheap.
4. Solar output vs flux at the rim (120 kW at flux 1.0 is catalog; rim scaling is ESTIMATE).
5. Radiator sink temperature at the rim (drives radiator count).
6. Launch to lunar surface: no vehicle priced here. A 21.1 t payload exceeds the Starter Lifter.

Recommendation to the orchestrator: fly the scout first (~5.6 t, ~$48K, frame_static + sensor_suite + solar + battery), scan the rim, and build the 21.1 t mine only if grade ≥ 0.69 or the extractor count per §3.5 is affordable. Then zg_factory_lite (9.05 t) already exists and can take 0.45 RR per run.

---

## Source list
- `/tmp/catalog.json`: nodes, modules, recipes, processes, spot_prices_by_hub, macro_economy, tick 4764.
- `/v1/market/orderbook` (tick 4761): 12 orders, 0 RR/RE/PGM/thorium sell orders.
- `/v1/market/macro` (tick 4761): rare_metals, zero_g_manufacturing saturation 0.0.
- `/v1/p2p/listings`: 97 listings. Refining listings at leo_return, llo_depot, leo_freeflyer (berths).
- `spacerace-docs/PHYSICS_SPEC.md` §4–6; `ACTIONS_REF.md` §4.4–4.5; `FLIGHT_VM_SPEC.md` §1–3; `PROTOCOL_ICD.md` §2, §5.4–5.5.
- `runtime/local/state.db` (read-only): `packets` table, 306 assay_discovery (all Earth, empty), 1 DM (untrusted).
- `resources/decisions.md` F1, F5 (zg_factory_lite, Starter Lifter 13.5 t, return capsule).
