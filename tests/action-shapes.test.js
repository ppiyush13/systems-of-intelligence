import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_CONFIG, decide, mergeConfig } from "../ground/control/policy.js";

const here = dirname(fileURLToPath(import.meta.url));
// Live samples in order: clear, caution, scrub. Never mutate these; clone first.
const FIXTURE = JSON.parse(readFileSync(join(here, "fixtures", "telemetry_live.json"), "utf8"));
const [CLEAR, CAUTION] = FIXTURE;

const clone = (packet) => structuredClone(packet);
const spotTrades = (actions) => actions.filter((a) => a.kind === "spot_trade");
const launches = (actions) => actions.filter((a) => a.kind === "launch_transit");
const HOME = "earth_baikonur";

function clearLaunchable() {
  const p = clone(CLEAR);
  p.data.assemblies[0].fuel_t = 100;
  return p;
}

test("launch emits launch_transit with exactly the ICD keys", () => {
  const actions = decide(clearLaunchable(), DEFAULT_CONFIG, {});
  assert.equal(actions.length, 1);
  const [action] = actions;
  assert.equal(action.kind, "launch_transit");
  assert.equal(actions.some((a) => a.kind === "launch"), false);
  assert.deepEqual(Object.keys(action).sort(), [
    "assembly_id",
    "destination_node",
    "kind",
    "launch_azimuth_deg",
  ]);
  assert.equal(action.destination_node, "leo_return");
  assert.equal(typeof action.launch_azimuth_deg, "number");
  assert.ok(Number.isFinite(action.launch_azimuth_deg));
  assert.ok(action.launch_azimuth_deg >= 35 && action.launch_azimuth_deg <= 95);
  assert.equal("azimuth_deg" in action, false);
});

test("DEFAULT_CONFIG.launch uses launch_transit and has no azimuth_deg key", () => {
  assert.equal(DEFAULT_CONFIG.launch.kind, "launch_transit");
  assert.equal("azimuth_deg" in DEFAULT_CONFIG.launch, false);
});

test("config override of destination_node and launch_azimuth_deg is reflected in the action", () => {
  const cfg = mergeConfig({ launch: { destination_node: "sso_polar", launch_azimuth_deg: 60 } });
  const [action] = launches(decide(clearLaunchable(), cfg, {}));
  assert.equal(action.destination_node, "sso_polar");
  assert.equal(action.launch_azimuth_deg, 60);
});

test("null or empty destination_node emits no launch action", () => {
  for (const destination_node of [null, ""]) {
    const cfg = mergeConfig({ launch: { destination_node } });
    const actions = decide(clearLaunchable(), cfg, {});
    assert.equal(launches(actions).length, 0, `destination_node ${JSON.stringify(destination_node)}`);
  }
});

test("fuel buys carry node_id = home spaceport and the ICD keys", () => {
  const actions = spotTrades(decide(clone(CLEAR), DEFAULT_CONFIG, {}));
  assert.ok(actions.length > 0);
  for (const action of actions) {
    assert.equal(action.node_id, HOME);
    assert.deepEqual(Object.keys(action).sort(), ["commodity", "delta_tonnes", "kind", "node_id"]);
  }
});

test("sell carries node_id = home spaceport", () => {
  const p = clone(CLEAR);
  p.data.inventory = { water: 30 };
  p.data.prices = { water: 50 };
  const sells = spotTrades(decide(p, DEFAULT_CONFIG, {})).filter((a) => a.delta_tonnes < 0);
  assert.equal(sells.length, 1);
  assert.equal(sells[0].node_id, HOME);
});

test("node_id falls back to 'earth' when telemetry has no home spaceport", () => {
  const p = clone(CLEAR);
  delete p.data.home_spaceport_id;
  const actions = spotTrades(decide(p, DEFAULT_CONFIG, {}));
  assert.ok(actions.length > 0);
  for (const action of actions) assert.equal(action.node_id, "earth");
});

test("sweep: every emitted action matches the ICD and both kinds appear", () => {
  const scenarios = [];

  const empty = clone(CLEAR);
  scenarios.push({ name: "empty fuel", packet: empty, cfg: DEFAULT_CONFIG });

  scenarios.push({ name: "full fuel", packet: clearLaunchable(), cfg: DEFAULT_CONFIG });

  const inventory = clone(CLEAR);
  inventory.data.inventory = { water: 30 };
  inventory.data.prices = { water: 50 };
  scenarios.push({ name: "inventory to sell", packet: inventory, cfg: DEFAULT_CONFIG });

  const caution = clone(CAUTION);
  caution.data.assemblies[0].fuel_t = 100;
  scenarios.push({
    name: "caution allowed",
    packet: caution,
    cfg: mergeConfig({ launch: { allowed_clearance: ["clear", "caution"] } }),
  });

  const seen = new Set();
  for (const { name, packet, cfg } of scenarios) {
    const actions = decide(clone(packet), cfg, {});
    for (const action of actions) {
      seen.add(action.kind);
      assert.ok(
        action.kind === "spot_trade" || action.kind === "launch_transit",
        `${name}: unexpected kind ${action.kind}`,
      );
      assert.equal("azimuth_deg" in action, false, `${name}: azimuth_deg present`);
      if (action.kind === "spot_trade") {
        assert.equal(typeof action.node_id, "string", `${name}: node_id type`);
        assert.ok(action.node_id.length > 0, `${name}: empty node_id`);
      } else {
        assert.equal(typeof action.destination_node, "string", `${name}: destination_node type`);
        assert.ok(action.destination_node.length > 0, `${name}: empty destination_node`);
        assert.equal(typeof action.launch_azimuth_deg, "number", `${name}: launch_azimuth_deg type`);
      }
    }
  }
  assert.ok(seen.has("spot_trade"), "sweep produced no spot_trade");
  assert.ok(seen.has("launch_transit"), "sweep produced no launch_transit");
});
