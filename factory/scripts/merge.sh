#!/usr/bin/env bash
# Serialize merges to main. Usage: merge.sh <branch> ["acceptance command"]
# The acceptance command runs on the merged result; a failure aborts the merge.
set -euo pipefail

branch=${1:?usage: merge.sh <branch> ["acceptance command"]}
acceptance=${2:-}
ROOT=$(git rev-parse --show-toplevel)
LOCK="$ROOT/runtime/locks/main.lock"
mkdir -p "$(dirname "$LOCK")"

if ! mkdir "$LOCK" 2>/dev/null; then
  echo "merge lock busy: another orchestrator is merging" >&2
  exit 3
fi
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT

cd "$ROOT"
current=$(git rev-parse --abbrev-ref HEAD)
if [ "$current" != "main" ]; then
  git checkout main
fi

git pull --rebase --autostash >/dev/null 2>&1 || true

if ! git merge --no-ff --no-commit "$branch"; then
  git merge --abort >/dev/null 2>&1 || true
  echo "merge conflict: $branch" >&2
  exit 2
fi

if [ -n "$acceptance" ]; then
  if ! bash -c "$acceptance"; then
    git merge --abort >/dev/null 2>&1 || true
    echo "acceptance failed, merge aborted: $branch" >&2
    exit 1
  fi
fi

git commit -m "merge $branch" >/dev/null
echo "merged $branch into main"
