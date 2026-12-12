# Starting hardware and pad

Checked against live `/v1/company/whoami` and `/v1/catalog` at tick ~1167.

## Company

- Orbital Foundry (`co-36918`)
- Cash: **$3,996,471.48** (started $4,000,000; ~$3.5k consumed)
- Net economic value: **$4,155,742.60**
- Stream latest seq: 1448

## Home pad

- **Baikonur Cosmodrome**, 45.965 N, 63.305 E
- Corridor **35°–95°** azimuth
- Industrial: manufacturing **0.85×**, propellant **0.88×**
- Weather at check: **clear**, wind shear 6.5 m/s

## Starter vehicle

- Assembly `asm_starter_lifter_1`, blueprint `bp_starter_lifter_mk1`
- 13.5 t LEO class, delivered **dry**, empty tanks, blank VM
- Stage 1: methalox, 410 t
- Stage 2: hydrolox, 110 t
- Max Q: 54 kPa
- Full fuel order: **415 t LOX, 91 t LCH4, 16 t LH2**

## Earth prices and fuel cost

| Commodity | $/t |
|---|---|
| LOX | 140.40 |
| LCH4 | 330.00 |
| LH2 | 616.00 |
| RP-1 | 296.00 (not used by this rocket) |

Full load at list: **$98,152**. With Baikonur's 0.88 propellant multiplier:
about **$86,374**.

## Catalog

- 50 Earth spaceports, 27 modules, 18 commodities.
- `/v1/catalog` does **not** include blueprints; the starter masses come from
  the quickstart and flight VM docs.

## Step status

- Step 2 MCP: **connected** (`spacerace` HTTP MCP).
- Offline docs: `spacerace-docs/` (gitignored; contains a token).
- Step 3: this file.
- Step 5: **not done** — no fuel, no HITL run, no upload/bind, no launch.
