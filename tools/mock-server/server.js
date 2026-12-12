// Minimal stand-in for the Space Race match server: catalog, whoami,
// ws-ticket, actions, HTTP cursor, and a WebSocket stream. Not a physics sim.
import { randomBytes } from "node:crypto";
import http from "node:http";
import { WebSocketServer } from "ws";

export const EPOCH = "mock-epoch-1";

class State {
  constructor() {
    this.tick = 0;
    this.seq = 0;
    this.cash = 4000000;
    this.tickets = new Set();
    this.clients = new Set();
    this.ring = [];
    this.actions = [];
  }

  packet(kind, fields = {}) {
    this.seq += 1;
    const packet = {
      kind,
      stream_epoch: EPOCH,
      seq: this.seq,
      tick: this.tick,
      ts: new Date().toISOString(),
      ...fields,
    };
    this.ring.push(packet);
    if (this.ring.length > 16) this.ring.shift();
    return packet;
  }

  broadcast(packet) {
    const message = JSON.stringify(packet);
    for (const ws of this.clients) {
      try {
        ws.send(message);
      } catch {
        this.clients.delete(ws);
      }
    }
  }
}

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json" });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const PRICES = { lox: 200, lch4: 800, lh2: 5000, rp1: 700, xenon: 120000 };

function applyAction(state, action) {
  if (action.kind === "spot_trade") {
    const price = PRICES[action.commodity] ?? 0;
    state.cash -= Number(action.delta_tonnes ?? 0) * price;
  }
}

export function createServer({ host = "127.0.0.1", port = 8787 } = {}) {
  const state = new State();
  const wss = new WebSocketServer({ noServer: true });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);

    if (req.method === "GET" && url.pathname === "/v1/health") {
      return json(res, 200, { ok: true, world_id: "mock", tick: state.tick, tick_ms: 1000 });
    }

    if (req.method === "GET" && url.pathname === "/v1/catalog") {
      return json(res, 200, {
        spaceports: [
          {
            id: "earth_cape_canaveral",
            lat_deg: 28.57,
            min_azimuth_deg: 35,
            max_azimuth_deg: 120,
          },
        ],
        orbital_elements: { earth: { mu_m3_s2: 3.986004418e14, radius_m: 6378137 } },
        modules: [],
        commodities: ["lox", "lch4", "lh2"],
      });
    }

    if (req.method === "GET" && url.pathname === "/v1/company/whoami") {
      return json(res, 200, {
        company_id: "co_mock",
        name: "Mock Co",
        tick: state.tick,
        cash_usd: state.cash,
        home_spaceport_id: "earth_cape_canaveral",
        home_spaceport: {
          id: "earth_cape_canaveral",
          lat_deg: 28.57,
          min_azimuth_deg: 35,
          max_azimuth_deg: 120,
          weather: "clear",
        },
        stream_latest_seq: state.seq,
      });
    }

    if (req.method === "POST" && url.pathname === "/v1/company/ws-ticket") {
      const ticket = `wst-${randomBytes(12).toString("base64url")}`;
      state.tickets.add(ticket);
      return json(res, 200, { ticket, expires_in: 60 });
    }

    if (req.method === "POST" && url.pathname === "/v1/company/actions") {
      let body = {};
      try {
        body = await readBody(req);
      } catch {
        return json(res, 400, { ok: false, error: "bad json" });
      }
      const batch = body.actions ?? [];
      for (const action of batch) {
        state.actions.push(action);
        applyAction(state, action);
      }
      const packet = state.packet("action_receipt", {
        ok: true,
        summary: `${batch.length} queued`,
        command_id: body.idempotency_key ?? "",
      });
      state.broadcast(packet);
      return json(res, 200, { ok: true, queued: batch.length, deduplicated: false });
    }

    if (req.method === "GET" && url.pathname === "/v1/admin/state") {
      return json(res, 200, {
        tick: state.tick,
        seq: state.seq,
        cash: state.cash,
        actions: state.actions,
      });
    }

    if (req.method === "GET" && url.pathname === "/v1/company/stream") {
      const after = Number(url.searchParams.get("after_seq") ?? 0);
      const packets = state.ring.filter((packet) => packet.seq > after);
      return json(res, 200, {
        stream_epoch: EPOCH,
        min_available_seq: state.ring[0]?.seq ?? 0,
        latest_seq: state.seq,
        has_more: false,
        packets,
      });
    }

    return json(res, 404, { error: "not found" });
  });

  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
    if (url.pathname !== "/ws/company/stream") {
      socket.destroy();
      return;
    }
    const ticket = url.searchParams.get("ticket") ?? "";
    if (!state.tickets.has(ticket)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }
    state.tickets.delete(ticket);

    wss.handleUpgrade(req, socket, head, (ws) => {
      const after = Number(url.searchParams.get("after_seq") ?? 0);
      state.clients.add(ws);
      ws.send(
        JSON.stringify({ kind: "hello", stream_epoch: EPOCH, seq: state.seq, tick: state.tick }),
      );
      for (const packet of state.ring) {
        if (packet.seq > after) ws.send(JSON.stringify(packet));
      }
      ws.on("close", () => state.clients.delete(ws));
      ws.on("error", () => state.clients.delete(ws));
    });
  });

  const timer = setInterval(() => {
    state.tick += 1;
    const packet = state.packet("telemetry_pulse", {
      company_id: "co_mock",
      cash_usd: state.cash,
      home_weather: "clear",
    });
    state.broadcast(packet);
  }, 1000);

  server.on("close", () => clearInterval(timer));

  return {
    server,
    state,
    listen: () =>
      new Promise((resolve) => {
        server.listen(port, host, () => resolve({ host, port }));
      }),
    close: () => {
      clearInterval(timer);
      for (const ws of state.clients) ws.terminate();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}
