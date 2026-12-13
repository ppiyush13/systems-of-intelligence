// Read-only factory dashboard. Serves a small HTML page plus /api/state.
import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude-console");
const PORT = Number(process.env.DASHBOARD_PORT ?? 13000);
const STATUS_URL = process.env.RECORDER_STATUS_URL ?? "http://127.0.0.1:8081";
const MATCH_URL = process.env.MATCH_URL ?? "https://space-race.durableintel.com";
const DIRS = ["todo", "in-progress", "blocked", "done", "dont-need"];

function frontmatter(text) {
  const meta = {};
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return meta;
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, "");
  }
  return meta;
}

let commitCache = { at: 0, value: [] };
function gitCommits() {
  const now = Date.now();
  if (now - commitCache.at < 60000) return commitCache.value;
  try {
    const out = execFileSync("git", ["log", "--pretty=format:%h\t%s", "-n", "300"], { cwd: ROOT }).toString();
    commitCache = {
      at: now,
      value: out.split("\n").filter(Boolean).map((line) => {
        const i = line.indexOf("\t");
        return i > 0 ? { hash: line.slice(0, i), subject: line.slice(i + 1) } : { hash: line, subject: "" };
      }),
    };
    return commitCache.value;
  } catch {
    return commitCache.value;
  }
}

function readBoard() {
  const board = {};
  for (const dir of DIRS) {
    board[dir] = [];
    const full = path.join(ROOT, "board", dir);
    if (!fs.existsSync(full)) continue;
    for (const file of fs.readdirSync(full).filter((f) => f.endsWith(".md")).sort()) {
      const meta = frontmatter(fs.readFileSync(path.join(full, file), "utf8"));
      board[dir].push({
        id: meta.id ?? file.replace(/\.md$/, ""),
        title: meta.title ?? "",
        priority: meta.priority ?? "",
        owner: meta.owner ?? "",
      });
    }
  }
  // Backfill `done` with real git commits (one completed task per commit).
  board.done = board.done || [];
  for (const c of gitCommits()) {
    board.done.push({ id: "git-" + c.hash, title: c.subject, priority: "commit", owner: "git" });
  }
  return board;
}

function tail(file, bytes = 90000) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    fs.readSync(fd, buf, 0, buf.length, start);
    return buf.toString("utf8");
  } finally {
    fs.closeSync(fd);
  }
}

function lastAssistant(text) {
  let out = { text: "", model: "" };
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      if (entry.message?.role !== "assistant") continue;
      const body = (entry.message.content ?? [])
        .filter((c) => c.type === "text")
        .map((c) => c.text)
        .join(" ")
        .trim();
      if (body) out.text = body;
      if (entry.message.model) out.model = entry.message.model;
    } catch {
      // partial line
    }
  }
  return out;
}

function statusOf(text, fallback = "idle") {
  const status = text.match(/STATUS:\s*([^\n]+)/i);
  const next = text.match(/NEXT:\s*([^\n]+)/i);
  return {
    status: status ? status[1].trim() : fallback,
    next: next ? next[1].trim() : "",
    snippet: text.replace(/\s+/g, " ").slice(0, 220),
  };
}

