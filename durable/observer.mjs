#!/usr/bin/env node
// Durable mission observer — READ-ONLY.
//
// Watches the launch pipeline in the local stream DB and advances an explicit
// state machine per entity, checkpointing after every pass. It never posts game
// actions, never touches the running fable session, and writes only under
// durable/.
//
// Usage:
//   node durable/observer.mjs            # loop forever, 60s cadence
//   node durable/observer.mjs --once     # one pass then exit
//   node durable/observer.mjs --status   # print checkpoint summary
//
// Env:
//   OBSERVER_INTERVAL_MS  default 60000
//   OBSERVER_DB           default runtime/local/state.db

import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DB_PATH = process.env.OBSERVER_DB || path.join(ROOT, "runtime/local/state.db");
const DIR = path.join(ROOT, "durable");
const STATE_FILE = path.join(DIR, "state.json");
const STATUS_FILE = path.join(DIR, "status.json");
const TIMELINE = path.join(DIR, "timeline.log");
const LOG = path.join(DIR, "observer.log");
const INTERVAL = Number(process.env.OBSERVER_INTERVAL_MS || 60000);

fs.mkdirSync(DIR, { recursive: true });

// Stage ladders. An entity's stage only moves forward.
const LADDERS = {
  kit: ["PACKED", "DEPLOYED"],
  assembly: ["BUILT", "FUELED", "GNC_BOUND", "ORBIT", "DEPLOYED", "OPERATING", "SCRAPPED"],
};

function log(line) {
  const s = `${new Date().toISOString()} ${line}`;
  fs.appendFileSync(LOG, s + "\n");
  console.log(s);
}

function loadState() {
  if (!fs.existsSync(STATE_FILE)) {
    return { started_at: new Date().toISOString(), last_seq: 0, last_tick: 0, passes: 0, resumes: 0, entities: {}, seen: [] };
  }
  const s = JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  s.resumes = (s.resumes || 0) + 1;
  return s;
}

function saveState(st) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(st));
  fs.writeFileSync(STATUS_FILE, JSON.stringify({
    updated_at: new Date().toISOString(),
    last_seq: st.last_seq,
    last_tick: st.last_tick,
    passes: st.passes,
    resumes: st.resumes,
    entities: Object.keys(st.entities).length,
    kits: Object.values(st.entities).filter(e => e.type === "kit").length,
    assemblies: Object.values(st.entities).filter(e => e.type === "assembly").length,
    transitions: Object.values(st.entities).reduce((n, e) => n + e.events.length, 0),
    latest: Object.values(st.entities)
      .sort((a, b) => (b.last_tick || 0) - (a.last_tick || 0))
      .slice(0, 8)
      .map(e => ({ id: e.id, label: e.label, stage: e.stage, tick: e.last_tick })),
  }));
}

function advance(st, id, label, type, stage, tick, seq, summary) {
  if (!id) return;
  const key = `${seq}:${id}:${stage}`;
  if (st.seen.includes(key)) return;
  st.seen.push(key);
  if (st.seen.length > 8000) st.seen = st.seen.slice(-4000);

  let e = st.entities[id];
  if (!e) e = st.entities[id] = { id, label: label || null, type, stage: null, first_tick: tick, last_tick: tick, events: [] };
  if (label && !e.label) e.label = label;
  const ladder = LADDERS[type] || [];
  const cur = e.stage ? ladder.indexOf(e.stage) : -1;
  const next = ladder.indexOf(stage);
  // Forward-only, but always record the event for the timeline.
  if (next > cur) e.stage = stage;
  e.last_tick = tick;
  e.events.push({ tick, seq, stage, summary: (summary || "").slice(0, 180) });
  if (e.events.length > 40) e.events = e.events.slice(-40);
  fs.appendFileSync(TIMELINE, JSON.stringify({ tick, seq, id, label: e.label, type, stage, summary: (summary || "").slice(0, 200) }) + "\n");
}

const RX = {
  built: /built '([^']+)' \((asm-[^)]+)\)/,
  packed: /packed payload kit '([^']+)' \((kit-[^,)]+)/,
  refueled: /refueled (asm-[^\s]+)/,
  gnc: /bound Ascent GNC '[^']+' \([^)]+\) to (asm-[^\s]+)/,
  deployed: /deployed kit (kit-[^\s]+) as '([^']+)' \((asm-[^)]+)\)/,
  scrapped: /scrapped '([^']+)' \((asm-[^)]+)\)/,
};

