#!/usr/bin/env bash
# Scale the ground segment to zero to stop spending credit.
set -euo pipefail
RG=${RG:-hack-rg}
APP=${APP:-spacerace-ground}
az containerapp update -g "$RG" -n "$APP" \
  --min-replicas 0 --max-replicas 1 --only-show-errors -o none
echo "scaled to 0"
