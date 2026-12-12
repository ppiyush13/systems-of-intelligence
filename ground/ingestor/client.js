// Space Race stream client: ticket, WebSocket, gap backfill.
import WebSocket from "ws";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function baseUrl(base) {
  return base.replace(/\/+$/, "");
}

export async function getTicket(base, token) {
  const res = await fetch(`${baseUrl(base)}/v1/company/ws-ticket`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: "{}",
  });
  if (!res.ok) throw new Error(`ticket request failed: ${res.status}`);
  return (await res.json()).ticket;
}

export async function httpBackfill(base, token, afterSeq) {
  const res = await fetch(
    `${baseUrl(base)}/v1/company/stream?after_seq=${afterSeq}&limit=200`,
    { headers: { authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`backfill failed: ${res.status}`);
  return (await res.json()).packets ?? [];
}

export function wsUrl(base) {
  const url = baseUrl(base);
  if (url.startsWith("https://")) return `wss://${url.slice("https://".length)}`;
  if (url.startsWith("http://")) return `ws://${url.slice("http://".length)}`;
  return url;
}

async function storePacket(store, packet) {
  await store.insert(packet);
  await store.setCursor(packet.stream_epoch, Number(packet.seq));
}

/** Stream packets into the store until maxTicks telemetry pulses. */
export async function ingest(base, token, store, { maxTicks = null, onTick = null } = {}) {
  let ticks = 0;

  for (;;) {
    const after = await store.lastSeq();
    try {
      const ticket = await getTicket(base, token);
      const uri = `${wsUrl(base)}/ws/company/stream?ticket=${encodeURIComponent(ticket)}&after_seq=${after}`;

      const reached = await new Promise((resolve, reject) => {
        const ws = new WebSocket(uri);
        ws.on("message", (data) => {
          (async () => {
            try {
              const packet = JSON.parse(data.toString());
              if (packet.kind === "hello") return;
              await storePacket(store, packet);
              if (packet.kind === "telemetry_pulse") {
                ticks += 1;
                if (onTick) onTick(packet);
                if (maxTicks && ticks >= maxTicks) {
                  ws.close();
                  resolve(true);
                }
              }
            } catch (err) {
              reject(err);
            }
          })();
        });
        ws.on("error", reject);
        ws.on("close", () => resolve(false));
      });

      if (reached) return ticks;
      await sleep(500);
    } catch (err) {
      console.error("[ingestor] reconnecting:", err.message);
      try {
        for (const packet of await httpBackfill(base, token, await store.lastSeq())) {
          await storePacket(store, packet);
        }
      } catch (err2) {
        console.error("[ingestor] backfill failed:", err2.message);
      }
      await sleep(1000);
    }
  }
}