function projectDir() {
  return path.join(CONFIG_DIR, "projects", ROOT.replace(/\//g, "-"));
}

function readManagers() {
  const dir = projectDir();
  if (!fs.existsSync(dir)) return { managers: [], counts: { managers: 0, orchestrators: 0, workers: 0 } };

  const managers = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl"))) {
    const id = file.replace(/\.jsonl$/, "");
    const full = path.join(dir, file);
    const last = lastAssistant(tail(full));
    const manager = {
      id,
      role: "manager",
      description: "factory manager",
      model: last.model,
      ...statusOf(last.text),
      mtime: fs.statSync(full).mtimeMs,
      orchestrators: [],
      workers: [],
    };
    if ((Date.now() - manager.mtime) / 60000 > 30) manager.status = "done";

    const sub = path.join(dir, id, "subagents");
    if (fs.existsSync(sub)) {
      const agents = [];
      for (const sf of fs.readdirSync(sub).filter((f) => f.endsWith(".jsonl"))) {
        const sfull = path.join(sub, sf);
        let meta = {};
        const metaFile = sfull.replace(/\.jsonl$/, ".meta.json");
        if (fs.existsSync(metaFile)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
          } catch {
            meta = {};
          }
        }
        const l = lastAssistant(tail(sfull));
        agents.push({
          id: sf.replace(/^agent-/, "").replace(/\.jsonl$/, ""),
          role: meta.agentType ?? "subagent",
          description: meta.description ?? "",
          model: meta.model ?? l.model,
          parentAgentId: meta.parentAgentId ?? null,
          spawnDepth: meta.spawnDepth ?? null,
          finished: Boolean(meta.finished),
          ...statusOf(l.text, meta.finished ? "done" : "working"),
          mtime: fs.statSync(sfull).mtimeMs,
        });
        if ((Date.now() - agents[agents.length - 1].mtime) / 60000 > 30) agents[agents.length - 1].status = "done";
      }
      const orchestrators = agents.filter((a) => a.role === "orchestrator");
      const workers = agents.filter((a) => a.role !== "orchestrator");
      for (const orch of orchestrators) {
        orch.workers = workers.filter((w) => w.parentAgentId === orch.id);
      }
      manager.orchestrators = orchestrators;
      manager.workers = workers.filter((w) => !orchestrators.some((o) => o.id === w.parentAgentId));
    }
    managers.push(manager);
  }

  const all = managers.sort((a, b) => b.mtime - a.mtime);

  const counts = {
    managers: all.length,
    orchestrators: all.reduce((n, m) => n + m.orchestrators.length, 0),
    workers: all.reduce(
      (n, m) => n + m.orchestrators.reduce((k, o) => k + o.workers.length, 0) + m.workers.length,
      0,
    ),
  };
  return { managers: all, counts };
}

function walkJsonl(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkJsonl(full, out);
    else if (e.name.endsWith(".jsonl")) out.push(full);
  }
  return out;
}

function lastLineType(text) {
  const lines = text.split("\n").filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try { return JSON.parse(lines[i]).type; } catch { /* partial */ }
  }
  return null;
}

// Read-only swarm inventory for THIS repo: Claude Code transcripts plus
// subagent-spawn counts. Status is inferred from last activity.
let swarmCache = { at: 0, value: null };
let taskCache = { at: 0, value: null };

