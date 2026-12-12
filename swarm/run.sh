#!/bin/sh
# Orchestrator launcher: one headless read-only worker per prompt. Workers cannot authenticate to the game API
# (token env removed, no keychain tool) and can only write reports; the orchestrator alone submits actions.
cd "$(dirname "$0")/.." || exit 1
for name in "$@"; do
  ( env -u SPACERACE_API_TOKEN claude -p "$(cat swarm/COMMON.md; echo; cat swarm/prompts/$name.md)" \
      --strict-mcp-config --max-turns 60 \
      --allowedTools "Read" "Grep" "Glob" "Write" "Bash(curl:*)" "Bash(jq:*)" "Bash(sqlite3:*)" "Bash(node:*)" "Bash(python3:*)" "Bash(sleep:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(mkdir:*)" \
      > swarm/logs/$name.log 2>&1; echo "exit $? $(date +%T)" >> swarm/logs/$name.log ) &
  echo "started $name pid $!"
done
wait
