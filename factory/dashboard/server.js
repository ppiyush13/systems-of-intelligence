// Read-only factory dashboard. Serves a small HTML page plus /api/state.
import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude-console");
const PORT = Number(process.env.DASHBOARD_PORT ?? 13000);
const STATUS_URL = process.env.RECORDER_STATUS_URL ?? "http://127.0.0.1:8081";
const MATCH_URL = process.env.MATCH_URL ?? "https://space-race.durableintel.com";
const DIRS = ["todo", "in-progress", "in-review", "blocked", "done"];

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

  const active = managers
    .filter((m) => m.orchestrators.length || m.workers.length)
    .sort((a, b) => b.mtime - a.mtime)
    .slice(0, 5);

  const counts = {
    managers: active.length,
    orchestrators: active.reduce((n, m) => n + m.orchestrators.length, 0),
    workers: active.reduce(
      (n, m) => n + m.orchestrators.reduce((k, o) => k + o.workers.length, 0) + m.workers.length,
      0,
    ),
  };
  return { managers: active, counts };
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
:root{--bg:#0b0f14;--card:#121821;--line:#223041;--text:#dbe7f3;--dim:#7f93a8;--ok:#4ade80;--warn:#fbbf24;--bad:#f87171;--accent:#60a5fa}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace}
header{display:flex;gap:18px;align-items:baseline;padding:14px 18px;border-bottom:1px solid var(--line);flex-wrap:wrap}
h1{font-size:15px;margin:0;letter-spacing:.08em;color:var(--accent)}
.stat{color:var(--dim)}.stat b{color:var(--text)}
main{padding:14px 18px;display:grid;gap:14px}
.board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;height:min(56vh,540px);min-height:220px}
.col{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.col::-webkit-scrollbar{width:8px}.col::-webkit-scrollbar-thumb{background:var(--line);border-radius:4px}
.col h2{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--dim);margin:0 0 6px}
.task{border-left:2px solid var(--line);padding:3px 6px;margin:4px 0;background:#0e141c;border-radius:3px}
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
.snippet{color:#b9c9d9;font-size:11px;max-height:42px;overflow:hidden}
footer{color:var(--dim);padding:0 18px 18px;font-size:11px}
</style></head><body>
<header><h1>ORBITAL FOUNDRY · FACTORY</h1><div class="stat">managers <b id="cm">–</b> · orchestrators <b id="co">–</b> · workers <b id="cw">–</b></div><div class="stat">match <b id="mtick">–</b> · <b id="mpause">–</b></div><div class="stat">recorder <b id="rpackets">–</b> packets · tick <b id="rtick">–</b></div><div class="stat">cash <b id="cash">–</b> · weather <b id="weather">–</b></div><div class="stat">git <b id="git">–</b></div></header>
<main><section class="board" id="board"></section><section id="managers"></section></main>
<footer>auto-refresh 3s · <span id="updated">–</span></footer>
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
    git.textContent = (s.git?.commit ?? "–") + (s.git?.dirty ? " (dirty)" : "");
    const keep = [...board.querySelectorAll(".col")].map(c => c.scrollTop);
    board.innerHTML = ["todo","in-progress","in-review","blocked","done"].map(d =>
      '<div class="col"><h2>'+esc(d)+' ('+(s.board[d]?.length??0)+')</h2>'+
      (s.board[d]??[]).map(t => '<div class="task"><b>'+esc(t.id)+'</b> <span>'+esc(t.priority)+'</span><br>'+esc(t.title)+'</div>').join("")+'</div>').join("");
    [...board.querySelectorAll(".col")].forEach((c,i) => { c.scrollTop = keep[i] ?? 0; });
    managers.innerHTML = (s.managers??[]).map(m => '<div class="manager">'+head("manager",m)+body(m)+
      m.orchestrators.map(o => '<div class="orch">'+head("orchestrator",o)+body(o)+
        o.workers.map(w => '<div class="worker">'+head("worker",w)+body(w)+'</div>').join("")+'</div>').join("")+
      m.workers.map(w => '<div class="worker orphan">'+head("worker (direct)",w)+body(w)+'</div>').join("")+
      '</div>').join("");
    updated.textContent = new Date(s.updatedAt).toLocaleTimeString();
  }catch(e){ updated.textContent = "dashboard error: "+e.message; }
}
tick(); setInterval(tick, 3000);
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  if (req.url === "/api/state") {
    const [{ managers, counts }, recorder, match, git] = await Promise.all([
      Promise.resolve(readManagers()),
      readRecorder(),
      readMatch(),
      gitInfo(),
    ]);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ board: readBoard(), managers, counts, recorder, match, git, updatedAt: Date.now() }));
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