function processReceipt(st, p, d) {
  const s = d.summary || "";
  let m;
  if ((m = s.match(RX.built))) return advance(st, m[2], m[1], "assembly", "BUILT", p.tick, p.seq, s);
  if ((m = s.match(RX.packed))) return advance(st, m[2], m[1], "kit", "PACKED", p.tick, p.seq, s);
  if ((m = s.match(RX.refueled))) return advance(st, m[1], null, "assembly", "FUELED", p.tick, p.seq, s);
  if ((m = s.match(RX.gnc))) return advance(st, m[1], null, "assembly", "GNC_BOUND", p.tick, p.seq, s);
  if ((m = s.match(RX.deployed))) {
    advance(st, m[1], m[2], "kit", "DEPLOYED", p.tick, p.seq, s);
    return advance(st, m[3], m[2], "assembly", "DEPLOYED", p.tick, p.seq, s);
  }
  if ((m = s.match(RX.scrapped))) return advance(st, m[2], m[1], "assembly", "SCRAPPED", p.tick, p.seq, s);
}

function processFlight(st, p, d) {
  const id = d.assembly_id;
  const label = d.assembly_label || null;
  if (!id) return;
  const to = d.to_node || "";
  const orbital = to && !/^earth/.test(to);
  if (d.outcome === "success" && orbital) {
    advance(st, id, label, "assembly", "ORBIT", p.tick, p.seq, `flight ${d.id || ""} → ${to}`);
  }
  advance(st, id, label, "assembly", d.outcome === "success" ? "ORBIT" : "GNC_BOUND", p.tick, p.seq, `flight ${d.id || ""} ${d.outcome || ""} ${to}`);
}

function pass(st) {
  const db = new DatabaseSync(DB_PATH, { readOnly: true });
  try {
    const maxSeq = db.prepare("select max(seq) as m from packets").get()?.m || 0;
    if (maxSeq < st.last_seq) { log(`stream reset detected (maxSeq ${maxSeq} < last ${st.last_seq}); resetting cursor`); st.last_seq = 0; }
    const rows = db.prepare(
      "select seq, kind, tick, payload from packets where seq > ? and kind in ('action_receipt','flight_playback') order by seq asc limit 1000"
    ).all(st.last_seq);
    let n = 0;
    for (const r of rows) {
      let pkt; try { pkt = JSON.parse(r.payload); } catch { continue; }
      const d = pkt.data || {};
      if (r.kind === "action_receipt") processReceipt(st, { seq: r.seq, tick: r.tick }, d);
      else if (r.kind === "flight_playback") processFlight(st, { seq: r.seq, tick: r.tick }, d);
      st.last_seq = r.seq;
      st.last_tick = r.tick;
      n++;
    }
    st.passes = (st.passes || 0) + 1;
    saveState(st);
    log(`pass ${st.passes}: +${n} packets, cursor seq=${st.last_seq}, entities=${Object.keys(st.entities).length}`);
  } finally {
    db.close();
  }
}

const args = process.argv.slice(2);
if (args.includes("--status")) {
  const st = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) : null;
  if (!st) { console.log("no checkpoint yet"); process.exit(0); }
  const ents = Object.values(st.entities);
  console.log(JSON.stringify({
    last_seq: st.last_seq, last_tick: st.last_tick, passes: st.passes, resumes: st.resumes,
    entities: ents.length,
    stages: ents.reduce((a, e) => (a[e.stage] = (a[e.stage] || 0) + 1, a), {}),
    recent: ents.sort((a, b) => (b.last_tick || 0) - (a.last_tick || 0)).slice(0, 10).map(e => `${e.id} ${e.label || ""} → ${e.stage} @${e.last_tick}`),
  }, null, 2));
  process.exit(0);
}

const st = loadState();
if (args.includes("--once")) {
  pass(st);
  process.exit(0);
}

log(`observer start (interval ${INTERVAL}ms, db ${DB_PATH}, resume seq=${st.last_seq})`);
pass(st);
const timer = setInterval(() => { try { pass(st); } catch (e) { log(`pass error: ${e.message}`); } }, INTERVAL);
const stop = () => { clearInterval(timer); saveState(st); log("observer stop"); process.exit(0); };
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
