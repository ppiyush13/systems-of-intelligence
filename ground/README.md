# Ground segment (Node.js scaffolding)

The five pieces from the event brief, with a local mock server so the plumbing
can be tested before the match server exists.

```
ground/ingestor/   WebSocket -> SQLite (the tape recorder)
ground/astro/      Kepler propagation, launch azimuth, Hohmann transfer
ground/flight/     local RK4 twin + onboard Python-subset script
ground/control/    1 Hz decision loop (dry-run)
ground/strategy/   slow agent layer (placeholder)
tools/mock-server/ fake Space Race API for offline development
tools/lint-vm.js   heuristic check for onboard scripts
tests/             node:test suite
```

Node 22+ is required. Runtime dependencies are `ws` and `pg`. SQLite uses the
built-in `node:sqlite`; set `DATABASE_URL` to use PostgreSQL instead.

## Run

```bash
npm install

# terminal 1
npm run mock -- --port 8787

# terminal 2
npm run ingest -- --url http://127.0.0.1:8787 --token sr-mock \
  --db runtime/state.db --max-ticks 5

# inspect
node -e "import('./ground/ingestor/db.js').then(({Store})=>{const s=new Store('runtime/state.db');console.log('packets',s.count(),'telemetry',s.count('telemetry_pulse'));console.log(s.latest('telemetry_pulse'))})"

# lint an onboard script
npm run lint -- ground/flight/onboard/ascent.py step

# control (dry run, then live)
npm run control -- --db runtime/state.db
npm run control -- --db runtime/state.db --live --once

# authoritative local recorder: tmux + caffeinate + backups
SPACERACE_API_URL=... SPACERACE_API_TOKEN=... LIVE=1 factory/scripts/local-run.sh
factory/scripts/local-stop.sh

# status endpoint (served by the ingestor)
curl -s localhost:8080/status

# cloud storage (PostgreSQL instead of SQLite)
DATABASE_URL="postgres://user:pass@host:5432/db?sslmode=require" npm run ingest -- --max-ticks 5

# tests
npm test
```

## What is real and what is a stub

| Piece | Status |
|---|---|
| Mock REST + WebSocket, tickets, cursor, receipts | working |
| Ingestor: reconnect, cursor, idempotent SQLite | working |
| Kepler propagation, azimuth, Hohmann | working |
| RK4 vertical twin | working (1D, not the server's polar model) |
| Onboard ascent controller | prototype, lints clean |
| Lambert / porkchop | not implemented; add behind `astro/kepler.js` |
| Control loop | dry-run only; wire posting for live |
| Strategy layer | placeholder |

`ground/flight/onboard/ascent.py` stays Python on purpose: the sim's onboard VM
only accepts that Python subset. Everything that runs on your side is Node.
