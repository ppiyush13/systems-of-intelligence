// PostgreSQL store for the company stream. Same contract as the SQLite store.
import pg from "pg";

const { Pool } = pg;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS packets (
  stream_epoch TEXT NOT NULL,
  seq          BIGINT NOT NULL,
  kind         TEXT NOT NULL,
  tick         BIGINT,
  payload      JSONB NOT NULL,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (stream_epoch, seq)
);
CREATE INDEX IF NOT EXISTS packets_kind_tick ON packets(kind, tick);
CREATE TABLE IF NOT EXISTS cursor (
  id           INTEGER PRIMARY KEY CHECK (id = 1),
  stream_epoch TEXT,
  last_seq     BIGINT NOT NULL DEFAULT 0
);
INSERT INTO cursor (id, stream_epoch, last_seq) VALUES (1, NULL, 0)
  ON CONFLICT (id) DO NOTHING;
`;

export class PgStore {
  constructor(connectionString) {
    this.pool = new Pool({
      connectionString,
      max: 4,
      ssl: connectionString.includes("sslmode=disable") ? false : { rejectUnauthorized: false },
    });
  }

  async init() {
    await this.pool.query(SCHEMA);
  }

  async insert(packet) {
    const result = await this.pool.query(
      `INSERT INTO packets(stream_epoch, seq, kind, tick, payload)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       ON CONFLICT (stream_epoch, seq) DO NOTHING`,
      [
        packet.stream_epoch ?? "",
        Number(packet.seq ?? 0),
        packet.kind ?? "unknown",
        Number(packet.tick ?? 0),
        JSON.stringify(packet),
      ],
    );
    return result.rowCount > 0;
  }

  async setCursor(epoch, seq) {
    await this.pool.query(
      `INSERT INTO cursor (id, stream_epoch, last_seq) VALUES (1, $1, $2)
       ON CONFLICT (id) DO UPDATE SET stream_epoch = $1, last_seq = $2`,
      [epoch ?? null, Number(seq)],
    );
  }

  async lastSeq() {
    const result = await this.pool.query("SELECT last_seq FROM cursor WHERE id = 1");
    return result.rows[0] ? Number(result.rows[0].last_seq) : 0;
  }

  async count(kind = null) {
    const result = kind
      ? await this.pool.query("SELECT COUNT(*)::int AS n FROM packets WHERE kind = $1", [kind])
      : await this.pool.query("SELECT COUNT(*)::int AS n FROM packets");
    return Number(result.rows[0].n);
  }

  async latest(kind) {
    const result = await this.pool.query(
      "SELECT payload FROM packets WHERE kind = $1 ORDER BY seq DESC LIMIT 1",
      [kind],
    );
    return result.rows[0]?.payload ?? null;
  }

  async recent(kind, limit = 50) {
    const result = await this.pool.query(
      "SELECT payload FROM packets WHERE kind = $1 ORDER BY seq DESC LIMIT $2",
      [kind, limit],
    );
    return result.rows.map((row) => row.payload);
  }

  async close() {
    await this.pool.end();
  }
}
