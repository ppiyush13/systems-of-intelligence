# Systems of Intelligence — Agent Instructions

Read `STATUS.md` first: it records what exists, where it lives, and what is next.
Then load the `factory` skill before doing any work. It defines the roles, the
board contract, and the short commands.

- Board truth: `board/` (directories are status).
- Generated view: `board.md` (never edit by hand).
- Work: `factory/scripts/board.sh`.
- Roles: `manager` (primary), `orchestrator` (subagent), `worker` (subagent).

Definition of done for any task: its `acceptance` command passes, the branch is
merged to `main`, and the task file is in `board/done/`.

## Efficiency rules

- Read whole files in one read call instead of small offset/limit slices.
- Batch all initial read calls in a single turn. Do not use shell for `ls`, `cat`, `find`, `grep`.
- Run tests once after completing the module implementation, not after every small edit.
- When making multiple changes to a file (or across files), combine contiguous changes
  into a single larger edit block or emit multiple edit tool calls in the same turn
  rather than one edit per turn.
