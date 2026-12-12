#!/bin/sh
# Standing read-only swarm: rivals -> ops -> strategist, one worker at a time, forever. The observer has its own 8-minute loop.
# Workers cannot authenticate to the game and only write reports under swarm/out/; the orchestrator alone issues commands.
cd "$(dirname "$0")/.." || exit 1
while true; do
  for w in rivals ops strategist; do
    echo "$(date +%T) start $w" >> swarm/logs/swarm-loop.out
    swarm/run.sh "$w" >> swarm/logs/swarm-loop.out 2>&1
    sleep 120
  done
done
