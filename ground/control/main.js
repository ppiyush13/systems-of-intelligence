import { runOnce } from "./loop.js";

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
}

const db = arg("--db", process.env.SPACERACE_DB ?? "runtime/state.db");
const actions = runOnce(db);
if (actions.length) {
  console.log("[control] actions:", JSON.stringify(actions));
} else {
  console.log("[control] no action");
}
