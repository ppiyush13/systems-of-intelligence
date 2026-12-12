import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_CONFIG, decide, mergeConfig, normalize } from "../ground/control/policy.js";
import { run } from "../ground/control/loop.js";
import { Store } from "../ground/ingestor/db.js";
import { createServer } from "../tools/mock-server/server.js";

const here = dirname(fileURLToPath(import.meta.url));
// Live samples in order: clear, caution, scrub. Never mutate these; clone first.
const FIXTURE = JSON.parse(readFileSync(join(here, "fixtures", "telemetry_live.json"), "utf8"));
const [CLEAR, CAUTION, SCRUB] = FIXTURE;

const clone = (packet) => structuredClone(packet);
const spotTrades = (actions) => actions.filter((a) => a.kind === "spot_trade");
const buys = (actions) => spotTrades(actions).filter((a) => a.delta_tonnes > 0);
const sells = (actions) => spotTrades(actions).filter((a) => a.delta_tonnes < 0);
const launches = (actions) => actions.filter((a) => a.kind === "launch_transit");

// Fuel-empty clear packet: the common starting point for fuel tests.
function clearEmpty() {
  return clone(CLEAR);
}

function tempStore(t) {
  const dir = mkdtempSync(join(tmpdir(), "gs-control-"));
  const dbPath = join(dir, "state.db");
  const store = new Store(dbPath);
  t.after(() => store.close());
  return { dbPath, store };
}

test("normalize reads the live fixture shape", () => {
  const n = normalize(clone(CLEAR));
  assert.equal(n.cash, 4000000);
  assert.equal(n.tick, CLEAR.tick);
  assert.equal(n.clearance, "clear");
  assert.equal(n.assemblies.length, 1);
  assert.equal(n.home, "earth_baikonur");
});

test("normalize reads the legacy flat shape and reports missing cash as null", () => {
  const legacy = normalize({ tick: 1, cash_usd: 100000, home_weather: "clear" });
  assert.equal(legacy.cash, 100000);
  assert.equal(legacy.clearance, "clear");

  const noCash = normalize({ tick: 1, home_weather: "clear" });
  assert.equal(noCash.cash, null);
});

test("live telemetry with cash in data.cash produces no set_policy and does buy fuel", () => {
  const actions = decide(clone(CLEAR));
  assert.equal(actions.some((a) => a.kind === "set_policy"), false);
  assert.deepEqual(
    actions.map((a) => a.kind),
    ["spot_trade", "spot_trade"],
  );
  assert.ok(buys(actions).length > 0);
});

test("fuel: empty clear assembly gets lox 78 and lch4 22 and no launch", () => {
  const actions = decide(clearEmpty());
  assert.deepEqual(actions, [
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lox", delta_tonnes: 78 },
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lch4", delta_tonnes: 22 },
  ]);
  assert.equal(launches(actions).length, 0);
});

test("fuel budget: cash above reserve buys floor(budget/unit) tonnes, below reserve buys nothing", () => {
  const p = clearEmpty();
  p.data.cash = 510000;
  // budget 10000, unit 332 USD/t -> floor(30.12) = 30 t
  assert.deepEqual(decide(p), [
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lox", delta_tonnes: 23.4 },
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lch4", delta_tonnes: 6.6 },
  ]);

  const poor = clearEmpty();
  poor.data.cash = 400000;
  assert.deepEqual(decide(poor), []);
});

test("fuel partial top-up: 60 t on board buys the missing 40 t", () => {
  const p = clearEmpty();
  p.data.assemblies[0].fuel_t = 60;
  const actions = decide(p);
  assert.deepEqual(actions, [
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lox", delta_tonnes: 31.2 },
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lch4", delta_tonnes: 8.8 },
  ]);
  const total = buys(actions).reduce((sum, a) => sum + a.delta_tonnes, 0);
  assert.equal(Math.round(total * 1000) / 1000, 40);
});

test("launch: 100 t on board in clear weather launches once, no spot trades", () => {
  const p = clearEmpty();
  p.data.assemblies[0].fuel_t = 100;
  const actions = decide(p);
  assert.equal(actions.length, 1);
  const [launch] = launches(actions);
  assert.equal(launch.assembly_id, "asm_starter_lifter_1");
  assert.ok(launch.launch_azimuth_deg >= 35 && launch.launch_azimuth_deg <= 95);
  assert.equal(spotTrades(actions).length, 0);
});

