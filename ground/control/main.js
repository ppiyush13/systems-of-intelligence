import { readFileSync } from "node:fs";

import { run } from "./loop.js";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}
const flag = (name) => args.includes(name);

const dbPath = arg("--db", process.env.SPACERACE_DB ?? "runtime/state.db");
const base = arg("--url", process.env.SPACERACE_API_URL ?? "http://127.0.0.1:8787");
const token = arg("--token", process.env.SPACERACE_API_TOKEN ?? "sr-mock");
const intervalMs = Number(arg("--interval-ms", "1000"));
const configPath = arg("--config", null);
const config = configPath ? JSON.parse(readFileSync(configPath, "utf8")) : undefined;

const sent = await run({
  dbPath,
  base,
  token,
  live: flag("--live"),
  once: flag("--once"),
  intervalMs,
  config,
});
console.log(`[control] ${sent} actions`);
