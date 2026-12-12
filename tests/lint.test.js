import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { lint } from "../tools/lint-vm.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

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
