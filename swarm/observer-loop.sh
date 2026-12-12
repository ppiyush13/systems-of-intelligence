#!/bin/sh
# Standing observer: one read-only headless worker every 8 minutes; the orchestrator reads swarm/out/observer.md.
cd "$(dirname "$0")/.." || exit 1
while true; do
  swarm/run.sh observer >> swarm/logs/observer-loop.out 2>&1
  sleep 480
done
