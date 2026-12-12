#!/usr/bin/env node
// Online SQLite backup via VACUUM INTO, with retention.
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [dbPath = "runtime/local/state.db", dir = "runtime/local/backups", keepArg = "48"] =
  process.argv.slice(2);
const keep = Number(keepArg);

if (!existsSync(dbPath)) {
  console.log(`no database yet: ${dbPath}`);
  process.exit(0);
}

mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const target = resolve(join(dir, `state-${stamp}.db`));

const db = new DatabaseSync(dbPath);
db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
db.close();

const files = readdirSync(dir)
  .filter((f) => f.startsWith("state-") && f.endsWith(".db"))
  .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs }))
  .sort((a, b) => b.t - a.t);
for (const { f } of files.slice(keep)) {
  unlinkSync(join(dir, f));
}

console.log(`backup ${target} (${files.length} kept)`);
