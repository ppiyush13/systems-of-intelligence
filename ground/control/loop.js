// Deterministic control loop. Reads the latest telemetry from your DB, decides,
// and (in live mode) posts the batch. Default policy is conservative.
import { randomUUID } from "node:crypto";

import { Store } from "../ingestor/db.js";
import { postActions } from "./client.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function decide(telemetry) {
  if (!telemetry) return [];
  const cash = Number(telemetry.cash_usd ?? 0);
  if (cash < 500000) {
    return [{ kind: "set_policy", assembly_id: "asm_starter_lifter_1", enabled: false }];
  }
  return [];
}

export async function run({
  dbPath,
  base = "http://127.0.0.1:8787",
  token = "sr-mock",
  live = false,
  once = true,
  intervalMs = 1000,
} = {}) {
  const store = new Store(dbPath);
  let sent = 0;
  try {
    for (;;) {
      const telemetry = await store.latest("telemetry_pulse");
      const actions = decide(telemetry);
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
      if (once) break;
      await sleep(intervalMs);
    }
  } finally {
    await store.close();
  }
  return sent;
}
