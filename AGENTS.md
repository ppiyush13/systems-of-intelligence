# Systems of Intelligence — Agent Instructions

Load the `factory` skill before doing any work. It defines the roles, the board
contract, and the short commands.

- Board truth: `board/` (directories are status).
- Generated view: `board.md` (never edit by hand).
- Work: `factory/scripts/board.sh`.
- Roles: `manager` (primary), `orchestrator` (subagent), `worker` (subagent).

Definition of done for any task: its `acceptance` command passes, the branch is
merged to `main`, and the task file is in `board/done/`.
