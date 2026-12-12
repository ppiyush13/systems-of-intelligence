import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const ascentPath = join(root, "ground/flight/onboard/ascent.py");
const r1 = readFileSync(join(root, "resources/R1.md"), "utf8");
const src = readFileSync(ascentPath, "utf8");

// Ascent command keys R1 4.2 allows for phase "ascent".
const ALLOWED_COMMAND_KEYS = ["throttle", "active_engines", "pitch_deg", "stage_sep", "fairing_jettison"];
// Keys this controller returns.
const RETURN_KEYS = ["throttle", "pitch_deg", "stage_sep", "fairing_jettison", "active_engines"];
// Telem keys this controller reads.
const TELEM_READS = [
  "alt_m", "r_m", "body_radius_m", "body_mu_m3_s2",
  "v_radial_ms", "v_tangential_ms", "stage_fuel_t", "min_throttle",
  "target_alt_m", "stage_idx", "fairing_attached", "dyn_pressure_pa",
  "max_q_limit_pa", "engine_count",
];

function sliceBetween(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  assert.ok(start >= 0, `missing marker: ${startMarker}`);
  const end = text.indexOf(endMarker, start + startMarker.length);
  assert.ok(end > start, `missing marker: ${endMarker}`);
  return text.slice(start + startMarker.length, end);
}

function backticked(text) {
  return [...text.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)].map((m) => m[1]);
}

// Markdown table rows: lines starting with a pipe, split into cells.
function tableRows(text) {
  return text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split("|"));
}

const TELEM_SECTION = sliceBetween(r1, "### 4.1 Flight", "### 4.2 Flight");
const RETURN_SECTION = sliceBetween(r1, "### 4.2 Flight", "### 4.3");

// Every backticked identifier in the first cell of a 4.1 row. Aliases count
// too, so body_g_ms2 and gravity_ms2 are both allowed.
const ALLOWED_TELEM = new Set(
  tableRows(TELEM_SECTION).flatMap((cells) => backticked(cells[1] ?? "")),
);

// Rows of 4.2 whose first cell is `ascent`: the key is the first backticked
// identifier of the second cell.
const ALLOWED_COMMANDS = new Set(
  tableRows(RETURN_SECTION)
    .filter((cells) => (cells[1] ?? "").trim() === "`ascent`")
    .map((cells) => backticked(cells[2] ?? "")[0]),
);

test("R1 parse yields the telem and command key sets", () => {
  assert.ok(ALLOWED_TELEM.size >= 50, `telem set too small: ${ALLOWED_TELEM.size}`);
  for (const k of ["r_m", "stage_fuel_t", "body_mu_m3_s2", "body_g_ms2", "gravity_ms2"]) {
    assert.ok(ALLOWED_TELEM.has(k), `telem set missing ${k}`);
  }
  assert.ok(!ALLOWED_TELEM.has("radius_m"));
  assert.ok(!ALLOWED_TELEM.has("prop_kg"));
  assert.deepEqual([...ALLOWED_COMMANDS].sort(), [...ALLOWED_COMMAND_KEYS].sort());
});

