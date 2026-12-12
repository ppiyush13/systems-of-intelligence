// Pure control policy: given one telemetry packet, decide which actions to send.
// No I/O. Every value in DEFAULT_CONFIG is an assumption the human can override.
import { launchAzimuth } from "../astro/launch.js";

export const DEFAULT_CONFIG = {
  cash: { reserve_usd: 500000 },
  prices: { lox: 200, lch4: 800, lh2: 5000, rp1: 700, xenon: 120000 }, // fallback when telemetry has none
  cooldown_ticks: 5,
  fuel: {
    enabled: true,
    target_t: 100,
    mix: { lox: 0.78, lch4: 0.22 },
    min_buy_t: 1,
    min_health: 0.8,
    max_unconfirmed_orders: 1, // orders allowed while fuel_t has not risen since the last one
  },
  launch: {
    enabled: true,
    kind: "launch_transit",
    destination_node: "leo_return",
    min_fuel_t: 100,
    allowed_clearance: ["clear"],
    min_health: 0.8,
    min_battery_kwh: 0,
    lat_deg: 45.965,
    min_azimuth_deg: 35,
    max_azimuth_deg: 95,
    target_inclination_deg: 51.6,
    launch_azimuth_deg: null,
    extra: {},
  },
  sell: { enabled: true, keep_t: {}, min_price_usd: {}, max_t_per_tick: 50 },
};

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const round2 = (x) => Math.round(x * 100) / 100;
const round3 = (x) => Math.round(x * 1000) / 1000;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Deep-merges one level (per section) over DEFAULT_CONFIG. Never mutates inputs.
export function mergeConfig(overrides = {}) {
  const out = structuredClone(DEFAULT_CONFIG);
  for (const [key, value] of Object.entries(overrides ?? {})) {
    if (value === undefined) continue;
    if (isObj(value) && isObj(out[key])) {
      out[key] = { ...out[key], ...structuredClone(value) };
    } else {
      out[key] = structuredClone(value);
    }
  }
  return out;
}

// Accepts the live shape (cash in data.cash) and the legacy flat mock shape.
export function normalize(packet) {
  if (!packet) return null;
  const data = packet.data ?? {};
  const rawCash = packet.cash_usd ?? data.cash_usd ?? data.cash ?? null;
  const hw = data.home_weather ?? packet.home_weather ?? null;
  return {
    tick: packet.tick ?? data.tick ?? null,
    cash: rawCash === null ? null : Number(rawCash),
    clearance: typeof hw === "string" ? hw : (hw?.clearance ?? null),
    home: data.home_spaceport_id ?? null,
    queue: Number(data.command_queue_len ?? 0),
    debt: Number(data.credit_debt ?? 0),
    assemblies: data.assemblies ?? [],
    inventory: data.inventory ?? {},
    prices: data.prices ?? data.market?.prices ?? {},
  };
}

function launchAzimuthFor(launch) {
  if (launch.launch_azimuth_deg !== null && launch.launch_azimuth_deg !== undefined) {
    return round2(Number(launch.launch_azimuth_deg));
  }
  let az;
  try {
    az = launchAzimuth(launch.lat_deg, launch.target_inclination_deg);
  } catch {
    az = 90;
  }
  return round2(clamp(az, launch.min_azimuth_deg, launch.max_azimuth_deg));
}

