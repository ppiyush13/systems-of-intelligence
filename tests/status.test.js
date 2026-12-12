import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Store } from "../ground/ingestor/db.js";
import { startStatusServer } from "../ground/ingestor/status.js";

test("status server reports packet counts", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gs-status-"));
  const store = new Store(join(dir, "state.db"));
  store.insert({
    stream_epoch: "e1",
    seq: 1,
    kind: "telemetry_pulse",
    tick: 1,
    cash_usd: 4000000,
  });
  store.setCursor("e1", 1);

  const status = await startStatusServer({ port: 0, store, upstream: "mock" });
  const base = `http://127.0.0.1:${status.port}`;
  try {
    const health = await (await fetch(`${base}/health`)).json();
    assert.equal(health.ok, true);

    const body = await (await fetch(`${base}/status`)).json();
    assert.equal(body.telemetry, 1);
    assert.equal(body.last_seq, 1);
    assert.equal(body.last_tick, 1);
    assert.equal(body.upstream, "mock");
    assert.equal(body.cash_usd, 4000000);

    const recent = await (await fetch(`${base}/recent?kind=telemetry_pulse&limit=5`)).json();
    assert.equal(recent.count, 1);
    assert.equal(recent.packets[0].tick, 1);
  } finally {
    await status.close();
    store.close();
  }
});

test("status server reads cash and tick from live-shaped telemetry", async () => {
  const dir = mkdtempSync(join(tmpdir(), "gs-status-live-"));
  const store = new Store(join(dir, "state.db"));
  store.insert({
    stream_epoch: "e2",
    seq: 311,
    kind: "telemetry_pulse",
    tick: 260,
    data: { cash: 4000000, credit_debt: 0, tick: 260 },
  });
  store.setCursor("e2", 311);

  const status = await startStatusServer({ port: 0, store, upstream: "live" });
  const base = `http://127.0.0.1:${status.port}`;
  try {
    const body = await (await fetch(`${base}/status`)).json();
    assert.equal(body.cash_usd, 4000000);
    assert.equal(body.last_tick, 260);
    assert.equal(body.last_seq, 311);
  } finally {
    await status.close();
    store.close();
  }
});
