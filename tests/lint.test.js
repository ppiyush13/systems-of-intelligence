import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { lint } from "../tools/lint-vm.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const STEP = "def step(telem, mem):\n    return {}\n";
const body = (line) => `def step(telem, mem):\n    ${line}\n    return {}\n`;

test("onboard ascent script passes", () => {
  const source = readFileSync(join(root, "ground/flight/onboard/ascent.py"), "utf8");
  assert.deepEqual(lint(source, "step"), []);
});

test("forbidden constructs are rejected", () => {
  const source = "def step(telem, mem):\n    try:\n        return {}\n    except Exception:\n        return {}\n";
  const errors = lint(source, "step");
  assert.ok(errors.some((e) => e.includes("Try")));
});

test("missing function is rejected", () => {
  assert.ok(lint("x = 1\n", "step").some((e) => e.includes("missing function")));
});

test("import math script passes with zero errors", () => {
  assert.deepEqual(lint(`import math\n\n${STEP}`, "step"), []);
  assert.deepEqual(lint(`  import math  # sqrt helpers\n${STEP}`, "step"), []);
});

test("rejected import forms are flagged", () => {
  const cases = ["import os", "import math, os", "import math as m", "import mathx"];
  for (const line of cases) {
    const errors = lint(`${line}\n${STEP}`, "step");
    assert.ok(errors.includes("forbidden construct: Import"), `expected Import for: ${line}`);
  }
});

test("from-imports are flagged as ImportFrom", () => {
  const errors = lint(`from math import sqrt\n${STEP}`, "step");
  assert.ok(errors.includes("forbidden construct: ImportFrom"));
});

test("bad import after a valid import math is flagged", () => {
  const errors = lint(`import math\nimport os\n${STEP}`, "step");
  assert.ok(errors.includes("forbidden construct: Import"));
});

test("del and assert statements are flagged", () => {
  assert.ok(lint(body("del x"), "step").includes("forbidden construct: Delete"));
  assert.ok(lint(body("assert x"), "step").includes("forbidden construct: Assert"));
});

test("unsupported augmented operators are flagged", () => {
  assert.ok(lint(body("x //= 2"), "step").includes("forbidden construct: AugAssign"));
  assert.ok(lint(body("x %= 2"), "step").includes("forbidden construct: AugAssign"));
  assert.ok(lint(body("x **= 2"), "step").includes("forbidden construct: AugAssign"));
});

test("supported operators are not flagged", () => {
  const source = body([
    "x = 1",
    "x /= 2",
    "x *= 2",
    "x += 1",
    "x -= 1",
    "y = x // 2",
    "y = x % 2",
    "y = x ** 2",
    "delta = 1",
    "assert_ok = 2",
  ].join("\n    "));
  assert.deepEqual(lint(source, "step"), []);
});
