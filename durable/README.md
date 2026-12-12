# Durable mission observer

A **read-only** durable state machine that watches the launch pipeline and
records each mission's progress. It is the artifact for the "durable
intelligence" part of the scorecard: explicit states, packet-gated
transitions, checkpoint/resume, and zero duplicate orders.

It does **not** post game actions, spend money, or touch the running fable
session. It only reads `runtime/local/state.db` (read-only) and writes here.

## States
```
kit:       PACKED → DEPLOYED
assembly:  BUILT → FUELED → GNC_BOUND → ORBIT → DEPLOYED → OPERATING → SCRAPPED
```

Transitions fire only on verified stream packets:

| Packet | Transition |
|---|---|
| `action_receipt` "built …" | `BUILT` |
| `action_receipt` "packed payload kit …" | `PACKED` |
| `action_receipt` "refueled …" | `FUELED` |
| `action_receipt` "bound Ascent GNC …" | `GNC_BOUND` |
| `flight_playback` success → orbital node | `ORBIT` |
| `action_receipt` "deployed kit …" | `DEPLOYED` |
| `action_receipt` "scrapped …" | `SCRAPPED` |

## Files
- `observer.mjs` — the observer.
- `state.json` — checkpoint (cursor `last_seq`, per-entity stages, seen keys).
- `status.json` — compact summary for the dashboard/demo.
- `timeline.log` — one JSON line per transition.
- `observer.log` — pass log.

## Run
```bash
node durable/observer.mjs            # loop, 60s cadence
node durable/observer.mjs --once     # one pass
node durable/observer.mjs --status   # print checkpoint summary
OBSERVER_INTERVAL_MS=30000 node durable/observer.mjs
```

Background (current):
```bash
tmux attach -t durable-observer      # watch it
tmux kill-session -t durable-observer
```

## Durability properties
- **Checkpoint after every pass** (`state.json`), so a restart resumes at
  `last_seq` and replays only the gap.
- **Idempotent transitions** keyed by `seq:entity:stage` (`seen` set), so a
  replay never double-counts.
- **Forward-only stages**, so out-of-order packets cannot regress a mission.
- **Stream-reset detection**: if `max(seq) < last_seq`, the cursor resets.
