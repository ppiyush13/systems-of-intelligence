#!/usr/bin/env node
// Heuristic linter for onboard Python-subset scripts. The sim's VM decides the
// real grammar; this catches the common rejection causes before a paid HITL run.
// `import math` is the only permitted import; every other import is an error.
import { readFileSync } from "node:fs";

const ALLOWED_IMPORT = /^\s*import\s+math\s*(#.*)?$/;

const FORBIDDEN = [
  [/^\s*from\s+\S+\s+import\s+/m, "ImportFrom"],
  [/^\s*try\s*:/m, "Try"],
  [/\blambda\b/, "Lambda"],
  [/^\s*class\s+/m, "ClassDef"],
  [/^\s*with\s+.+:/m, "With"],
  [/^\s*async\s+def\s+/m, "AsyncFunctionDef"],
  [/^\s*global\s+/m, "Global"],
  [/^\s*nonlocal\s+/m, "Nonlocal"],
  [/^\s*del\b/m, "Delete"],
  [/^\s*assert\b/m, "Assert"],
  [/\byield\b/, "Yield"],
  [/(?:\/\/|\*\*|%)=/, "AugAssign"],
];

function hasBadImport(source) {
  return source.split(/\r?\n/).some((line) => /^\s*import\b/.test(line) && !ALLOWED_IMPORT.test(line));
}

export function lint(source, func = "step") {
  const errors = [];
  if (hasBadImport(source)) errors.push("forbidden construct: Import");
  for (const [pattern, name] of FORBIDDEN) {
    if (pattern.test(source)) errors.push(`forbidden construct: ${name}`);
  }
  const fn = new RegExp(`^def\\s+${func}\\s*\\(`, "m");
  if (!fn.test(source)) errors.push(`missing function: ${func}(telem, mem)`);
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [path, func = "step"] = process.argv.slice(2);
  if (!path) {
    console.error("usage: node tools/lint-vm.js <path> [func]");
    process.exit(2);
  }
  const errors = lint(readFileSync(path, "utf8"), func);
  if (errors.length) {
    for (const err of errors) console.error("ERROR:", err);
    process.exit(1);
  }
  console.log("OK");
}
