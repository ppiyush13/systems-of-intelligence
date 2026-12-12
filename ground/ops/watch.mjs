#!/usr/bin/env node
// Supervisor view: checks every 10 s, prints a line every minute and immediately on anything abnormal.
// usage: watch.mjs <minutes>
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
const mins = Number(process.argv[2] ?? 1);
let prev = null;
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
  // sudden-fall detector (10 s cadence): cash drop not explained by a logged build, craft lost, health or heat excursions
  if (prev) {
    const dCash = st.cash - prev.cash, recent = fs.readFileSync("runtime/ops/fleet.log", "utf8").slice(-8000);
    if (dCash < -250000 && !/INVEST|REBUILD|SUPPLY|BUY/.test(recent)) console.log(`!! t${st.tick} CASH FELL $${Math.round(-dCash / 1000)}K in 10 s with no logged build`);
    if (st.sats < prev.sats) console.log(`!! t${st.tick} CRAFT COUNT ${prev.sats} -> ${st.sats}`);
    if (st.minHealth < 0.85 && prev.minHealth >= 0.85) console.log(`!! t${st.tick} MIN HEALTH ${st.minHealth}`);
    if (st.maxTemp > 345) console.log(`!! t${st.tick} MAX TEMP ${Math.round(st.maxTemp)} K`);
    if (st.revPerTick < prev.revPerTick * 0.8) console.log(`!! t${st.tick} REVENUE ${prev.revPerTick} -> ${st.revPerTick}/tick`);
  }
  prev = st;
  const stale = st.tick === lastTick && n % 6 === 5;
  if (n % 6 === 0 || st.minHealth < 0.8 || st.maxTemp > 350) console.log(`t${st.tick} cash ${Math.round(st.cash / 1000)}K debt ${Math.round(st.debt / 1000)}K sats ${st.sats} minH ${st.minHealth} maxT ${Math.round(st.maxTemp)} rev ${st.revPerTick}/tick price ${Math.round(st.price)} ${st.decision}${stale ? " STALE-DAEMON?" : ""}`);
  if (n % 6 === 5) lastTick = st.tick;
  n++; await new Promise((r) => setTimeout(r, 10000));
}