// Returns actions in order: sell, fuel, launch. `memory` holds cooldown state
// (memory.last: key -> tick) and is mutated; pass the same object across calls.
export function decide(packet, config = DEFAULT_CONFIG, memory = {}) {
  const n = normalize(packet);
  if (!n) return [];
  if (n.queue > 0) return [];

  const cfg = mergeConfig(config);
  memory.last ??= {};
  memory.fuel_orders ??= {}; // assembly_id -> { fuel_t, count } at the last unconfirmed order
  const { tick, cash, prices } = n;
  const actions = [];

  const priceOf = (c) => prices[c] ?? cfg.prices[c];
  const coolingDown = (key) =>
    tick !== null && memory.last[key] !== undefined && tick - memory.last[key] < cfg.cooldown_ticks;
  const stamp = (key) => {
    if (tick !== null) memory.last[key] = tick;
  };
  const ready = (a) => (n.home === null || a.node_id === n.home) && !a.in_transit && !a.has_fault;
  const spotNode = n.home ?? "earth";

  // SELL
  if (cfg.sell.enabled) {
    for (const [c, qty] of Object.entries(n.inventory)) {
      const surplus = Number(qty) - (cfg.sell.keep_t[c] ?? 0);
      if (!(surplus > 0)) continue;
      const price = priceOf(c);
      const lowCash = cash !== null && cash < cfg.cash.reserve_usd;
      const priceOk = price !== undefined && price >= (cfg.sell.min_price_usd[c] ?? 0);
      if (!lowCash && !priceOk) continue;
      const key = `sell:${c}`;
      if (coolingDown(key)) continue;
      stamp(key);
      actions.push({
        kind: "spot_trade",
        node_id: spotNode,
        commodity: c,
        delta_tonnes: -Math.min(surplus, cfg.sell.max_t_per_tick),
      });
    }
  }

  // FUEL: unknown cash is never permission to spend.
  const mix = cfg.fuel.mix;
  const priced = Object.keys(mix).every((c) => priceOf(c) !== undefined);
  const unit = priced ? Object.entries(mix).reduce((sum, [c, w]) => sum + w * priceOf(c), 0) : NaN;
  if (cfg.fuel.enabled && cash !== null && unit > 0) {
    let budget = cash - cfg.cash.reserve_usd;
    for (const a of n.assemblies) {
      if (!ready(a) || !(Number(a.health) >= cfg.fuel.min_health)) continue;
      const fuelT = Number(a.fuel_t ?? 0);
      // Telemetry rose since the last order: that order arrived, forget it.
      let rec = memory.fuel_orders[a.assembly_id];
      if (rec && fuelT > rec.fuel_t) {
        delete memory.fuel_orders[a.assembly_id];
        rec = undefined;
      }
      if (!(fuelT < cfg.fuel.target_t)) continue;
      // Orders that never raised fuel_t: stop buying after max_unconfirmed_orders.
      if (rec && rec.count >= cfg.fuel.max_unconfirmed_orders) continue;
      const key = `fuel:${a.assembly_id}`;
      if (coolingDown(key)) continue;
      const need = cfg.fuel.target_t - fuelT;
      const buy = Math.min(need, Math.floor(budget / unit));
      if (!(buy > 0) || buy < cfg.fuel.min_buy_t) continue;
      for (const [c, w] of Object.entries(mix)) {
        actions.push({ kind: "spot_trade", node_id: spotNode, commodity: c, delta_tonnes: round3(buy * w) });
      }
      budget -= buy * unit;
      stamp(key);
      memory.fuel_orders[a.assembly_id] = { fuel_t: fuelT, count: (rec?.count ?? 0) + 1 };
    }
  }

  // LAUNCH: does not require cash.
  const launch = cfg.launch;
  if (launch.enabled) {
    for (const a of n.assemblies) {
      if (!ready(a)) continue;
      if (!(Number(a.health) >= launch.min_health)) continue;
      if (!(Number(a.battery_kwh) >= launch.min_battery_kwh)) continue;
      if (!(Number(a.fuel_t) >= launch.min_fuel_t)) continue;
      if (n.clearance === null || !launch.allowed_clearance.includes(n.clearance)) continue;
      // Never launch without a destination: no action, and no cooldown stamp.
      if (launch.destination_node === null || launch.destination_node === undefined || launch.destination_node === "") continue;
      const key = `launch:${a.assembly_id}`;
      if (coolingDown(key)) continue;
      stamp(key);
      actions.push({
        kind: launch.kind,
        assembly_id: a.assembly_id,
        destination_node: launch.destination_node,
        launch_azimuth_deg: launchAzimuthFor(launch),
        ...launch.extra,
      });
    }
  }

  return actions;
}
