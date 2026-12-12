#!/usr/bin/env bash
# Launch a standalone Claude Code session on the Anthropic **Platform API**
# (pay-per-token Console key) — no factory agents, no hooks, no CLAUDE.md.
#
# Auth resolution (first match wins):
#   1. ANTHROPIC_API_KEY already exported in the environment
#   2. macOS Keychain generic password (service: $CLAUDE_KEYCHAIN_SERVICE)
#   3. Fallback: the Console profile login at $CLAUDE_CONFIG_DIR
#      (used only if no API key is found; prints a warning)
#
# Usage:
#   scripts/claude-platform.sh                      # interactive fable session
#   scripts/claude-platform.sh -p "say hi"          # one-shot
#   CLAUDE_MODEL=claude-fable-5-2 scripts/claude-platform.sh
#   scripts/claude-platform.sh --check              # print resolution, don't launch
#
# Env knobs:
#   CLAUDE_MODEL            default "fable" (resolves to claude-fable-5-2)
#   CLAUDE_CONFIG_DIR       default "$HOME/.claude-console"
#   CLAUDE_KEYCHAIN_SERVICE default "anthropic-api-key"
#   ANTHROPIC_BASE_URL      optional gateway override (default api.anthropic.com)
#   CLAUDE_BARE             "0" to disable --bare (default: on when a key exists)
set -euo pipefail

MODEL="${CLAUDE_MODEL:-fable}"
CONFIG_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude-console}"
KEYCHAIN_SERVICE="${CLAUDE_KEYCHAIN_SERVICE:-anthropic-api-key}"
CHECK=0
WITH_MCP=0
ARGS=()
for a in "$@"; do
  case "$a" in
    --check) CHECK=1 ;;
    --with-mcp) WITH_MCP=1 ;;
    *) ARGS+=("$a") ;;
  esac
done

command -v claude >/dev/null 2>&1 || { echo "error: 'claude' not on PATH" >&2; exit 127; }

# 1) API key from env, else Keychain.
KEY_SOURCE="none"
if [[ -n "${ANTHROPIC_API_KEY:-}" ]]; then
  KEY_SOURCE="env"
elif key=$(security find-generic-password -s "$KEYCHAIN_SERVICE" -w 2>/dev/null); then
  export ANTHROPIC_API_KEY="$key"
  KEY_SOURCE="keychain"
fi

# 2) Console profile (also holds a valid login if no key is present).
export CLAUDE_CONFIG_DIR="$CONFIG_DIR"

# 3) Optional gateway.
if [[ -n "${ANTHROPIC_BASE_URL:-}" ]]; then
  export ANTHROPIC_BASE_URL
fi

# Decide auth mode. --bare forces strict API-key auth and skips hooks/CLAUDE.md.
BARE=()
if [[ "$KEY_SOURCE" != "none" && "${CLAUDE_BARE:-1}" != "0" ]]; then
  BARE=(--bare)
fi

# Optional: load the spacerace MCP even in --bare mode.
MCP_NOTE=""
if [[ "$WITH_MCP" == "1" ]]; then
  if [[ "$CHECK" == "1" ]]; then
    BARE+=(--mcp-config "<runtime/mcp-spacerace.json>")
    MCP_NOTE=" · mcp=<generated at launch>"
  else
    SR_TOKEN="${SPACERACE_API_TOKEN:-}"
    if [[ -z "$SR_TOKEN" ]]; then
      SR_TOKEN=$(security find-generic-password -s spacerace-team -a "Orbital Foundry" -w 2>/dev/null || true)
    fi
    if [[ -z "$SR_TOKEN" ]]; then
      echo "error: --with-mcp needs SPACERACE_API_TOKEN or Keychain 'spacerace-team'/'Orbital Foundry'" >&2
      exit 1
    fi
    mkdir -p runtime
    MCP_FILE="runtime/mcp-spacerace.json"
    umask 077
    printf '{"mcpServers":{"spacerace":{"type":"http","url":"https://space-race.durableintel.com/mcp","headers":{"Authorization":"Bearer %s"}}}}' "$SR_TOKEN" > "$MCP_FILE"
    chmod 600 "$MCP_FILE"
    BARE+=(--mcp-config "$MCP_FILE")
    MCP_NOTE=" · mcp=$MCP_FILE"
  fi
fi

if [[ "$KEY_SOURCE" == "none" ]]; then
  echo "warning: no ANTHROPIC_API_KEY found (env or Keychain '$KEYCHAIN_SERVICE')." >&2
  echo "         falling back to the Console profile login at $CLAUDE_CONFIG_DIR." >&2
  echo "         to use the Platform API, export ANTHROPIC_API_KEY=sk-ant-..." >&2
fi

masked="none"
if [[ -n "${ANTHROPIC_API_KEY:-}" ]]; then
  masked="${ANTHROPIC_API_KEY:0:7}…${ANTHROPIC_API_KEY: -4}"
fi

echo "claude · model=$MODEL · auth=$KEY_SOURCE (${masked}) · config=$CLAUDE_CONFIG_DIR · bare=${#BARE[@]}${MCP_NOTE}" >&2

if [[ "$CHECK" == "1" ]]; then
  echo "check-only; would run: claude ${BARE[*]:-} --model $MODEL ${ARGS[*]:-}" >&2
  exit 0
fi

exec claude ${BARE[@]+"${BARE[@]}"} --model "$MODEL" ${ARGS[@]+"${ARGS[@]}"}
