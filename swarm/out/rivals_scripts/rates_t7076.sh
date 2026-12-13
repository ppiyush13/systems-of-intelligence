#!/bin/bash
D="${1:?dir}"
IDS="co-36927 co-36918 co-44345 co-37699 co-38337 co-36908 co-36916 co-36931"
for i in 1 2 3 4; do
  t=$(jq -r .tick "$D/health_$i.json")
  jq -r --arg i "$i" --arg t "$t" '.leaderboard[] | .score | [$i,$t,.company_id,.name,.net_economic_value,.physical_off_earth_assets_value,.booster_recovered_count,.utility_revenue,.contracts_completed,.vacuum_shipyard_deployed] | @tsv' "$D/lb_$i.json"
done | awk -F'\t' -v ids="$IDS" '
  { tick[$1]=$2; name[$3]=$4; nev[$1,$3]=$5; poe[$1,$3]=$6; rank[$3]=0; boost[$3]=$7; util[$3]=$8; con[$3]=$9; ship[$3]=$10 }
  END {
    n=split(ids,L," ");
    for(k=1;k<=n;k++){id=L[k];
      printf "%s %-18s NEV s1=%.0f s4=%.0f | per-interval/tick: %.0f %.0f %.0f | s1->s4: %.0f | POE/tick %.0f | boost=%s util=%s contracts=%s ship=%s\n", id,name[id],nev[1,id],nev[4,id],
        (nev[2,id]-nev[1,id])/(tick[2]-tick[1]),(nev[3,id]-nev[2,id])/(tick[3]-tick[2]),(nev[4,id]-nev[3,id])/(tick[4]-tick[3]),
        (nev[4,id]-nev[1,id])/(tick[4]-tick[1]),(poe[4,id]-poe[1,id])/(tick[4]-tick[1]),boost[id],util[id],con[id],ship[id]}
  }'
echo "--- top6 by rank in sample 4"
jq -r '.leaderboard[0:6][] | "\(.rank) \(.score.company_id) \(.score.name) \(.score.net_economic_value)"' lb_4.json
echo "--- Team Kevin rank, all samples"
for i in 1 2 3 4; do jq -r --arg i $i '.leaderboard | to_entries[] | select(.value.score.company_id=="co-36916") | "s\($i) rank=\(.key+1) nev=\(.value.score.net_economic_value)"' lb_$i.json; done
