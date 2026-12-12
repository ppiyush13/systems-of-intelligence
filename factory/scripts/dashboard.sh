#!/usr/bin/env bash
# Start the read-only factory dashboard.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"
export DASHBOARD_PORT="${DASHBOARD_PORT:-8788}"
exec node factory/dashboard/server.js
