#!/usr/bin/env bash
# Serialize merges to main. Usage: merge.sh <branch> ["acceptance command"]
# Blocks (up to 180s) for the lock; the acceptance command runs on the merged
# result and a failure aborts the merge. Never merge by hand if this fails.
set -euo pipefail

branch=${1:?usage: merge.sh <branch> ["acceptance command"]}
acceptance=${2:-}
ROOT=$(git rev-parse --show-toplevel)
LOCK="$ROOT/runtime/locks/main.lock"
mkdir -p "$(dirname "$LOCK")"

waited=0
while ! mkdir "$LOCK" 2>/dev/null; do
  sleep 2
  waited=$((waited + 2))
  if [ "$waited" -ge 180 ]; then
    echo "merge lock busy after ${waited}s. Retry later. Do NOT merge by hand." >&2
    exit 3
  fi
done
trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT

cd "$ROOT"
if ! git diff --cached --quiet; then
  echo "refusing merge: staged changes in the main worktree. Commit them first." >&2
  exit 4
fi
if ! git diff --quiet; then
  echo "refusing merge: uncommitted changes in the main worktree. Commit them first." >&2
  exit 4
fi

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
