#!/usr/bin/env bash
# Supervisor for auto-started factory managers.
# - reads the dashboard API
# - starts one tmux manager per pair of uncovered todo tasks
# - stops its own auto-mgr-* sessions once their tasks are done
# - never touches `spacerace` or user-owned terminal sessions
set -uo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
STATE_URL=${STATE_URL:-http://127.0.0.1:13000/api/state}
LOG="$ROOT/runtime/watch/supervisor.log"
mkdir -p "$ROOT/runtime/watch"

log() { printf '%s %s\n' "$(date +%H:%M:%S)" "$*" | tee -a "$LOG"; }

log "supervisor start"
while [ ! -f "$ROOT/runtime/STOP" ]; do
  state=$(curl -s --max-time 3 "$STATE_URL" 2>/dev/null || true)
  if [ -z "$state" ]; then
    log "dashboard offline; waiting"
    sleep 30
    continue
  fi

  todo=$(printf '%s' "$state" | jq -r '.board.todo[]?.id' 2>/dev/null | sort -u)
  covered=$(printf '%s' "$state" | jq -r '.managers[]?.orchestrators[]?.description' 2>/dev/null | grep -oE '(T|R|V)[0-9]+' | sort -u)
  done_ids=$(printf '%s' "$state" | jq -r '.board.done[]?.id' 2>/dev/null | sort -u)
  autos=$(tmux ls -F '#{session_name}' 2>/dev/null | grep '^auto-mgr-' || true)

  uncovered=""
  for id in $todo; do
    printf '%s\n' "$covered" | grep -qx "$id" && continue
    printf '%s\n' "$autos" | grep -q "$id" && continue
    uncovered="$uncovered $id"
  done
  uncovered=$(echo $uncovered)

  if [ -n "$uncovered" ]; then
    # shellcheck disable=SC2086
    set -- $uncovered
    while [ $# -gt 0 ]; do
      a=$1; shift
      b=""
      if [ $# -gt 0 ]; then b=$1; shift; fi
      tasks=$a
      [ -n "$b" ] && tasks="$a,$b"
      name="auto-mgr-$(echo "$tasks" | tr ',' '-')"
      if ! tmux has-session -t "$name" 2>/dev/null; then
        tmux new-session -d -s "$name" -c "$ROOT"
        tmux send-keys -t "$name" "factory/scripts/claude-factory.sh \"run factory $tasks\"" C-m
        log "started $name -> $tasks"
      fi
    done
  fi

  for s in $autos; do
    ids=$(echo "$s" | sed 's/^auto-mgr-//' | tr '-' ' ' | grep -oE '(T|R|V)[0-9]+')
    all_done=1
    for id in $ids; do
      printf '%s\n' "$done_ids" | grep -qx "$id" || all_done=0
    done
    if [ "$all_done" = "1" ]; then
      created=$(tmux display-message -p -t "$s" '#{session_created}' 2>/dev/null || echo 0)
      now=$(date +%s)
      if [ $((now - created)) -gt 300 ]; then
        tmux kill-session -t "$s" 2>/dev/null && log "stopped $s (tasks done)"
      fi
    fi
  done

  sleep 60
done
log "supervisor stop"
