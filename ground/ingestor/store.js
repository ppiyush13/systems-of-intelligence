// Pick the store from configuration: PostgreSQL when DATABASE_URL is set,
// otherwise local SQLite.
import { Store } from "./db.js";

export async function createStore({ dbPath = "runtime/state.db" } = {}) {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    const { PgStore } = await import("./pg.js");
    const store = new PgStore(databaseUrl);
    await store.init();
    console.log("[ingestor] using postgres");
    return store;
  }
  console.log("[ingestor] using sqlite");
  return new Store(dbPath);
}
