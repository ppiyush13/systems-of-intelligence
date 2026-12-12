import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { run } from "../ground/control/loop.js";
import { Store } from "../ground/ingestor/db.js";
import { createServer } from "../tools/mock-server/server.js";

test("live control loop posts an action", async (t) => {
  const app = createServer({ port: 0 });
  await app.listen();
  const port = app.server.address().port;
  const base = `http://127.0.0.1:${port}`;
  t.after(() => app.close());

  const dir = mkdtempSync(join(tmpdir(), "gs-control-"));
  const dbPath = join(dir, "state.db");
  const store = new Store(dbPath);
  store.insert({
    stream_epoch: "e1",
    seq: 1,
    kind: "telemetry_pulse",
    tick: 1,
    cash_usd: 100000,
  });
  store.close();

  const sent = await run({ dbPath, base, token: "sr-mock", live: true, once: true });
  assert.equal(sent, 1);

  const admin = await (await fetch(`${base}/v1/admin/state`)).json();
  assert.equal(admin.actions.length, 1);
  assert.equal(admin.actions[0].kind, "set_policy");
});
