// Small HTTP surface so Azure and judges can see the ground segment is alive.
import http from "node:http";

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json" });
  res.end(payload);
}

export function startStatusServer({ port = 8080, store, upstream, startedAt = Date.now() }) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (url.pathname === "/health" || url.pathname === "/") {
        return json(res, 200, { ok: true });
      }

      if (url.pathname === "/status") {
        const telemetry = await store.latest("telemetry_pulse");
        return json(res, 200, {
          ok: true,
          uptime_s: Math.round((Date.now() - startedAt) / 1000),
          upstream,
          storage: process.env.DATABASE_URL ? "postgres" : "sqlite",
          packets: await store.count(),
          telemetry: await store.count("telemetry_pulse"),
          last_seq: await store.lastSeq(),
          last_tick: telemetry?.tick ?? telemetry?.data?.tick ?? null,
          cash_usd: telemetry?.cash_usd ?? telemetry?.data?.cash_usd ?? telemetry?.data?.cash ?? null,
        });
      }

      if (url.pathname === "/recent") {
        const kind = url.searchParams.get("kind") ?? "telemetry_pulse";
        const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50), 1), 500);
        const packets = await store.recent(kind, limit);
        return json(res, 200, { kind, count: packets.length, packets });
      }

      return json(res, 404, { error: "not found" });
    } catch (err) {
      return json(res, 500, { ok: false, error: err.message });
    }
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "0.0.0.0", () => {
      resolve({
        server,
        port: server.address().port,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}
