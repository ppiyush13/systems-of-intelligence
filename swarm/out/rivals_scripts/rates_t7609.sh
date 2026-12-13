#!/bin/bash
# Reads leaderboard_N.json + health_N.json from rivals_samples_t7609/ and prints NEV rate per tick between samples.
D=/Users/piyush/projects/systems-of-intelligence/swarm/out/rivals_samples_t7609
cd "$D" || exit 1
for i in 1 2 3 4; do jq -c --argjson t "$(jq .tick health_$i.json)" '{t:$t, rows:[.leaderboard[] | {rank, id:.score.company_id, name:.score.name, nev:.score.net_economic_value, poe:.score.physical_off_earth_assets_value, boost:.score.booster_recovered_count, util:.score.utility_revenue, contracts:.score.contracts_completed, vac:.score.vacuum_shipyard_deployed}]}' leaderboard_$i.json > s$i.jsonl; done
jq -s -r '
  .[0].t as $t1 | (.[3].t) as $t4 |
  (map({key:(.t|tostring), value:(.rows|map({key:.id, value:.}) | from_entries)}) | from_entries) as $m |
  "ticks: " + (map(.t|tostring)|join(", ")),
  ( .[3].rows[] | select(.rank<=6 or .id=="co-36916" or .id=="co-36927" or .id=="co-36918") | . as $r |
    ($m["\(.t)"] // null) as $dummy |
    ($m | to_entries) as $e |
    [$r.rank, $r.id, $r.name, $r.nev, ((.nev // 0)), $r.poe, $r.boost, $r.util, $r.contracts, $r.vac] | @tsv)
' s1.jsonl s2.jsonl s3.jsonl s4.jsonl 2>/dev/null | head -5
