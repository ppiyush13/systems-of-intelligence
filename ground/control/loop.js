// Deterministic control loop. Reads the latest telemetry from your DB, decides,
// and (in live mode) posts the batch. The policy lives in policy.js.
import { randomUUID } from "node:crypto";

import { Store } from "../ingestor/db.js";
import { postActions } from "./client.js";
import { decide, normalize } from "./policy.js";

export { decide } from "./policy.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run({
  dbPath,
  base = "http://127.0.0.1:8787",
  token = "sr-mock",
  live = false,
  once = true,
  intervalMs = 1000,
  config,
  maxIterations = Infinity,
} = {}) {
  const store = new Store(dbPath);
  const memory = {};
  let lastTick = null;
  let sent = 0;
  try {
    for (let i = 0; i < maxIterations; i += 1) {
      const packet = await store.latest("telemetry_pulse");
      const tick = normalize(packet)?.tick ?? null;
      if (tick !== null && tick === lastTick) {
        console.log("[control] same tick", tick);
      } else {
        const actions = decide(packet, config, memory);
        if (tick !== null) lastTick = tick;
        if (actions.length) {
          if (live) {
            await postActions(base, token, actions, `ctl-${randomUUID()}`);
            console.log("[control] posted", actions.length, "actions");
          } else {
            console.log("[control] dry-run", JSON.stringify(actions));
          }
          sent += actions.length;
        } else {
          console.log("[control] no action");
        }
      }
      if (once) break;
      await sleep(intervalMs);
    }
  } finally {
    store.close();
  }
  return sent;
}
