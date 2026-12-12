// Post action batches. HTTP 200 means queued, not executed; receipts arrive on
// the stream. Retries are safe because every batch carries an idempotency key.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function postActions(base, token, actions, idempotencyKey, { retries = 3 } = {}) {
  const body = JSON.stringify({ idempotency_key: idempotencyKey, actions });
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(`${base.replace(/\/+$/, "")}/v1/company/actions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body,
      });
      if (res.ok) return await res.json();
      lastError = new Error(`actions failed: ${res.status}`);
      if (res.status < 500) throw lastError;
    } catch (err) {
      lastError = err;
    }
    if (attempt < retries) await sleep(250 * (attempt + 1));
  }
  throw lastError;
}
