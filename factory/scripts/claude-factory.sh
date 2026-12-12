#!/usr/bin/env bash
# Claude Code factory with no permission prompts.
# Starts the manager agent. Optional prompt, e.g.:
#   factory/scripts/claude-factory.sh "run factory"
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"
exec claude --permission-mode bypassPermissions --agent manager "$@"