function repoProjectDirs() {
  const key = ROOT.replace(/\//g, "-");
  return [
    path.join(CONFIG_DIR, "projects", key),
    path.join(os.homedir(), ".claude/projects", key),
  ].filter((d) => fs.existsSync(d));
}

function readBuildTasks(now) {
  if (taskCache.value && now - taskCache.at < 60000) return taskCache.value;
  const counts = new Map();
  const types = new Map();
  let taskCalls = 0;
  let validations = 0;
  for (const root of repoProjectDirs()) {
    for (const f of walkJsonl(root)) {
      try {
        const full = fs.readFileSync(f, "utf8");
        for (const line of full.split("\n")) {
          if (!line.includes('"tool_use"')) continue;
          let e;
          try { e = JSON.parse(line); } catch { continue; }
          for (const c of (e.message?.content || [])) {
            if (!c || c.type !== "tool_use") continue;
            const nm = c.name || "";
            const inp = c.input || {};
            if (nm === "Task" || nm === "Agent") {
              taskCalls++;
              const d = (inp.description || "(untitled)").slice(0, 120);
              counts.set(d, (counts.get(d) || 0) + 1);
              const t = inp.subagent_type || "agent";
              types.set(t, (types.get(t) || 0) + 1);
            }
            if (nm.includes("run_autonomy_qualification") || nm.includes("run_flight_qualification") || nm.includes("test-stand")) validations++;
          }
        }
      } catch { /* skip */ }
    }
  }
  const tasks = [...counts.entries()]
    .map(([description, count]) => ({ description, count }))
    .sort((a, b) => b.count - a.count || a.description.localeCompare(b.description));
  const value = { taskCalls, uniqueTasks: tasks.length, tasks, validations, types: Object.fromEntries(types) };
  taskCache = { at: now, value };
  return value;
}

function readSwarmWorkers() {
  const promptsDir = path.join(ROOT, "swarm/prompts");
  if (!fs.existsSync(promptsDir)) return [];
  const now = Date.now();
  return fs.readdirSync(promptsDir).filter((f) => f.endsWith(".md")).sort().map((f) => {
    const name = f.replace(/\.md$/, "");
    const log = path.join(ROOT, "swarm/logs", `${name}.log`);
    const out = path.join(ROOT, "swarm/out", `${name}.md`);
    let status = "idle";
    let ageMin = null;
    let last = "";
    if (fs.existsSync(log)) {
      const st = fs.statSync(log);
      ageMin = Math.round((now - st.mtimeMs) / 60000);
      const text = tail(log, 4000);
      const lines = text.split("\n").filter(Boolean);
      last = (lines[lines.length - 1] || "").slice(0, 140);
      if (/^exit /m.test(text)) status = "completed";
      else if (ageMin < 5) status = "running";
      else status = "stalled";
    }
    return {
      name,
      status,
      ageMin,
      last,
      output: fs.existsSync(out) ? `${Math.max(1, Math.round(fs.statSync(out).size / 1024))}K` : "",
    };
  });
}

let timelineCache = { at: 0, value: [] };
function readTimeline() {
  const now = Date.now();
  if (now - timelineCache.at < 60000) return timelineCache.value;
  const dbPath = path.join(ROOT, "runtime/local/state.db");
  if (!fs.existsSync(dbPath)) return [];
  const out = [];
  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const pt = (ts) => {
      try {
        return new Date(ts).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit" });
      } catch { return ""; }
    };
    const money = (n) => (n == null ? null : "$" + Math.round(n).toLocaleString());
    const add = (row, type, title, detail) => {
      if (!row || row.tick == null) return;
      out.push({ tick: row.tick, time: pt(row.ts), type, title, detail, cash: money(row.cash), fleet: row.fleet ?? null });
    };
    const T = "telemetry_pulse";
    const R = "action_receipt";

    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.cash') as cash, json_array_length(json_extract(payload,'$.data.assemblies')) as fleet from packets where kind=? order by tick asc limit 1`).get(T), "start", "Registered at Baikonur", "Company co-36918, $4M starting cash.");
    add(db.prepare(`select tick, received_at as ts from packets where kind=? and json_extract(payload,'$.data.summary') like '%ORBIT ACHIEVED%' order by tick asc limit 1`).get(R), "up", "First orbit", "164.7 × 249.2 km.");
    add(db.prepare(`select tick, received_at as ts from packets where kind=? and json_extract(payload,'$.data.summary') like '%published service listing%' order by tick asc limit 1`).get(R), "milestone", "First service listing", "Ascent software listed for sale.");
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.beamed_power_revenue_usd') as v from packets where kind=? and json_extract(payload,'$.data.beamed_power_revenue_usd') > 0 order by tick asc limit 1`).get(T), "up", "First beamed-power revenue", "Beamer came online at leo_return.");
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.orbital_compute_revenue_usd') as v from packets where kind=? and json_extract(payload,'$.data.orbital_compute_revenue_usd') > 0 order by tick asc limit 1`).get(T), "up", "First compute revenue", "Compute fleet started earning.");
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.cash') as cash, json_array_length(json_extract(payload,'$.data.assemblies')) as fleet from packets where kind=? order by json_extract(payload,'$.data.cash') asc limit 1`).get(T), "down", "Cash bottom", "Credit-funded fleet build drained cash.");
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.cash') as cash, json_array_length(json_extract(payload,'$.data.assemblies')) as fleet from packets where kind=? order by json_extract(payload,'$.data.cash') desc limit 1`).get(T), "up", "Cash peak", "Revenue outran build spend.");
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.cash') as cash, json_array_length(json_extract(payload,'$.data.assemblies')) as fleet from packets where kind=? order by json_array_length(json_extract(payload,'$.data.assemblies')) desc limit 1`).get(T), "up", "Largest fleet", "Peak assembly count.");
    const k = db.prepare(`select tick, count(*) as n from packets where kind=? and json_extract(payload,'$.data.summary') like '%catastrophic structural failure%' group by tick order by tick asc`).all(R);
    if (k.length) {
      const firstTick = k[0].tick;
      const n = db.prepare(`select count(distinct json_extract(payload,'$.data.summary')) as n from packets where kind=? and json_extract(payload,'$.data.summary') like '%catastrophic structural failure%' and tick between ? and ?`).get(R, firstTick, firstTick + 50)?.n ?? 0;
      const ts = db.prepare(`select received_at as ts from packets where tick=? limit 1`).get(firstTick)?.ts;
      add({ tick: firstTick, ts, n }, "down", "Kessler wipeout", `${n} craft lost across low orbit.`);
    }
    add(db.prepare(`select tick, received_at as ts, json_extract(payload,'$.data.cash') as cash, json_array_length(json_extract(payload,'$.data.assemblies')) as fleet from packets where kind=? order by tick desc limit 1`).get(T), "now", "Latest tick", "Live fleet snapshot.");

    out.sort((a, b) => a.tick - b.tick);
  } catch { /* ignore */ } finally { try { db?.close(); } catch { /* ignore */ } }
  timelineCache = { at: now, value: out };
  return out;
}

