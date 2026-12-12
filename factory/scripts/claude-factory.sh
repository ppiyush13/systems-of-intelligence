#!/usr/bin/env bash
# Claude Code factory with no permission prompts, using the Console profile
# that holds the hackathon API credits.
# Examples:
#   factory/scripts/claude-factory.sh "run factory"
#   factory/scripts/claude-factory.sh "run factory T1,T2"
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT"
export CLAUDE_CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude-console}"
exec claude --permission-mode bypassPermissions --agent manager "$@"
