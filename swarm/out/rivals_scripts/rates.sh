#!/bin/bash
# Per-tick NEV and off-Earth asset growth for chosen companies from the 4 leaderboard samples.
# usage: rates.sh <samples_dir>   (needs health_N.json and lb_N.json, N=1..4; jq required)
D="${1:?samples dir}"
IDS="co-36927 co-36918 co-44345 co-37699 co-38337 co-36908 co-36916 co-36931 co-37003"
for i in 1 2 3 4; do
  t=$(jq -r .tick "$D/health_$i.json")
  jq -r --arg i "$i" --arg t "$t" '.leaderboard[].score | [$i,$t,.company_id,.name,.net_economic_value,.physical_off_earth_assets_value] | @tsv' "$D/lb_$i.json"
done | awk -F'\t' -v ids="$IDS" '
  { tick[$1]=$2; name[$3]=$4; nev[$1,$3]=$5; poe[$1,$3]=$6 }
  END {
    n=split(ids, L, " ");
    printf "%-10s %-22s %12s %10s %10s %10s %10s %10s\n","id","name","NEV_s1","s1-s2","s2-s3","s3-s4","s1-s4","POE s1-s4";
    for (k=1;k<=n;k++){ id=L[k];
      printf "%-10s %-22s %12.0f", id, name[id], nev[1,id];
      for (i=1;i<4;i++) printf " %10.0f", (nev[i+1,id]-nev[i,id])/(tick[i+1]-tick[i]);
      printf " %10.0f %10.0f\n", (nev[4,id]-nev[1,id])/(tick[4]-tick[1]), (poe[4,id]-poe[1,id])/(tick[4]-tick[1]);
    }
  }'
