"""SQLite storage for the company stream.

Packets are keyed by (stream_epoch, seq) so replays and reconnects are
idempotent. WAL keeps a reader from blocking the ingestor.
"""
from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCHEMA = """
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
"""


class Store:
    def __init__(self, path: str) -> None:
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(path)
        self.conn.execute("PRAGMA journal_mode=WAL")
        self.conn.executescript(SCHEMA)
        self.conn.commit()

    def insert(self, pkt: dict[str, Any]) -> bool:
        cur = self.conn.execute(
            "INSERT OR IGNORE INTO packets(stream_epoch, seq, kind, tick, payload, received_at)"
            " VALUES (?, ?, ?, ?, ?, ?)",
            (
                pkt.get("stream_epoch", ""),
                int(pkt.get("seq", 0)),
                pkt.get("kind", "unknown"),
                int(pkt.get("tick", 0) or 0),
                json.dumps(pkt, sort_keys=True),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
        self.conn.commit()
        return cur.rowcount > 0

    def set_cursor(self, epoch: str | None, seq: int) -> None:
        self.conn.execute(
            "UPDATE cursor SET stream_epoch = ?, last_seq = ? WHERE id = 1",
            (epoch, seq),
        )
        self.conn.commit()

    def last_seq(self) -> int:
        row = self.conn.execute("SELECT last_seq FROM cursor WHERE id = 1").fetchone()
        return int(row[0]) if row else 0

    def count(self, kind: str | None = None) -> int:
        if kind:
            row = self.conn.execute(
                "SELECT COUNT(*) FROM packets WHERE kind = ?", (kind,)
            ).fetchone()
        else:
            row = self.conn.execute("SELECT COUNT(*) FROM packets").fetchone()
        return int(row[0])

    def latest(self, kind: str) -> dict | None:
        row = self.conn.execute(
            "SELECT payload FROM packets WHERE kind = ? ORDER BY seq DESC LIMIT 1",
            (kind,),
        ).fetchone()
        return json.loads(row[0]) if row else None

    def close(self) -> None:
        self.conn.close()
