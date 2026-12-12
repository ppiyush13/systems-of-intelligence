#!/usr/bin/env node
// Ops CLI for one-off moves. Token comes from env or macOS Keychain; never printed.
//   sr.mjs get /v1/health
//   sr.mjs actions <file.json|-> <idempotency_key>      (file = JSON array of actions)
//   sr.mjs flight <file.json>     (test-stand body; "script_file"/"booster_script_file" inlined)
//   sr.mjs autonomy <file.json>   ("code_file" inlined)
//   sr.mjs receipts [sinceSeq]    (action receipts + events from local state.db)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

const base = (process.env.SPACERACE_API_URL ?? "https://space-race.durableintel.com").replace(/\/+$/, "");
function token() {
  if (process.env.SPACERACE_API_TOKEN) return process.env.SPACERACE_API_TOKEN;
  return execFileSync("security", ["find-generic-password", "-s", "spacerace-team", "-a", "Orbital Foundry", "-w"]).toString().trim();
}
const H = () => ({ authorization: `Bearer ${token()}`, "content-type": "application/json", "x-spacerace-source": "daemon" });
const [cmd, a1, a2] = process.argv.slice(2);
const readJson = (f) => JSON.parse(f === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(f, "utf8"));
const trim = (o) => JSON.stringify(o, (k, v) => (["telemetry", "trace"].includes(k) && Array.isArray(v) ? `[${v.length} rows]` : v));

if (cmd === "get") {
  const r = await fetch(base + a1, { headers: H() });
  console.log(r.status, (await r.text()).slice(0, Number(a2 ?? 6000)));
} else if (cmd === "actions") {
  if (!a2) throw new Error("idempotency key required");
  const r = await fetch(base + "/v1/company/actions", { method: "POST", headers: H(), body: JSON.stringify({ idempotency_key: a2, actions: readJson(a1) }) });
  console.log(r.status, (await r.text()).slice(0, 2000));
} else if (cmd === "flight" || cmd === "autonomy") {
  const body = readJson(a1);
  for (const [k, dst] of [["script_file", "script"], ["booster_script_file", "booster_script"], ["code_file", "code"]]) {
    if (body[k]) { body[dst] = fs.readFileSync(body[k], "utf8"); delete body[k]; }
  }
  const r = await fetch(`${base}/v1/company/test-stand/${cmd}`, { method: "POST", headers: H(), body: JSON.stringify(body) });
  const txt = await r.text();
  let out = txt;
  try { const j = JSON.parse(txt); fs.writeFileSync(`runtime/ops/stand-${cmd}-${Date.now()}.json`, txt); out = trim(j); } catch {}
  console.log(r.status, out.slice(0, 5000));
} else if (cmd === "receipts") {
  const db = new DatabaseSync("runtime/local/state.db", { readOnly: true });
  const rows = db.prepare("select seq,tick,kind,payload from packets where kind in ('action_receipt','event','order_fill','dm_received','command_queued') and seq > ? order by seq").all(Number(a1 ?? 0));
  for (const r of rows) { const d = JSON.parse(r.payload).data; console.log(r.seq, r.tick, r.kind, (d.ok === undefined ? "" : d.ok ? "OK" : "FAIL"), d.summary ?? d.message ?? JSON.stringify(d).slice(0, 300)); }
} else {
  console.log("usage: get|actions|flight|autonomy|receipts");
}
