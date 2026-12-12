#!/usr/bin/env bash
# Start the local recorder in tmux: ingestor + caffeinate + periodic backups.
# Usage: SPACERACE_API_URL=... SPACERACE_API_TOKEN=... [LIVE=1] factory/scripts/local-run.sh
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
SESSION=${SESSION:-spacerace}
DB=${SPACERACE_DB:-$ROOT/runtime/local/state.db}
STATUS_PORT=${STATUS_PORT:-8081}
BACKUP_DIR=${BACKUP_DIR:-$ROOT/runtime/local/backups}
LIVE=${LIVE:-0}
ENV_FILE=$ROOT/runtime/local/env

: "${SPACERACE_API_URL:?set SPACERACE_API_URL}"
: "${SPACERACE_API_TOKEN:?set SPACERACE_API_TOKEN}"

mkdir -p "$ROOT/runtime/local" "$BACKUP_DIR"
umask 077
{
  printf 'export SPACERACE_API_URL=%q\n' "$SPACERACE_API_URL"
  printf 'export SPACERACE_API_TOKEN=%q\n' "$SPACERACE_API_TOKEN"
  printf 'export SPACERACE_DB=%q\n' "$DB"
  printf 'export STATUS_PORT=%q\n' "$STATUS_PORT"
} >"$ENV_FILE"

if tmux has-session -t "$SESSION" 2>/dev/null; then
  echo "session $SESSION already exists"
  echo "attach: tmux attach -t $SESSION"
  exit 1
fi

tmux new-session -d -s "$SESSION" -n ingest -c "$ROOT"
tmux send-keys -t "$SESSION:ingest" \
  "set -a; . '$ENV_FILE'; set +a; caffeinate -dimsu node ground/ingestor/main.js --db '$DB' --status-port '$STATUS_PORT'" C-m

if [ "$LIVE" = "1" ]; then
  tmux new-window -t "$SESSION" -n control -c "$ROOT"
  tmux send-keys -t "$SESSION:control" \
    "set -a; . '$ENV_FILE'; set +a; sleep 3; node ground/control/main.js --live --db '$DB'" C-m
fi

tmux new-window -t "$SESSION" -n backup -c "$ROOT"
tmux send-keys -t "$SESSION:backup" \
  "set -a; . '$ENV_FILE'; set +a; sleep 10; while true; do node ground/ingestor/backup.js '$DB' '$BACKUP_DIR' 48; sleep 300; done" C-m

echo "started tmux session: $SESSION"
echo "attach:  tmux attach -t $SESSION"
echo "status:  http://127.0.0.1:$STATUS_PORT/status"
if [ "$LIVE" = "1" ]; then
  echo "control: live (one loop only; keep the cloud app read-only)"
else
  echo "control: disabled (set LIVE=1 to enable)"
fi
