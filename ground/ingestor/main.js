import { ingest } from "./client.js";
import { startStatusServer } from "./status.js";
import { createStore } from "./store.js";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}

const url = arg("--url", process.env.SPACERACE_API_URL ?? "http://127.0.0.1:8787");
const token = arg("--token", process.env.SPACERACE_API_TOKEN ?? "sr-mock");
const db = arg("--db", process.env.SPACERACE_DB ?? "runtime/state.db");
const maxTicks = Number(arg("--max-ticks", "0")) || null;
const statusPort = Number(arg("--status-port", process.env.STATUS_PORT ?? "8080"));

const store = await createStore({ dbPath: db });
const startedAt = Date.now();
let status = null;
try {
  status = await startStatusServer({
    port: statusPort,
    store,
    upstream: new URL(url).host,
    startedAt,
  });
  console.log(`[ingestor] status on :${status.port}`);
} catch (err) {
  console.error(`[ingestor] status server disabled: ${err.message}`);
}

console.log(`[ingestor] ${url} -> ${process.env.DATABASE_URL ? "postgres" : db}`);

try {
  const ticks = await ingest(url, token, store, { maxTicks });
  console.log(`[ingestor] stopped after ${ticks} ticks, ${await store.count()} packets`);
} finally {
  if (status) await status.close();
  await store.close();
}