test("launch weather: scrub never launches; caution only with allowed_clearance", () => {
  const scrub = clone(SCRUB);
  scrub.data.assemblies[0].fuel_t = 100;
  assert.deepEqual(decide(scrub), []);

  const caution = clone(CAUTION);
  caution.data.assemblies[0].fuel_t = 100;
  assert.deepEqual(decide(caution), []);

  const cfg = mergeConfig({ launch: { allowed_clearance: ["clear", "caution"] } });
  const actions = decide(caution, cfg, {});
  assert.equal(launches(actions).length, 1);
  assert.equal(launches(actions)[0].assembly_id, "asm_starter_lifter_1");
});

test("launch still happens when cash is below the reserve", () => {
  const p = clearEmpty();
  p.data.assemblies[0].fuel_t = 100;
  p.data.cash = 100000;
  const actions = decide(p);
  assert.equal(launches(actions).length, 1);
  assert.equal(spotTrades(actions).length, 0);
});

test("not ready assemblies get no fuel and no launch", () => {
  const cases = {
    has_fault: (a) => {
      a.has_fault = true;
    },
    in_transit: (a) => {
      a.in_transit = true;
    },
    node_elsewhere: (a) => {
      a.node_id = "earth_cape_canaveral";
    },
    low_health: (a) => {
      a.health = 0.5;
    },
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const empty = clearEmpty();
    mutate(empty.data.assemblies[0]);
    assert.deepEqual(decide(empty), [], `${name}: fuel`);

    const full = clearEmpty();
    full.data.assemblies[0].fuel_t = 100;
    mutate(full.data.assemblies[0]);
    assert.deepEqual(decide(full), [], `${name}: launch`);
  }
});

test("queue gate: pending upstream commands block all decisions", () => {
  const p = clearEmpty();
  p.data.command_queue_len = 2;
  assert.deepEqual(decide(p), []);
});

test("unknown cash (no data.cash) is not permission to spend", () => {
  const p = clearEmpty();
  delete p.data.cash;
  assert.equal(normalize(p).cash, null);
  assert.deepEqual(decide(p), []);
});

test("sell: surplus above keep_t sells at the telemetry price, respecting floors and caps", () => {
  const base = clone(CLEAR);
  base.data.inventory = { water: 30, lox: 10 };
  base.data.prices = { water: 50 };
  const keepLox = { sell: { keep_t: { lox: 10 } } };

  const sold = decide(clone(base), mergeConfig(keepLox), {});
  assert.deepEqual(sells(sold), [{ kind: "spot_trade", node_id: "earth_baikonur", commodity: "water", delta_tonnes: -30 }]);

  const floored = mergeConfig({ sell: { keep_t: { lox: 10 }, min_price_usd: { water: 100 } } });
  assert.deepEqual(sells(decide(clone(base), floored, {})), []);

  const liquidate = clone(base);
  liquidate.data.cash = 100000;
  assert.deepEqual(
    sells(decide(liquidate, floored, {})),
    [{ kind: "spot_trade", node_id: "earth_baikonur", commodity: "water", delta_tonnes: -30 }],
  );

  const capped = mergeConfig({ sell: { keep_t: { lox: 10 }, max_t_per_tick: 5 } });
  assert.deepEqual(
    sells(decide(clone(base), capped, {})),
    [{ kind: "spot_trade", node_id: "earth_baikonur", commodity: "water", delta_tonnes: -5 }],
  );
});

test("cooldown: a repeat fuel decision within cooldown_ticks is suppressed, then allowed", () => {
  const memory = {};
  // fuel_t stays 0 in this test, so lift the unconfirmed-order guard to isolate cooldown.
  const cfg = mergeConfig({ fuel: { max_unconfirmed_orders: 100 } });
  const first = clearEmpty();
  first.tick = 100;
  assert.equal(decide(first, cfg, memory).length, 2);

  const soon = clearEmpty();
  soon.tick = 101;
  assert.deepEqual(decide(soon, cfg, memory), []);

  const later = clearEmpty();
  later.tick = 105;
  assert.equal(decide(later, cfg, memory).length, 2);
});

test("config override shapes the launch action and does not mutate DEFAULT_CONFIG", () => {
  const p = clearEmpty();
  p.data.assemblies[0].fuel_t = 100;
  const cfg = {
    launch: { kind: "launch_assembly", extra: { x: 1 }, launch_azimuth_deg: 60 },
  };
  assert.deepEqual(decide(p, cfg, {}), [
    {
      kind: "launch_assembly",
      assembly_id: "asm_starter_lifter_1",
      destination_node: "leo_return",
      launch_azimuth_deg: 60,
      x: 1,
    },
  ]);
  assert.equal(DEFAULT_CONFIG.launch.kind, "launch_transit");
  assert.deepEqual(DEFAULT_CONFIG.launch.extra, {});
  assert.equal(DEFAULT_CONFIG.launch.launch_azimuth_deg, null);
});

