#!/usr/bin/env bash
# Repeatable factory smoke test.
#   factory/scripts/smoke.sh start   # put S1 on the board
#   ... run: factory/scripts/claude-factory.sh "run factory S1"
#   factory/scripts/smoke.sh clean   # remove S1, doc, worktrees, branches
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"

cmd=${1:-start}

case "$cmd" in
  start)
    if [ -f board/todo/S1.md ] || [ -f board/done/S1.md ] || [ -f board/in-progress/S1.md ]; then
      echo "S1 already exists on the board" >&2
      exit 1
    fi
    cp factory/templates/smoke-task.md board/todo/S1.md
    factory/scripts/board.sh render >/dev/null
    echo "S1 on the board."
    echo "run:   factory/scripts/claude-factory.sh \"run factory S1\""
    echo "clean: factory/scripts/smoke.sh clean"
    ;;
  clean)
    rm -f board/todo/S1.md board/in-progress/S1.md board/in-review/S1.md \
          board/blocked/S1.md board/done/S1.md docs/factory-smoke.md
    for wt in worktrees/S1 runtime/worktrees/S1; do
      [ -d "$wt" ] && git worktree remove --force "$wt" 2>/dev/null || true
    done
    git worktree prune
    for b in $(git branch --list 'w/S1*' 'task/S1' --format='%(refname:short)'); do
      git branch -D "$b" >/dev/null 2>&1 || true
    done
    factory/scripts/board.sh render >/dev/null
    echo "smoke artifacts removed"
    ;;
  *)
    echo "usage: smoke.sh {start|clean}" >&2
    exit 2
    ;;
esac
