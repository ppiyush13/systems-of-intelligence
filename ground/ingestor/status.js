// Small HTTP surface so Azure and judges can see the ground segment is alive.
import http from "node:http";

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json" });
  res.end(payload);
}

export function startStatusServer({ port = 8080, store, upstream, startedAt = Date.now() }) {
  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
      return json(res, 200, { ok: true });
    }
    if (req.url === "/status") {
      const telemetry = store.latest("telemetry_pulse");
      return json(res, 200, {
        ok: true,
        uptime_s: Math.round((Date.now() - startedAt) / 1000),
        upstream,
        packets: store.count(),
        telemetry: store.count("telemetry_pulse"),
        last_seq: store.lastSeq(),
        last_tick: telemetry?.tick ?? null,
        cash_usd: telemetry?.cash_usd ?? null,
      });
    }
    return json(res, 404, { error: "not found" });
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
