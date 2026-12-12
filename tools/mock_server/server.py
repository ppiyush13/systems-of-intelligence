"""Minimal stand-in for the Space Race match server.

Implements just enough of the documented surface to develop the ground segment
offline: catalog, whoami, ws-ticket, actions, HTTP cursor, and a WebSocket
stream. It is intentionally small and is not a physics simulator.
"""
from __future__ import annotations

import asyncio
import json
import secrets
from collections import deque
from datetime import datetime, timezone

from aiohttp import WSMsgType, web

EPOCH = "mock-epoch-1"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class State:
    def __init__(self) -> None:
        self.tick = 0
        self.seq = 0
        self.cash = 4_000_000.0
        self.tickets: set[str] = set()
        self.clients: set[web.WebSocketResponse] = set()
        self.ring: deque[dict] = deque(maxlen=16)
        self.actions: list[dict] = []

    def packet(self, kind: str, **fields) -> dict:
        self.seq += 1
        pkt = {
            "kind": kind,
            "stream_epoch": EPOCH,
            "seq": self.seq,
            "tick": self.tick,
            "ts": _now(),
        }
        pkt.update(fields)
        self.ring.append(pkt)
        return pkt

    async def broadcast(self, pkt: dict) -> None:
        dead = []
        for ws in list(self.clients):
            try:
                await ws.send_json(pkt)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.clients.discard(ws)


STATE = State()


async def health(request: web.Request) -> web.Response:
    return web.json_response(
        {"ok": True, "world_id": "mock", "tick": STATE.tick, "tick_ms": 1000}
    )


async def catalog(request: web.Request) -> web.Response:
    return web.json_response(
        {
            "spaceports": [
                {
                    "id": "earth_cape_canaveral",
                    "lat_deg": 28.57,
                    "min_azimuth_deg": 35.0,
                    "max_azimuth_deg": 120.0,
                }
            ],
            "orbital_elements": {
                "earth": {"mu_m3_s2": 3.986004418e14, "radius_m": 6378137.0}
            },
            "modules": [],
            "commodities": ["lox", "lch4", "lh2"],
        }
    )


async def whoami(request: web.Request) -> web.Response:
    return web.json_response(
        {
            "company_id": "co_mock",
            "name": "Mock Co",
            "tick": STATE.tick,
            "cash_usd": STATE.cash,
            "home_spaceport_id": "earth_cape_canaveral",
            "home_spaceport": {
                "id": "earth_cape_canaveral",
                "lat_deg": 28.57,
                "min_azimuth_deg": 35.0,
                "max_azimuth_deg": 120.0,
                "weather": "clear",
            },
            "stream_latest_seq": STATE.seq,
        }
    )


async def ws_ticket(request: web.Request) -> web.Response:
    ticket = "wst-" + secrets.token_urlsafe(12)
    STATE.tickets.add(ticket)
    return web.json_response({"ticket": ticket, "expires_in": 60})


async def actions(request: web.Request) -> web.Response:
    body = await request.json()
    batch = body.get("actions", [])
    STATE.actions.extend(batch)
    pkt = STATE.packet(
        "action_receipt",
        ok=True,
        summary="%d queued" % len(batch),
        command_id=body.get("idempotency_key", ""),
    )
    await STATE.broadcast(pkt)
    return web.json_response({"ok": True, "queued": len(batch), "deduplicated": False})


async def stream(request: web.Request) -> web.Response:
    after = int(request.query.get("after_seq", "0"))
    packets = [p for p in STATE.ring if p["seq"] > after]
    return web.json_response(
        {
            "stream_epoch": EPOCH,
            "min_available_seq": STATE.ring[0]["seq"] if STATE.ring else 0,
            "latest_seq": STATE.seq,
            "has_more": False,
            "packets": packets,
        }
    )


async def ws_stream(request: web.Request) -> web.WebSocketResponse:
    ticket = request.query.get("ticket", "")
    if ticket not in STATE.tickets:
        raise web.HTTPForbidden(text="bad or reused ticket")
    STATE.tickets.discard(ticket)

    after = int(request.query.get("after_seq", "0"))
    ws = web.WebSocketResponse(heartbeat=30)
    await ws.prepare(request)
    STATE.clients.add(ws)
    await ws.send_json(
        {"kind": "hello", "stream_epoch": EPOCH, "seq": STATE.seq, "tick": STATE.tick}
    )
    for pkt in list(STATE.ring):
        if pkt["seq"] > after:
            await ws.send_json(pkt)
    try:
        async for msg in ws:
            if msg.type == WSMsgType.ERROR:
                break
    finally:
        STATE.clients.discard(ws)
    return ws


async def _ticker(app: web.Application) -> None:
    while True:
        await asyncio.sleep(1)
        STATE.tick += 1
        pkt = STATE.packet(
            "telemetry_pulse",
            company_id="co_mock",
            cash_usd=STATE.cash,
            home_weather="clear",
        )
        await STATE.broadcast(pkt)


async def _start(app: web.Application) -> None:
    app["ticker"] = asyncio.create_task(_ticker(app))


async def _stop(app: web.Application) -> None:
    task = app.get("ticker")
    if task:
        task.cancel()


def create_app() -> web.Application:
    app = web.Application()
    app.router.add_get("/v1/health", health)
    app.router.add_get("/v1/catalog", catalog)
    app.router.add_get("/v1/company/whoami", whoami)
    app.router.add_post("/v1/company/ws-ticket", ws_ticket)
    app.router.add_post("/v1/company/actions", actions)
    app.router.add_get("/v1/company/stream", stream)
    app.router.add_get("/ws/company/stream", ws_stream)
    app.on_startup.append(_start)
    app.on_cleanup.append(_stop)
    return app


def run(host: str = "127.0.0.1", port: int = 8787) -> None:
    web.run_app(create_app(), host=host, port=port, print=None)


if __name__ == "__main__":
    run()
