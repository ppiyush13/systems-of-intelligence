#!/usr/bin/env node
// Supervisor view: checks every 10 s, prints a line every minute and immediately on anything abnormal.
// usage: watch.mjs <minutes>
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
const mins = Number(process.argv[2] ?? 9);
const db = new DatabaseSync("runtime/local/state.db", { readOnly: true });
let lastSeq = db.prepare("select max(seq) m from packets").get().m, n = 0, lastTick = 0;
const end = Date.now() + mins * 60000;
while (Date.now() < end) {
  const st = JSON.parse(fs.readFileSync("runtime/ops/fleet-status.json", "utf8"));
  const rows = db.prepare("select seq,tick,payload from packets where seq>? and kind in ('action_receipt','event','dm_received') order by seq").all(lastSeq);
  for (const r of rows) {
    lastSeq = r.seq; const d = JSON.parse(r.payload).data; const s = d.summary ?? d.message ?? JSON.stringify(d);
    if (d.ok === false || /RUNAWAY|KESSLER|strike|RUD|wreck|below 40%|SCRUB|dm|body/i.test(s) && !/Conjunction avoided/.test(s)) console.log(`! t${r.tick} ${d.ok === false ? "FAIL " : ""}${s.slice(0, 200)}`);
  }
  const stale = st.tick === lastTick && n % 6 === 5;
  if (n % 6 === 0 || st.minHealth < 0.8 || st.maxTemp > 350) console.log(`t${st.tick} cash ${Math.round(st.cash / 1000)}K debt ${Math.round(st.debt / 1000)}K sats ${st.sats} minH ${st.minHealth} maxT ${Math.round(st.maxTemp)} rev ${st.revPerTick}/tick price ${Math.round(st.price)} ${st.decision}${stale ? " STALE-DAEMON?" : ""}`);
  if (n % 6 === 5) lastTick = st.tick;
  n++; await new Promise((r) => setTimeout(r, 10000));
}