test("ascent.py reads exactly the fourteen R1 telem keys, literally", () => {
  const keys = [...src.matchAll(/telem\["([^"]*)"\]/g)].map((m) => m[1]);
  assert.ok(keys.length > 0, "no telem reads found");
  const bracketCount = (src.match(/telem\[/g) || []).length;
  assert.equal(bracketCount, keys.length, "dynamic telem key access found");
  assert.ok(!/telem\./.test(src), "telem attribute or method access found");
  for (const k of keys) {
    assert.ok(ALLOWED_TELEM.has(k), `unknown telem key: ${k}`);
  }
  assert.deepEqual([...new Set(keys)].sort(), [...TELEM_READS].sort());
});

test("ascent.py touches mem only through the sep_idx and sep_tries forms", () => {
  // The module docstring is prose, so only the code after it is checked.
  const code = src.replace(/^"""[\s\S]*?"""/, "");
  const allowed = [
    'mem.get("sep_idx"',
    'mem.get("sep_tries"',
    'mem["sep_idx"]',
    'mem["sep_tries"]',
  ];
  const uses = [...code.matchAll(/\bmem(?=[.[])/g)].map((m) => m.index);
  assert.ok(uses.length > 0, "no mem access found");
  for (const i of uses) {
    assert.ok(
      allowed.some((a) => code.startsWith(a, i)),
      `unexpected mem access: ${code.slice(i, i + 30)}`,
    );
  }
});

test("ascent.py return dict carries exactly the five returned keys", () => {
  const returns = [...src.matchAll(/return\s*\{([^}]*)\}/g)];
  assert.equal(returns.length, 1, "expected a single return path");
  for (const m of returns) {
    const keys = [...m[1].matchAll(/"([A-Za-z_][A-Za-z0-9_]*)"\s*:/g)].map((x) => x[1]);
    for (const k of keys) {
      assert.ok(ALLOWED_COMMANDS.has(k), `unknown command key: ${k}`);
    }
    assert.deepEqual([...keys].sort(), [...RETURN_KEYS].sort());
    assert.ok(keys.includes("throttle"), "throttle not returned");
    assert.ok(keys.includes("pitch_deg"), "pitch_deg not returned");
  }
});

test("ascent.py avoids banned names and words and stays under the size limit", () => {
  // Word boundary: body_radius_m is allowed, the bare radius_m name is not.
  assert.ok(!/\bradius_m\b/.test(src), "bare radius_m found");
  assert.ok(!src.includes("prop_kg"), "prop_kg found");
  assert.ok(!src.includes("3.986"), "hard-coded mu found");
  assert.ok(!src.includes(" is "), "' is ' found");
  assert.ok(!src.includes("import"), "import found");
  assert.ok(Buffer.byteLength(src, "utf8") < 24576, "source too large for the VM");
});

// Behavioural tests: run step() under the system Python, if available.
const PY_SCRIPT = [
  "import json, sys",
  "path = sys.argv[1]",
  "ns = {}",
  "with open(path) as f:",
  "    exec(compile(f.read(), path, 'exec'), ns)",
  "cases = json.loads(sys.stdin.read())",
  "out = {}",
  "for name, telem in cases.items():",
  "    out[name] = ns['step'](telem, {})",
  "print(json.dumps(out))",
].join("\n");

const EARTH = {
  body_radius_m: 6371000,
  body_mu_m3_s2: 3.986004418e14,
  min_throttle: 0.32,
};
const MU = EARTH.body_mu_m3_s2;
const R_EARTH = EARTH.body_radius_m;

// Defaults for the keys the existing cases do not care about.
const DEFAULTS = {
  target_alt_m: 220000,
  stage_idx: 0,
  fairing_attached: false,
  dyn_pressure_pa: 0,
  max_q_limit_pa: 52000,
  engine_count: 9,
};

function telemFor({ alt, r = R_EARTH + alt, vr, vt, fuel, ...extra }) {
  const telem = {
    ...EARTH,
    ...DEFAULTS,
    alt_m: alt,
    r_m: r,
    v_radial_ms: vr,
    v_tangential_ms: vt,
    stage_fuel_t: fuel,
    ...extra,
  };
  for (const k of Object.keys(telem)) {
    assert.ok(ALLOWED_TELEM.has(k), `test telem uses non-R1 key: ${k}`);
  }
  assert.deepEqual(Object.keys(telem).sort(), [...TELEM_READS].sort());
  return telem;
}

// Runs step() on the named cases in one Python process. Returns null (after
// t.skip) when python3 is not installed.
function runCases(t, cases) {
  const res = spawnSync("python3", ["-I", "-c", PY_SCRIPT, ascentPath], {
    input: JSON.stringify(cases),
    encoding: "utf8",
  });
  if (res.error && res.error.code === "ENOENT") {
    t.skip("python3 not available");
    return null;
  }
  assert.equal(res.error, undefined, String(res.error));
  assert.equal(res.status, 0, res.stderr);
  return JSON.parse(res.stdout);
}

function checkCommon(res, telem) {
  assert.deepEqual(Object.keys(res).sort(), [...RETURN_KEYS].sort());
  assert.ok(res.throttle === 0 || (res.throttle >= telem.min_throttle && res.throttle <= 1.0),
    `throttle out of range: ${res.throttle}`);
  assert.ok(res.pitch_deg >= -90 && res.pitch_deg <= 90, `pitch out of range: ${res.pitch_deg}`);
  assert.equal(typeof res.stage_sep, "boolean");
  assert.equal(typeof res.fairing_jettison, "boolean");
  assert.ok(Number.isInteger(res.active_engines), `active_engines not an integer: ${res.active_engines}`);
  assert.ok(
    res.active_engines >= 1 && res.active_engines <= telem.engine_count,
    `active_engines out of range: ${res.active_engines}`,
  );
}

const CIRC_220_R = 6591000;
const CIRC_220_VT = Math.sqrt(MU / CIRC_220_R);
const CIRC_140_R = 6511000;
const CIRC_140_VT = Math.sqrt(MU / CIRC_140_R);

const CASES = [
  {
    name: "pad",
    telem: telemFor({ alt: 0, vr: 0, vt: 400, fuel: 300 }),
    expect: { throttle: 1.0, pitch_deg: 90, stage_sep: false },
  },
  {
    name: "mid-ascent",
    telem: telemFor({ alt: 20000, vr: 500, vt: 1500, fuel: 100 }),
    expect: { throttle: 1.0, pitch_deg: 60, stage_sep: false },
  },
  {
    name: "stage empty, suborbital",
    telem: telemFor({ alt: 80000, vr: 800, vt: 3000, fuel: 0 }),
    expect: { throttle: 0.0, stage_sep: true },
  },
  {
    name: "circular at 220 km",
    telem: telemFor({ alt: 220000, r: CIRC_220_R, vr: 0, vt: CIRC_220_VT, fuel: 5 }),
    expect: { throttle: 0.0, stage_sep: false },
  },
  {
    name: "circular at 220 km, stage empty",
    telem: telemFor({ alt: 220000, r: CIRC_220_R, vr: 0, vt: CIRC_220_VT, fuel: 0 }),
    expect: { throttle: 0.0, stage_sep: false },
  },
  {
    name: "circular at 140 km, periapsis below floor",
    telem: telemFor({ alt: 140000, r: CIRC_140_R, vr: 0, vt: CIRC_140_VT, fuel: 5 }),
    expect: { throttle: 1.0, stage_sep: false },
  },
  {
    // Apoapsis for this state is about 212.8 km (below the 220 km insert
    // altitude) and periapsis is below the atmosphere, so the bound-orbit
    // pitch rule gives 30 degrees.
    name: "210 km, too slow to be in orbit",
    telem: telemFor({ alt: 210000, vr: 100, vt: 7000, fuel: 5 }),
    expect: { throttle: 1.0, pitch_deg: 30, stage_sep: false },
  },
  {
    // Unbound, so the pitch rule gives 0 (burn horizontally).
    name: "escape speed at 220 km",
    telem: telemFor({ alt: 220000, r: CIRC_220_R, vr: 0, vt: 12000, fuel: 5 }),
    expect: { throttle: 1.0, pitch_deg: 0, stage_sep: false },
  },
];

for (const c of CASES) {
  test(`behaviour: ${c.name}`, (t) => {
    const out = runCases(t, { [c.name]: c.telem });
    if (out === null) return;
    const res = out[c.name];
    checkCommon(res, c.telem);
    assert.equal(res.throttle, c.expect.throttle);
    assert.equal(res.stage_sep, c.expect.stage_sep);
    if ("pitch_deg" in c.expect) assert.equal(res.pitch_deg, c.expect.pitch_deg);
  });
}
