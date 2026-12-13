#!/bin/bash
# Samples health + leaderboard 3 more times, 60 s apart (sample 1 taken separately).
OUT=/tmp/rivals_samples
for i in 2 3 4; do
  sleep 60
  curl -s --max-time 20 https://space-race.durableintel.com/v1/health > "$OUT/health_$i.json"
  curl -s --max-time 20 https://space-race.durableintel.com/v1/leaderboard > "$OUT/lb_$i.json"
  date -u +%s > "$OUT/ts_$i.txt"
done
echo done
