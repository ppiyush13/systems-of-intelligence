import { ingest } from "./client.js";
import { Store } from "./db.js";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}

const url = arg("--url", process.env.SPACERACE_API_URL ?? "http://127.0.0.1:8787");
const token = arg("--token", process.env.SPACERACE_API_TOKEN ?? "sr-mock");
const db = arg("--db", process.env.SPACERACE_DB ?? "runtime/state.db");
const maxTicks = Number(arg("--max-ticks", "0")) || null;

const store = new Store(db);
console.log(`[ingestor] ${url} -> ${db}`);

try {
  const ticks = await ingest(url, token, store, { maxTicks });
  console.log(`[ingestor] stopped after ${ticks} ticks, ${store.count()} packets`);
} finally {
  store.close();
}
