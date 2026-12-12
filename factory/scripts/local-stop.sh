#!/usr/bin/env bash
set -euo pipefail
SESSION=${SESSION:-spacerace}
if tmux kill-session -t "$SESSION" 2>/dev/null; then
  echo "stopped $SESSION"
else
  echo "no session: $SESSION"
fi
