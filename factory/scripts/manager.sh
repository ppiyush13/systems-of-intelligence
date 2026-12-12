#!/usr/bin/env bash
# Create a manager session and record its id for the supervisor.
# Usage: manager.sh <name> ["start prompt"]
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
name=${1:?usage: manager.sh <name> [prompt]}
prompt=${2:-"Start. Render the board and report STATUS."}
mkdir -p "$ROOT/runtime/managers" "$ROOT/runtime/logs"

cd "$ROOT"
out=$(opencode run --agent manager --auto --format json "$prompt")
sid=$(printf '%s' "$out" | python3 -c 'import sys,json
raw=sys.stdin.read()
for line in raw.splitlines():
    try:
        d=json.loads(line)
    except Exception:
        continue
    if isinstance(d,dict):
        for k in ("sessionID","sessionId","id"):
            if k in d and str(d[k]).startswith("ses"):
                print(d[k]); raise SystemExit
' 2>/dev/null || true)

if [ -z "$sid" ]; then
  echo "could not parse session id; raw output:" >&2
  printf '%s\n' "$out" >&2
  exit 1
fi
echo "$sid" >"$ROOT/runtime/managers/$name.sid"
echo "manager $name -> $sid"
