// SQLite storage for the company stream. Packets are keyed by
// (stream_epoch, seq), so replays and reconnects are idempotent.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS packets (
  stream_epoch TEXT NOT NULL,
  seq          INTEGER NOT NULL,
  kind         TEXT NOT NULL,
  tick         INTEGER,
  payload      TEXT NOT NULL,
  received_at  TEXT NOT NULL,
  PRIMARY KEY (stream_epoch, seq)
);
CREATE INDEX IF NOT EXISTS packets_kind_tick ON packets(kind, tick);
CREATE TABLE IF NOT EXISTS cursor (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  stream_epoch TEXT,
  last_seq     INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO cursor (id, stream_epoch, last_seq) VALUES (1, NULL, 0);
`;

export class Store {
  constructor(path) {
    if (path !== ":memory:") {
      mkdirSync(dirname(path), { recursive: true });
    }
    this.db = new DatabaseSync(path);
    this.db.exec("PRAGMA journal_mode=WAL;");
    this.db.exec(SCHEMA);
  }

  insert(packet) {
    const stmt = this.db.prepare(
      `INSERT OR IGNORE INTO packets(stream_epoch, seq, kind, tick, payload, received_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const result = stmt.run(
      packet.stream_epoch ?? "",
      Number(packet.seq ?? 0),
      packet.kind ?? "unknown",
      Number(packet.tick ?? 0),
      JSON.stringify(packet),
      new Date().toISOString(),
    );
    return result.changes > 0;
  }

  setCursor(epoch, seq) {
    this.db
      .prepare("UPDATE cursor SET stream_epoch = ?, last_seq = ? WHERE id = 1")
      .run(epoch ?? null, Number(seq));
  }

  lastSeq() {
    const row = this.db.prepare("SELECT last_seq FROM cursor WHERE id = 1").get();
    return row ? Number(row.last_seq) : 0;
  }

  count(kind = null) {
    const row = kind
      ? this.db.prepare("SELECT COUNT(*) AS n FROM packets WHERE kind = ?").get(kind)
      : this.db.prepare("SELECT COUNT(*) AS n FROM packets").get();
    return Number(row.n);
  }

  latest(kind) {
    const row = this.db
      .prepare("SELECT payload FROM packets WHERE kind = ? ORDER BY seq DESC LIMIT 1")
      .get(kind);
    return row ? JSON.parse(row.payload) : null;
  }

  recent(kind, limit = 50) {
    const rows = this.db
      .prepare("SELECT payload FROM packets WHERE kind = ? ORDER BY seq DESC LIMIT ?")
      .all(kind, limit);
    return rows.map((row) => JSON.parse(row.payload));
  }

  close() {
    this.db.close();
  }
}
