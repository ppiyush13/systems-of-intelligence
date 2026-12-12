#!/usr/bin/env bash
# Start one manager session per comma-separated task list.
# Usage: factory/scripts/managers.sh "T3,T4" "R1,R2" "T2,V1"
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

if [ "$#" -eq 0 ]; then
  echo "usage: managers.sh \"T3,T4\" \"R1,R2\" \"T2,V1\"" >&2
  exit 2
fi

i=0
for tasks in "$@"; do
  i=$((i + 1))
  name="mgr$i"
  tmux kill-session -t "$name" 2>/dev/null || true
  tmux new-session -d -s "$name" -c "$ROOT"
  tmux send-keys -t "$name" "factory/scripts/claude-factory.sh \"run factory $tasks\"" C-m
  echo "$name -> $tasks"
done

echo
echo "attach:  tmux attach -t mgr1   (or mgr2, mgr3)"
echo "list:    tmux ls"
echo "dashboard: http://127.0.0.1:13000"
