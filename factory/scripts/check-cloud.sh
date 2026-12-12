#!/usr/bin/env bash
# Acceptance check: the cloud status endpoint is healthy.
set -euo pipefail
FQDN=${FQDN:-spacerace-ground.livelymeadow-0ea59549.westus3.azurecontainerapps.io}
BODY=$(curl -fsS --max-time 30 "https://$FQDN/health")
printf '%s' "$BODY" | grep -q '"ok":true'
echo "cloud health ok: $FQDN"
