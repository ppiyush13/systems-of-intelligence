# Status

Updated 2026-12-11. Read this first, then the `factory` skill, then `board.md`.

## What works

| Area | Where | State |
|---|---|---|
| Agent factory | `.ai/agents/`, `.ai/skills/factory/`, `factory/scripts/` | working; 3 levels, board, claims, merge lock |
| Board | `board/`, generated `board.md` | seeded with 9 event tasks |
| Ground segment | `ground/` | Node ESM; ingestor, astro, flight, control, strategy |
| Mock server | `tools/mock-server/` | REST + WS, tickets, cursor, actions, `/v1/admin/state` |
| Status surface | `ground/ingestor/status.js` | `/health`, `/status`, `/recent` |
| Local recorder | `factory/scripts/local-run.sh` | tmux + caffeinate + 5-minute backups |
| Cloud image | `.github/workflows/image.yml` → ACR | builds `linux/amd64` on push |
| Container App | `spacerace-ground` | created, ingress 8080, scaled to 0 |
| Tests | `tests/` | 25 passing |
| Claude Code agents | `.claude/agents/` | manager/orchestrator fable, worker haiku |

## Company

- Name: **Orbital Foundry** (`co-36918`)
- Home: **Baikonur Cosmodrome** (45.965, 63.305), corridor 35-95 deg
- Match server: `https://space-race.durableintel.com`
- Team token: macOS Keychain, service `spacerace-team`, account `Orbital Foundry`
- Match is **running** (tick ~325, 40 companies); 2.5 s per tick, 10,080 ticks.

## Live telemetry shape

`telemetry_pulse` is nested:

```json
{"seq":491,"tick":325,"kind":"telemetry_pulse",
 "data":{"cash":4000000,"home_weather":{"clearance":"scrub"},
         "assemblies":[...]}}
```

Read cash from `telemetry.data.cash`, weather from
`telemetry.data.home_weather.clearance`. The control loop currently reads
`telemetry.cash_usd` and is wrong until T5 fixes it.

## Quickstart status

- Step 1 register: done.
- Step 2 MCP + offline docs: done (`spacerace` connected; `spacerace-docs/`).
- Step 3 hardware/catalog: done (`resources/hardware.md`).
- Step 4 ground segment: done in Node (ingestor, RK4, flight, control).
- Step 5 fuel/HITL/launch: **done** — HITL passed, live orbit 164.7 x 249.2 km.

## Current orbit

- `asm_starter_lifter_1` at `leo_return`, fuel 23.35 t, health 0.99.
- Orbit 164.7 x 249.2 km, inc 51.6°, launched at azimuth 63.4.
- Cash **$3,885,820.84**; HITL + fuel spent ~$98k of $4M.
- Control loop stays **off** until the policy is reviewed against R3.

## Cloud

- App: `https://spacerace-ground.livelymeadow-0ea59549.westus3.azurecontainerapps.io`
- `/health`, `/status`, `/recent?kind=telemetry_pulse&limit=50`
- Registry: `srihack7d3210.azurecr.io`, image `spacerace-ground:latest`
- Environment: `spacerace-env`, resource group `hack-rg`, region `westus3`
- Build: push to `main`; ACR Tasks are blocked on the trial.

## Credentials

- Azure IDs and resource notes: `.azure/local-context.md` (gitignored).
- Initial team passwords: macOS Keychain, service `hackathon-azure`.
- Match URL/token/passcode: **not issued yet** (10:30 drop).
- Claude key and Durable token: **not issued yet**.
- Never commit tokens; `.gitignore` covers `runtime/` and `.azure/`.

## Local

```bash
SPACERACE_API_URL=... SPACERACE_API_TOKEN=... LIVE=1 factory/scripts/local-run.sh
tmux attach -t spacerace
factory/scripts/local-stop.sh
```

Local SQLite is authoritative. The cloud app is read-only. Only one control
loop posts actions.

## Model policy

- OpenCode: all layers `opencode-go/deepseek-v4.1-flash`.
- Claude Code: manager/orchestrator `fable`, worker `haiku`.
- Workers never run on Fable.

## Claude Code accounts

- Pro: `~/.claude` (plain `claude`).
- Hackathon credits: `~/.claude-console` (`claude-console` alias; factory wrapper uses it).
- Console org: Piyush's Individual Org, $500 promotional credit.

## Dashboard

- `factory/scripts/dashboard.sh` → http://127.0.0.1:13000
- Read-only: board, match, recorder, and live agent sessions.

## Approvals

- OpenCode: all actions allowed for this repo (`.opencode/opencode.json`).
- Claude Code: `factory/scripts/claude-factory.sh` runs with bypass mode.
- Guardrails stay: only `merge.sh` merges; workers never get `Agent`.

## Hard rules

- **D8**: no managed database; SQLite + `/recent`.
- **D9**: local recorder authoritative, cloud read-only.
- One orchestrator per task; new task = new orchestrator.
- Merges only through `factory/scripts/merge.sh`.
- No secrets in git or in chat.

## Smoke test

```bash
factory/scripts/smoke.sh start
factory/scripts/claude-factory.sh "run factory S1"
factory/scripts/smoke.sh clean
```

## Factory commands

- OpenCode: `/run-factory` (manager agent).
- Claude Code: `claude --agent manager`, then `/run-factory`.
- `run factory` = full board; `run factory T1,T2` = selected tasks.

## Next

1. Run `factory/scripts/claude-factory.sh "run factory"` on the full board.
2. Tomorrow: register company, set cloud env, scale to 1, verify `/status`.
2. Control policy: fuel, launch, sell (T5).
3. Porkchop planner (T3) and ascent alignment (T4).
4. Claude strategy layer and Durable workflows (blocked on keys).
5. Claude Code adapter and a factory dry-run.
