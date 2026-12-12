// Deterministic 1 Hz control loop (scaffolding). Reads the latest telemetry
// from your own database and returns actions. Default policy: observe only.
import { Store } from "../ingestor/db.js";

export function decide(telemetry) {
  if (!telemetry) return [];
  const cash = Number(telemetry.cash_usd ?? 0);
  if (cash < 500000) {
    return [{ kind: "set_policy", assembly_id: "asm_starter_lifter_1", enabled: false }];
  }
  return [];
}

export function runOnce(dbPath) {
  const store = new Store(dbPath);
  try {
    return decide(store.latest("telemetry_pulse"));
  } finally {
    store.close();
  }
}
