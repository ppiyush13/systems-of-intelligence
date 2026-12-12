#!/usr/bin/env bash
# Scale the ground segment up with the real match credentials.
# Usage: SPACERACE_API_URL=... SPACERACE_API_TOKEN=... factory/scripts/azure-deploy.sh
set -euo pipefail

RG=${RG:-hack-rg}
APP=${APP:-spacerace-ground}

: "${SPACERACE_API_URL:?set SPACERACE_API_URL}"
: "${SPACERACE_API_TOKEN:?set SPACERACE_API_TOKEN}"
: "${DATABASE_URL:?set DATABASE_URL}"

az containerapp secret set -g "$RG" -n "$APP" \
  --secrets spacerace-token="$SPACERACE_API_TOKEN" \
            database-url="$DATABASE_URL" --only-show-errors -o none

az containerapp ingress enable -g "$RG" -n "$APP" \
  --type external --target-port 8080 --transport http --only-show-errors -o none 2>/dev/null || true

az containerapp update -g "$RG" -n "$APP" \
  --set-env-vars "SPACERACE_API_URL=$SPACERACE_API_URL" \
                 "SPACERACE_API_TOKEN=secretref:spacerace-token" \
                 "DATABASE_URL=secretref:database-url" \
                 "SPACERACE_DB=/data/state.db" \
                 "STATUS_PORT=8080" \
  --min-replicas 1 --max-replicas 1 --only-show-errors -o none

FQDN=$(az containerapp show -g "$RG" -n "$APP" \
  --query properties.configuration.ingress.fqdn -o tsv)
echo "scaled to 1: https://$FQDN/status"
echo "logs: az containerapp logs show -g $RG -n $APP --tail 50"
