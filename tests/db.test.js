import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Store } from "../ground/ingestor/db.js";

test("insert is idempotent and cursor tracks", () => {
  const dir = mkdtempSync(join(tmpdir(), "gs-db-"));
  const store = new Store(join(dir, "state.db"));
  const packet = {
    stream_epoch: "e1",
    seq: 1,
    kind: "telemetry_pulse",
    tick: 1,
    cash_usd: 4000000,
  };

  assert.equal(store.insert(packet), true);
  assert.equal(store.insert(packet), false);
  assert.equal(store.count(), 1);
  assert.equal(store.count("telemetry_pulse"), 1);

  store.setCursor("e1", 1);
  assert.equal(store.lastSeq(), 1);
  assert.equal(store.latest("telemetry_pulse").tick, 1);
  store.close();
});