function readSwarm() {
  const now = Date.now();
  if (swarmCache.value && now - swarmCache.at < 5000) return swarmCache.value;

  const agents = [];
  for (const root of repoProjectDirs()) {
    for (const f of walkJsonl(root)) {
      try {
        const st = fs.statSync(f);
        const ageMin = (now - st.mtimeMs) / 60000;
        const text = tail(f, 6000);
        const lt = lastLineType(text);
        const hasAssistant = text.includes('"role":"assistant"') || text.includes('"type":"assistant"');
        let status;
        if (ageMin < 5) status = "running";
        else if (ageMin < 60) status = "recent";
        else if (lt === "api-request" || lt === "queue-operation") status = "killed";
        else if (hasAssistant) status = "completed";
        else status = "idle";
        agents.push({
          source: "claude",
          id: path.basename(f, ".jsonl"),
          kind: f.includes("/subagents/") ? "subagent" : "session",
          status,
          ageMin: Math.round(ageMin),
          model: "",
          title: "",
        });
      } catch { /* skip */ }
    }
  }

  const oc = path.join(os.homedir(), ".local/share/opencode/opencode.db");
  if (fs.existsSync(oc)) {
    try {
      const db = new DatabaseSync(oc, { readOnly: true });
      const rows = db.prepare(
        "select id, parent_id, title, agent, time_updated, tokens_output from session_v2 where directory = ?"
      ).all(ROOT);
      for (const r of rows) {
        const ageMin = (now - Number(r.time_updated)) / 60000;
        let status;
        if (ageMin < 5) status = "running";
        else if (ageMin < 60) status = "recent";
        else if (Number(r.tokens_output) > 0) status = "completed";
        else status = "idle";
        agents.push({
          source: "agent",
          id: r.id,
          kind: r.parent_id ? "subagent" : "session",
          status,
          ageMin: Math.round(ageMin),
          model: "",
          title: r.title || "",
          agent: r.agent || "",
        });
      }
      db.close();
    } catch { /* db busy / absent */ }
  }

  const counts = {};
  const bySource = {};
  for (const a of agents) {
    counts[a.status] = (counts[a.status] || 0) + 1;
    bySource[a.source] = (bySource[a.source] || 0) + 1;
  }
  const bt = readBuildTasks(now);
  const board = readBoard();
  const boardCounts = Object.fromEntries(Object.entries(board).map(([k, v]) => [k, v.length]));
  const boardCards = Object.values(boardCounts).reduce((a, b) => a + b, 0);
  const subagents = agents.filter((a) => a.kind === "subagent").length;
  const sessions = agents.filter((a) => a.kind === "session").length;
  const live = agents.filter((a) => a.status === "running").sort((a, b) => a.ageMin - b.ageMin);
  const value = {
    workers: readSwarmWorkers(),
    company: { running: live.length, agents: live },
    build: {
      agents: agents.length,
      sessions,
      subagents,
      taskCalls: bt.taskCalls,
      uniqueTasks: bt.uniqueTasks,
      validations: bt.validations,
      boardCards,
      buildSteps: bt.taskCalls + bt.validations + boardCards + subagents,
      roles: {
        managers: sessions,
        orchestrators: bt.types.orchestrator || 0,
        workers: bt.types.worker || 0,
        validators: bt.validations,
        monitors: 2,
        observers: 1,
      },
      board: boardCounts,
      tasks: bt.tasks.slice(0, 120),
      all: agents.slice().sort((a, b) => a.ageMin - b.ageMin),
      counts,
      bySource,
    },
    updatedAt: now,
  };
  swarmCache = { at: now, value };
  return value;
}