test("decide(null) returns no actions", () => {
  assert.deepEqual(decide(null), []);
});

test("loop live against the mock: two fuel trades are posted and the mock's fuel_t is 100", async (t) => {
  const app = createServer({ port: 0 });
  await app.listen();
  const base = `http://127.0.0.1:${app.server.address().port}`;
  t.after(() => app.close());

  const { dbPath, store } = tempStore(t);
  store.insert({ ...clone(CLEAR), stream_epoch: "e1" });

  const sent = await run({ dbPath, base, token: "sr-mock", live: true, once: true });
  assert.equal(sent, 2);

  const admin = await (await fetch(`${base}/v1/admin/state`)).json();
  assert.equal(admin.actions.length, 2);
  assert.equal(spotTrades(admin.actions).length, 2);
  assert.equal(admin.assemblies[0].fuel_t, 100);
});

test("loop dry-run never posts to the mock", async (t) => {
  const app = createServer({ port: 0 });
  await app.listen();
  const base = `http://127.0.0.1:${app.server.address().port}`;
  t.after(() => app.close());

  const { dbPath, store } = tempStore(t);
  store.insert({ ...clone(CLEAR), stream_epoch: "e1" });

  const sent = await run({ dbPath, base, token: "sr-mock", live: false, once: true });
  assert.equal(sent, 2);

  const admin = await (await fetch(`${base}/v1/admin/state`)).json();
  assert.equal(admin.actions.length, 0);
});

test("loop does not repost on the same tick", async (t) => {
  const app = createServer({ port: 0 });
  await app.listen();
  const base = `http://127.0.0.1:${app.server.address().port}`;
  t.after(() => app.close());

  const { dbPath, store } = tempStore(t);
  store.insert({ ...clone(CLEAR), stream_epoch: "e1" });

  const sent = await run({
    dbPath,
    base,
    token: "sr-mock",
    live: true,
    once: false,
    intervalMs: 5,
    maxIterations: 3,
  });
  assert.equal(sent, 2);

  const admin = await (await fetch(`${base}/v1/admin/state`)).json();
  assert.equal(admin.actions.length, 2);
});

test("unconfirmed guard: fuel_t never rises, so buying stops after one order", () => {
  const memory = {};
  const at = (tick) => {
    const p = clearEmpty();
    p.tick = tick;
    return p;
  };
  assert.equal(decide(at(100), DEFAULT_CONFIG, memory).length, 2);
  assert.deepEqual(decide(at(105), DEFAULT_CONFIG, memory), []);
  assert.deepEqual(decide(at(150), DEFAULT_CONFIG, memory), []);
});

test("unconfirmed guard: a rise in fuel_t confirms the order and buying resumes", () => {
  const memory = {};
  const first = clearEmpty();
  first.tick = 100;
  assert.deepEqual(decide(first, DEFAULT_CONFIG, memory), [
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lox", delta_tonnes: 78 },
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lch4", delta_tonnes: 22 },
  ]);

  const arrived = clearEmpty();
  arrived.tick = 105;
  arrived.data.assemblies[0].fuel_t = 60;
  assert.deepEqual(decide(arrived, DEFAULT_CONFIG, memory), [
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lox", delta_tonnes: 31.2 },
    { kind: "spot_trade", node_id: "earth_baikonur", commodity: "lch4", delta_tonnes: 8.8 },
  ]);

  const stalled = clearEmpty();
  stalled.tick = 110;
  stalled.data.assemblies[0].fuel_t = 60;
  assert.deepEqual(decide(stalled, DEFAULT_CONFIG, memory), []);
});

test("unconfirmed guard works when the packet has no tick", () => {
  const memory = {};
  const noTick = () => {
    const p = clearEmpty();
    delete p.tick;
    delete p.data.tick;
    return p;
  };
  assert.equal(normalize(noTick()).tick, null);
  assert.equal(decide(noTick(), DEFAULT_CONFIG, memory).length, 2);
  assert.deepEqual(decide(noTick(), DEFAULT_CONFIG, memory), []);
});

test("unconfirmed guard honours max_unconfirmed_orders: 2 allows a second order", () => {
  const memory = {};
  const cfg = mergeConfig({ fuel: { max_unconfirmed_orders: 2 } });
  const at = (tick) => {
    const p = clearEmpty();
    p.tick = tick;
    return p;
  };
  assert.equal(decide(at(100), cfg, memory).length, 2);
  assert.equal(decide(at(105), cfg, memory).length, 2);
  assert.deepEqual(decide(at(110), cfg, memory), []);
});
