#!/usr/bin/env bash
# Claude Code factory with no permission prompts.
# Starts the manager agent. Examples:
#   factory/scripts/claude-factory.sh "run factory"       # S1 smoke only
#   factory/scripts/claude-factory.sh "run factory all"   # every todo task
#   factory/scripts/claude-factory.sh "run factory T1,T2" # selected tasks
# With no prompt, opens the interactive manager.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"
exec claude --permission-mode bypassPermissions --agent manager "$@"
