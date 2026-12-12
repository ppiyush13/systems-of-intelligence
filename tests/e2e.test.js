import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Store } from "../ground/ingestor/db.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitHealth(base, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/v1/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("mock server did not start");
}

function waitExit(child) {
  return new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code) => resolve(code));
  });
}

test("ingestor streams into sqlite", async (t) => {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ["tools/mock-server/main.js", "--port", String(port)], {
    cwd: root,
    stdio: "ignore",
  });
  t.after(() => server.kill("SIGTERM"));

  await waitHealth(base);

  const dir = mkdtempSync(join(tmpdir(), "gs-e2e-"));
  const db = join(dir, "state.db");
  const ingestor = spawn(
    process.execPath,
    [
      "ground/ingestor/main.js",
      "--url", base,
      "--token", "sr-mock",
      "--db", db,
      "--max-ticks", "3",
    ],
    { cwd: root, stdio: "pipe" },
  );
  const code = await waitExit(ingestor);
  assert.equal(code, 0);

  const store = new Store(db);
  try {
    assert.ok(store.count("telemetry_pulse") >= 3);
    assert.ok(store.lastSeq() >= 3);
  } finally {
    store.close();
  }
});
