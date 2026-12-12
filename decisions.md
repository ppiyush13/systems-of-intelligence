# Decisions

Append-only. One row per real fork. Do not edit an old row; supersede it with a
new one. Tasks reference a decision as `decision: D3`.

| ID | Status | Decision | Why |
|----|--------|----------|-----|
| D1 | LOCKED | Board truth is `board/` directories; `board.md` is generated. | Atomic claims via `rename`; no lost updates with N writers. |
| D2 | LOCKED | One orchestrator per task, for that task's life. New task = new orchestrator. | Avoids context bleed and cross-task coupling. |
| D3 | LOCKED | Workers are resumed by subtask id; never reassigned. | Review fixes need the original context. |
| D4 | LOCKED | Orchestrators merge to `main` under a single lock; manager and workers never merge. | Keeps verification with the role that ran acceptance. |
| D5 | LOCKED | One worktree per worker; never share a working tree. | Prevents index and file contention. |
| D6 | LOCKED | If `git merge` cannot stash the main worktree (e.g. a tracked path shadowed by a symlink, so `git stash create` dies), the orchestrator clears the obstacle with a temporary `git update-index --skip-worktree <path>`, merges via `merge.sh`, then restores the flag; it never commits or rewrites the pre-existing local scaffolding. | Keeps merges on the sanctioned locked path without touching files the task does not own, and keeps the workspace byte-identical after the merge. |
| D7 | LOCKED | The `.ai/` -> `.opencode/` symlink restructure is committed, so D6 is obsolete. | Removes the tracked-path/symlink shadow that forced D6. |
| D8 | LOCKED | No managed database. SQLite on the container disk, queried through `/recent`. | ~10-120 MB/day is trivial; Postgres is blocked by trial region restrictions and a second writer does not exist. |
| D9 | LOCKED | The local SQLite recorder is authoritative; the cloud app is read-only. | Cloud restarts are harmless, and only one control loop posts actions. |
