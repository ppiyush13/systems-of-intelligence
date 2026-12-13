#!/bin/bash
# Public GETs only: /v1/health and /v1/leaderboard, 4 samples 60 s apart.
B=https://space-race.durableintel.com
D=/Users/piyush/projects/systems-of-intelligence/swarm/out/rivals_samples_t7609
for i in 1 2 3 4; do
  curl -s "$B/v1/health" > "$D/health_$i.json"
  curl -s "$B/v1/leaderboard" > "$D/leaderboard_$i.json"
  date +%s > "$D/time_$i.txt"
  [ $i -lt 4 ] && sleep 60
done
echo done > "$D/DONE"
