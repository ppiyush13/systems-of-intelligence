// Slow strategy layer (placeholder). Runs against your own database, not the
// live tick loop. Add Claude/Durable calls here later.
export async function plan(store) {
  const telemetry = store.latest("telemetry_pulse");
  return { actions: [], telemetry };
}
