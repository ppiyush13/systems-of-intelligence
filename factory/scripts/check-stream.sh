#!/usr/bin/env bash
# Acceptance check: the local recorder has packets.
set -euo pipefail
PORT=${1:-8081}
BODY=$(curl -fsS "http://127.0.0.1:$PORT/status")
printf '%s' "$BODY" | node -e '
let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
  const j = JSON.parse(raw);
  if (!(j.packets > 0)) {
    console.error("no packets recorded");
    process.exit(1);
  }
  console.log("packets", j.packets, "last_tick", j.last_tick);
});
'
