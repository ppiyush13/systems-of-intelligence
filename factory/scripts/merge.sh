#!/usr/bin/env bash
# Serialize merges to main. Usage: merge.sh <branch> ["acceptance command"]
# - blocks up to 180s for the lock
# - auto-commits pending board/resources/decisions edits (orchestrators write these)
# - runs acceptance on the merged result and aborts on failure
# Never merge by hand if this fails.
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

# Nothing may be staged when we start.
if ! git diff --cached --quiet; then
  echo "refusing merge: staged changes. Unstage or commit them first." >&2
  exit 4
fi

# Orchestrators update the board before merging. Absorb only those paths.
changed=$(
  { git diff --name-only; git ls-files --others --exclude-standard; } | sort -u
)
if [ -n "$changed" ]; then
  bad=0
  for p in $changed; do
    case "$p" in
      board/*|board.md|resources/*|decisions.md) ;;
      *) bad=1 ;;
    esac
  done
  if [ "$bad" -ne 0 ]; then
    echo "refusing merge: uncommitted changes outside board/resources/decisions." >&2
    printf '%s\n' "$changed" >&2
    exit 4
  fi
  git add board board.md resources decisions.md 2>/dev/null || true
  if ! git diff --cached --quiet; then
    git commit -m "chore: board before merge" >/dev/null
  fi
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
git branch -d "$branch" >/dev/null 2>&1 || true
git worktree prune >/dev/null 2>&1 || true
echo "merged $branch into main"
