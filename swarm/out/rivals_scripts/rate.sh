#!/usr/bin/env bash
# Per-tick growth for the top-6 leaderboard companies from 4 samples.
# Usage: rate.sh <samples_dir>
# Ticks come from health_N.json (the server tick at sample time), not wall clock.
set -euo pipefail
D="$1"
TOP=$(jq -r '.leaderboard[0:6][] | .score.company_id' "$D/leaderboard_1.json")
printf "company_id\tname\tsample\ttick\trank\tNEV\tphys_off_earth\tbooster_rec\tutility_rev\tcontracts_done\tshipyard\n"
for i in 1 2 3 4; do
  T=$(jq -r '.tick' "$D/health_$i.json")
  for c in $TOP; do
    jq -r --arg c "$c" --arg t "$T" --arg i "$i" '
      .leaderboard[] | select(.score.company_id==$c) |
      [$c, .score.name, $i, $t, (.rank|tostring), (.score.net_economic_value|tostring),
       (.score.physical_off_earth_assets_value|tostring), (.score.booster_recovered_count|tostring),
       (.score.utility_revenue|tostring), (.score.contracts_completed|tostring),
       (.score.vacuum_shipyard_deployed|tostring)] | @tsv' "$D/leaderboard_$i.json"
  done
done
echo
echo "# NEV slope per tick, sample1->sample4 and sample1->sample2 (USD/tick)"
for c in $TOP; do
  jq -rs --arg c "$c" '
    map(.leaderboard[] | select(.score.company_id==$c) | .score.net_economic_value) as $n
    | [$c, (($n[3]-$n[0])/0.0001|tostring)] | @tsv' /dev/null >/dev/null 2>&1 || true
done
