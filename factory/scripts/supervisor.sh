#!/usr/bin/env bash
# Ticks every manager session listed in runtime/managers/*.sid.
# Start managers with: factory/scripts/manager.sh <name>
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
INTERVAL=${INTERVAL:-30}
MGR="$ROOT/runtime/managers"
mkdir -p "$MGR" "$ROOT/runtime/locks" "$ROOT/runtime/logs"

tick() {
  name=$1
  sid=$2
  lock="$ROOT/runtime/locks/$name.tick"
  mkdir "$lock" 2>/dev/null || return 0
  (
    cd "$ROOT" || exit 0
    opencode run --session "$sid" --agent manager --auto \
      "TICK: render the board, dispatch todo tasks, handle escalations. End with STATUS:" \
      >>"$ROOT/runtime/logs/$name.log" 2>&1
  )
  rmdir "$lock" 2>/dev/null || true
}

echo "factory supervisor: $MGR/*.sid every ${INTERVAL}s (Ctrl-C to stop)"
while [ ! -f "$ROOT/runtime/STOP" ]; do
  shopt -s nullglob
  for f in "$MGR"/*.sid; do
    name=$(basename "$f" .sid)
    sid=$(cat "$f")
    tick "$name" "$sid" &
  done
  wait
  sleep "$INTERVAL"
done
echo "supervisor stopped"