async function getJson(url, ms = 1500) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function readRecorder() {
  try {
    const status = await getJson(`${STATUS_URL}/status`);
    const recent = await getJson(`${STATUS_URL}/recent?kind=telemetry_pulse&limit=1`);
    const data = recent.packets?.[0]?.data ?? {};
    return {
      ok: true,
      ...status,
      cash: data.cash ?? null,
      weather: data.home_weather?.clearance ?? null,
      wind: data.home_weather?.wind_shear_ms ?? null,
    };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function readMatch() {
  try {
    return { ok: true, ...(await getJson(`${MATCH_URL}/v1/health`)) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function gitInfo() {
  try {
    const [{ stdout: log }, { stdout: status }] = await Promise.all([
      run("git", ["log", "-1", "--format=%h %s"], { cwd: ROOT }),
      run("git", ["status", "--porcelain"], { cwd: ROOT }),
    ]);
    return { commit: log.trim(), dirty: status.trim().length > 0 };
  } catch {
    return { commit: "", dirty: false };
  }
}

const HTML = `<!doctype html>
<html><head><meta charset="utf-8"><title>Orbital Foundry · Factory</title>
<style>
:root{--bg:#0b0f14;--card:#121821;--line:#223041;--text:#dbe7f3;--dim:#7f93a8;--ok:#4ade80;--warn:#fbbf24;--bad:#f87171;--accent:#60a5fa;--surface:#0e141c;--line-soft:#172230;--muted:#b9c9d9}
[data-theme="light"]{--bg:#f5f8fc;--card:#ffffff;--line:#d6e0ea;--text:#0f1b2a;--dim:#5b6b7c;--ok:#15803d;--warn:#b45309;--bad:#dc2626;--accent:#2563eb;--surface:#eef3f8;--line-soft:#e3e9f1;--muted:#334155}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace}
header{display:flex;gap:18px;align-items:baseline;padding:14px 18px;border-bottom:1px solid var(--line);flex-wrap:wrap}
h1{font-size:15px;margin:0;letter-spacing:.08em;color:var(--accent)}
.themes{display:flex;gap:6px;align-items:center;margin-left:auto;color:var(--dim);font-size:11px}
.themes select{background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:3px 6px;font:inherit}
.stat{color:var(--dim)}.stat b{color:var(--text)}
main{padding:14px 18px;display:grid;gap:14px}
.board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;height:min(56vh,540px);min-height:220px}
.col{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.col::-webkit-scrollbar{width:8px}.col::-webkit-scrollbar-thumb{background:var(--line);border-radius:4px}
.col h2{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--dim);margin:0 0 6px}
.task{border-left:2px solid var(--line);padding:3px 6px;margin:4px 0;background:var(--surface);border-radius:3px}
.task b{color:var(--accent)}.task span{color:var(--dim)}
.manager{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:10px}
.head{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;margin-bottom:3px}
.head b{color:var(--accent);text-transform:uppercase;letter-spacing:.06em;font-size:11px}
.meta{color:var(--dim);font-size:11px;margin-bottom:5px}
.orch{margin:8px 0 0 14px;padding-left:10px;border-left:1px solid var(--line)}
.worker{margin:6px 0 0 14px;padding-left:10px;border-left:1px dashed var(--line)}
.worker.orphan{margin-left:14px}
.pill{display:inline-block;padding:0 6px;border-radius:10px;font-size:10px;border:1px solid var(--line);margin-right:4px}
.working{color:var(--ok)}.idle,.done{color:var(--dim)}.blocked,.needs-human{color:var(--bad)}
@keyframes strobe{0%,100%{box-shadow:0 0 0 0 rgba(74,222,128,0);background:rgba(74,222,128,.07)}50%{box-shadow:0 0 4px 0 rgba(74,222,128,.30);background:rgba(74,222,128,.16)}}
.pill.running,.pill.working{color:#4ade80;border-color:#4ade80;animation:strobe 2.8s ease-in-out infinite}
.pill.completed{color:#60a5fa;border-color:#60a5fa;background:rgba(96,165,250,.12)}
.pill.done{color:#60a5fa;border-color:#60a5fa;background:rgba(96,165,250,.12)}
.pill.killed{color:#f87171;border-color:#f87171;background:rgba(248,113,113,.12)}
.pill.idle{color:#fbbf24;border-color:#fbbf24;background:rgba(251,191,36,.12)}
.pill.recent{color:#94a3b8;border-color:#94a3b8;background:rgba(148,163,184,.12)}
.pill.terminated{color:#6b7280;border-color:#374151;background:rgba(107,114,128,.12)}
.snippet{color:var(--muted);font-size:11px;max-height:42px;overflow:hidden}
.swarm{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px}
.swarmhead{display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;margin-bottom:6px}
.swarmhead b{color:var(--accent);text-transform:uppercase;letter-spacing:.08em;font-size:11px}
.agentrow{font-size:11px;color:var(--muted);padding:2px 0;border-bottom:1px solid var(--line-soft)}
.agentlist{max-height:220px;overflow-y:auto;margin-top:6px;border-top:1px solid var(--line);padding-top:6px;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.roles,.boardbar{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0}
.role{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:2px 8px;font-size:11px;color:var(--muted)}
.role b{color:var(--text)}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:4px 0 8px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px 10px}
.tile .k{font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--dim)}
.tile .v{font-size:20px;font-weight:600;color:var(--text);margin-top:2px;line-height:1.1}
.tile .v.accent{color:var(--accent)}.tile .v.ok{color:var(--ok)}.tile .v.warn{color:var(--warn)}.tile .v.bad{color:var(--bad)}
.tile .s{font-size:10px;color:var(--dim);margin-top:2px}
.timeline{position:relative;margin:6px 0 0 8px;padding-left:16px;border-left:2px solid var(--line)}
.tl{position:relative;padding:5px 0}
.tl:before{content:"";position:absolute;left:-24px;top:11px;width:10px;height:10px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px var(--bg)}
.tl.up:before{background:var(--ok)}.tl.down:before{background:var(--bad)}.tl.start:before{background:var(--accent)}.tl.milestone:before{background:var(--warn)}.tl.now:before{background:var(--text)}
.tl .row{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.tl .t{color:var(--dim);font-size:11px;min-width:48px}
.tl .k{color:var(--dim);font-size:11px;min-width:52px}
.tl .h{font-weight:600;color:var(--text)}
.tl .d{color:var(--muted);font-size:11px;margin-top:1px}
.tl .chips{display:flex;gap:6px;margin-top:3px;flex-wrap:wrap}
.agentrow b{color:var(--text)}
footer{color:var(--dim);padding:0 18px 18px;font-size:11px}
</style></head><body>
<header><h1>ORBITAL FOUNDRY · FACTORY</h1><div class="themes"><label for="theme">theme</label><select id="theme"><option value="dark">dark</option><option value="light">light</option></select></div></header>
<section class="tiles" id="top-tiles"><div class="tile"><div class="k">managers</div><div class="v" id="cm">–</div></div><div class="tile"><div class="k">orchestrators</div><div class="v" id="co">–</div></div><div class="tile"><div class="k">workers</div><div class="v" id="cw">–</div></div><div class="tile"><div class="k">match tick</div><div class="v accent" id="mtick">–</div><div class="s" id="mpause">–</div></div><div class="tile"><div class="k">cash</div><div class="v ok" id="cash">–</div></div><div class="tile"><div class="k">packets</div><div class="v" id="rpackets">–</div><div class="s" id="rtick">tick –</div></div><div class="tile"><div class="k">weather</div><div class="v" id="weather">–</div></div><div class="tile"><div class="k">git</div><div class="v" id="git">–</div></div></section>
<main>
<section class="swarm" id="company-swarm"><div class="swarmhead"><b>COMPANY OPS SWARM · LIVE</b></div><div class="tiles"><div class="tile"><div class="k">running agents</div><div class="v ok" id="co-run">–</div></div></div><div id="co-list"><div class="meta">loading…</div></div></section>
<section class="swarm" id="worker-swarm"><div class="swarmhead"><b>READ-ONLY SPECIALISTS</b></div><div id="w-list"><div class="meta">loading…</div></div></section>
<section class="swarm" id="build-swarm"><div class="swarmhead"><b>BUILD SWARM · THIS REPO</b></div><div class="tiles"><div class="tile"><div class="k">agents</div><div class="v accent" id="b-agents">–</div></div><div class="tile"><div class="k">sub-agents</div><div class="v" id="b-subs">–</div></div><div class="tile"><div class="k">task calls</div><div class="v" id="b-tasks">–</div></div><div class="tile"><div class="k">validators</div><div class="v" id="b-val">–</div></div><div class="tile"><div class="k">board cards</div><div class="v" id="b-board">–</div></div><div class="tile"><div class="k">build steps</div><div class="v ok" id="b-steps">–</div></div></div><div class="roles" id="b-roles"></div><div class="boardbar" id="b-boardbar"></div><div class="agentlist" id="b-tasklist"></div></section>
<section class="swarm" id="timeline-swarm"><div class="swarmhead"><b>CHRONOLOGY · PACIFIC TIME</b></div><div class="timeline" id="timeline"><div class="meta">loading…</div></div></section>
<section class="board" id="board"></section><section id="managers"></section>
</main>
<footer>auto-refresh 6s · <span id="updated">–</span></footer>
<script>
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = (n) => n == null ? "–" : "$" + Math.round(n).toLocaleString();
const pill = (s) => '<span class="pill '+esc((s||"idle").toLowerCase())+'">'+esc(s||"idle")+'</span>';
const head = (role, x) => '<div class="head"><b>'+esc(role)+'</b><span>'+esc(x.model)+'</span>'+pill(x.status)+'<span class="meta">'+esc(x.description||"")+'</span></div>';
const body = (x) => '<div class="meta">'+esc(x.next || x.snippet)+'</div>';
async function tick(){
  try{
    const s = await (await fetch("/api/state")).json();
    cm.textContent = s.counts.managers; co.textContent = s.counts.orchestrators; cw.textContent = s.counts.workers;
    if(s.match?.ok){ mtick.textContent = s.match.tick; mpause.textContent = s.match.paused ? "paused" : "live"; }
    if(s.recorder?.ok){ rpackets.textContent = s.recorder.packets; rtick.textContent = s.recorder.last_tick; cash.textContent = money(s.recorder.cash); weather.textContent = s.recorder.weather ?? "–"; }
    else { rpackets.textContent = "offline"; }
    git.textContent = (s.git?.commit ?? "–").split(" ")[0] + (s.git?.dirty ? " (dirty)" : "");
    git.title = s.git?.commit ?? "";
    const keep = [...board.querySelectorAll(".col")].map(c => c.scrollTop);
    board.innerHTML = ["todo","in-progress","blocked","done","dont-need"].map(d =>
      '<div class="col"><h2>'+esc(d)+' ('+(s.board[d]?.length??0)+')</h2>'+
      (s.board[d]??[]).map(t => '<div class="task"><b>'+esc(t.id)+'</b> <span>'+esc(t.priority)+'</span><br>'+esc(t.title)+'</div>').join("")+'</div>').join("");
    [...board.querySelectorAll(".col")].forEach((c,i) => { c.scrollTop = keep[i] ?? 0; });
    managers.innerHTML = (s.managers??[]).map(m => '<div class="manager">'+head("manager",m)+body(m)+
      m.orchestrators.map(o => '<div class="orch">'+head("orchestrator",o)+body(o)+
        o.workers.map(w => '<div class="worker">'+head("worker",w)+body(w)+'</div>').join("")+'</div>').join("")+
      m.workers.map(w => '<div class="worker orphan">'+head("worker (direct)",w)+body(w)+'</div>').join("")+
      '</div>').join("");
    $id("timeline").innerHTML = (s.timeline||[]).map(x =>
      '<div class="tl '+esc(x.type)+'"><div class="row"><span class="t">'+esc(x.time)+'</span><span class="k">t'+esc(x.tick)+'</span><span class="h">'+esc(x.title)+'</span></div><div class="d">'+esc(x.detail||"")+'</div><div class="chips">'+(x.cash?'<span class="role">cash '+esc(x.cash)+'</span>':'')+(x.fleet!=null?'<span class="role">fleet '+esc(x.fleet)+'</span>':'')+'</div></div>').join("") || '<div class="meta">no timeline</div>';
    updated.textContent = new Date(s.updatedAt).toLocaleTimeString();
  }catch(e){ updated.textContent = "dashboard error: "+e.message; }
}
const $id = (x) => document.getElementById(x);
const themeSel = $id("theme");
const savedTheme = localStorage.getItem("of-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
themeSel.value = savedTheme;
themeSel.addEventListener("change", () => {
  document.documentElement.setAttribute("data-theme", themeSel.value);
  localStorage.setItem("of-theme", themeSel.value);
});
async function swarm(){
  try{
    const s = await (await fetch("/api/swarm")).json();
    const co = s.company || {}; const b = s.build || {};
    $id("co-run").textContent = co.running || 0;
    $id("co-list").innerHTML = (co.agents||[]).map(a =>
      '<div class="agentrow"><span class="pill '+esc(a.status)+'">'+esc(a.status)+'</span> <b>'+esc(a.source==="claude"?"claude-code":a.source)+'</b> '+esc(a.kind)+' · '+esc(a.id)+(a.title?' · '+esc(a.title):'')+' · '+esc(a.ageMin)+'m</div>').join("") || '<div class="meta">no live agents</div>';
    $id("w-list").innerHTML = (s.workers||[]).map(w =>
      '<div class="agentrow"><span class="pill '+esc(w.status)+'">'+esc(w.status)+'</span> <b>'+esc(w.name)+'</b>'+(w.ageMin!=null?' · '+esc(w.ageMin)+'m':'')+(w.output?' · report '+esc(w.output):'')+(w.last?' · '+esc(w.last):'')+'</div>').join("") || '<div class="meta">no specialists</div>';
    $id("b-agents").textContent = b.agents ?? "–";
    $id("b-subs").textContent = b.subagents ?? "–";
    $id("b-tasks").textContent = b.taskCalls ?? "–";
    $id("b-val").textContent = b.validations ?? "–";
    $id("b-board").textContent = b.boardCards ?? "–";
    $id("b-steps").textContent = b.buildSteps ?? "–";
    const roles = b.roles || {};
    $id("b-roles").innerHTML = Object.entries(roles).map(([k,v]) => '<span class="role">'+esc(k)+' <b>'+esc(v)+'</b></span>').join("");
    const board = b.board || {};
    $id("b-boardbar").innerHTML = Object.entries(board).map(([k,v]) => '<span class="role">'+esc(k)+' <b>'+esc(v)+'</b></span>').join("");
    const tasks = b.tasks || [];
    $id("b-tasklist").innerHTML = '<div class="meta">build task ledger · '+tasks.length+' unique · '+(b.taskCalls||0)+' calls</div>' + tasks.map(t =>
      '<div class="agentrow"><span class="pill completed">task</span> <b>'+esc(t.description)+'</b> <span class="meta">×'+esc(t.count)+'</span></div>').join("");
  }catch(e){ $id("co-list").innerHTML = '<div class="meta">swarm error: '+esc(e.message)+'</div>'; }
}
swarm(); setInterval(swarm, 6000);
tick(); setInterval(tick, 6000);
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  if (req.url === "/api/swarm") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(readSwarm()));
    return;
  }
  if (req.url === "/api/state") {
    const [{ managers, counts }, recorder, match, git] = await Promise.all([
      Promise.resolve(readManagers()),
      readRecorder(),
      readMatch(),
      gitInfo(),
    ]);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ board: readBoard(), managers, counts, recorder, match, git, timeline: readTimeline(), updatedAt: Date.now() }));
    return;
  }
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end('{"ok":true}');
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(HTML);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`dashboard: http://127.0.0.1:${PORT}`);
  console.log(`sessions:  ${projectDir()}`);
});
