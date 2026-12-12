"""Space Race stream client: ticket, WebSocket, gap backfill."""
from __future__ import annotations

import asyncio
import json
import urllib.request
from typing import Callable

import websockets

from .db import Store


def _post_json(url: str, payload: dict, token: str | None = None) -> dict:
    data = json.dumps(payload).encode()
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, method="POST", headers=headers)
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read())


def _get_json(url: str, token: str | None = None) -> dict:
    headers = {}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read())


def get_ticket(base: str, token: str) -> str:
    return _post_json(base.rstrip("/") + "/v1/company/ws-ticket", {}, token)["ticket"]


def http_backfill(base: str, token: str, after_seq: int) -> list[dict]:
    body = _get_json(
        base.rstrip("/") + "/v1/company/stream?after_seq=%d&limit=200" % after_seq,
        token,
    )
    return body.get("packets", [])


def ws_url(base: str) -> str:
    url = base.rstrip("/")
    if url.startswith("https://"):
        return "wss://" + url[len("https://") :]
    if url.startswith("http://"):
        return "ws://" + url[len("http://") :]
    return url


async def ingest(
    base: str,
    token: str,
    store: Store,
    max_ticks: int | None = None,
    on_tick: Callable[[dict], None] | None = None,
) -> int:
    """Stream packets into the store until max_ticks telemetry pulses."""
    ticks = 0
    while True:
        after = store.last_seq()
        try:
            ticket = get_ticket(base, token)
            uri = "%s/ws/company/stream?ticket=%s&after_seq=%d" % (
                ws_url(base),
                ticket,
                after,
            )
            async with websockets.connect(uri, ping_interval=20) as ws:
                async for raw in ws:
                    pkt = json.loads(raw)
                    if pkt.get("kind") == "hello":
                        continue
                    store.insert(pkt)
                    store.set_cursor(pkt.get("stream_epoch"), int(pkt.get("seq", 0)))
                    if pkt.get("kind") == "telemetry_pulse":
                        ticks += 1
                        if on_tick:
                            on_tick(pkt)
                        if max_ticks and ticks >= max_ticks:
                            return ticks
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # reconnect is expected
            print("[ingestor] reconnecting:", exc)
            try:
                for pkt in http_backfill(base, token, store.last_seq()):
                    store.insert(pkt)
                    store.set_cursor(pkt.get("stream_epoch"), int(pkt.get("seq", 0)))
            except Exception as exc2:
                print("[ingestor] backfill failed:", exc2)
            await asyncio.sleep(1)
