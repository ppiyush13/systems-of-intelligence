# Ground segment (scaffolding)

The five pieces from the event brief, with a local mock server so the plumbing
can be tested before the match server exists.

```
ground/ingestor/   WebSocket -> SQLite (the tape recorder)
ground/astro/      Kepler propagation, launch azimuth, Hohmann transfer
ground/flight/     local RK4 twin + Python-subset ascent controller
ground/control/    1 Hz decision loop (dry-run by default)
ground/strategy/   slow agent layer (placeholder)
tools/mock_server/ fake Space Race API for offline development
tools/lint_vm.py   reject onboard scripts the VM will not accept
```

## Run

```bash
uv sync

# terminal 1
uv run python -m tools.mock_server --port 8787

# terminal 2
uv run python -m ground.ingestor --url http://127.0.0.1:8787 --token sr-mock \
  --db runtime/state.db --max-ticks 5

# inspect
uv run python - <<'PY'
from ground.ingestor.db import Store
s = Store("runtime/state.db")
print("packets:", s.count(), "telemetry:", s.count("telemetry_pulse"))
print(s.latest("telemetry_pulse"))
PY

# lint an onboard script
uv run python tools/lint_vm.py ground/flight/ascent.py step

# tests
uv run pytest -q
```

## What is real and what is a stub

| Piece | Status |
|---|---|
| Mock REST + WebSocket, tickets, cursor, receipts | working |
| Ingestor: reconnect, cursor, idempotent SQLite | working |
| Kepler propagation, azimuth, Hohmann | working |
| RK4 vertical twin | working (1D, not the server's polar model) |
| Ascent controller | prototype, lints clean |
| Lambert / porkchop | not implemented; add behind `astro/kepler.py` |
| Control loop | dry-run only; wire `POST /v1/company/actions` for live |
| Strategy layer | placeholder |
