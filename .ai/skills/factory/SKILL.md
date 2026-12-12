---
name: Factory
description: Three-level agent factory for this repo — manager dispatches board tasks, orchestrators split and review, workers implement. Use for any work driven by the board, and for claiming, moving, merging, or resuming factory tasks.
---

# Factory

Three levels, one board, one repo.

| Level | Agent | Scope | Lifetime |
|---|---|---|---|
| Factory | `manager` | all tasks | session |
| Loop | `orchestrator` | exactly one task | until that task is terminal |
| Session | `worker` | exactly one subtask | until that subtask is accepted |

A new task always gets a new orchestrator. A worker session is resumed for review
fixes but never reassigned to a different subtask.

## Human interface

- `work T1` → to an orchestrator, or to the manager to dispatch.
- `work T1,T2,R3` → to the manager; one orchestrator per task.
- `status` → manager renders the board and reports.

Nothing else should be needed. The detail is in this skill.

## Board

Truth is the directory:

```
board/todo/  in-progress/  in-review/  blocked/  done/
```

`board.md` is generated. Never edit it.

Task file frontmatter:

```yaml
---
id: T1
type: task | bug | research | verify
title: one line
status: todo
priority: P0 | P1 | P2 | P3
owner: ""
branch: ""
orchestrator_session: ""
acceptance: "command that proves it"
decision: none | D4
---
```

Body: goal, constraints, and a `## Subtasks` list maintained by the orchestrator:

```
## Subtasks
- [ ] T1.a worker_session=ses_... status=in-progress touches=path/a,path/b
- [x] T1.b worker_session=ses_... status=done
```

## Commands

```bash
factory/scripts/board.sh new T1 task P1 "get to LEO"
factory/scripts/board.sh next
factory/scripts/board.sh claim T1 <orchestrator-session>
factory/scripts/board.sh move T1 in-review
factory/scripts/board.sh list
factory/scripts/board.sh render          # regenerates board.md
factory/scripts/merge.sh <branch> "<acceptance command>"
```

## Ownership

| Role | Board | Code | Merge |
|---|---|---|---|
| manager | creates tasks, reads | never | never |
| orchestrator | claims, moves, closes | never | yes, under lock |
| worker | never | yes, own worktree | never |

Claim is atomic: `claim` renames the file from `todo/` to `in-progress/`. If it
fails, another orchestrator already has the task.

Closing: only after `acceptance` passes and the branch is merged to `main`. Then
`board.sh move <ID> done`.

## Worktrees and isolation

- One worktree per worker: `worktrees/<ID>/<subtask>`.
- Branch naming: `w/<ID>.<subtask>-<slug>`.
- One SQLite file per worktree: `runtime/<ID>.<subtask>/state.db`.
- One port per worker: take the next free slot from `runtime/ports/`, never reuse
  a fixed port.
- Never share a working tree between two agents.

## Subtasks and resources

- Subtasks are created by the orchestrator only.
- Put a brief in `resources/<ID>.md` only when the task is long or has a real fork.
- Add a row to `decisions.md` only for choices that must not be re-litigated.
  Reference the decision id in the task (`decision: D4`).

## Status contract

Every agent ends its turn with a status block. The supervisor parses it:

```
STATUS: idle | working | review | blocked | needs-human
TASK: <ID>
NEXT: <one line>
```

## Hosts

The protocol is file-based, so OpenCode and Claude Code can share it without
talking to each other:

- OpenCode: `opencode run --session <sid> --agent manager --auto "TICK"`
- Claude Code: `claude -p --resume <sid> "TICK"`

Each host keeps its own sessions and worktrees; the board and git are the
handoff. On the same disk, claims are atomic. Across machines, the claim is the
push of the move; the loser rebases and takes another task.

> Repo config sets `merge.ff=false`; every merge is a commit. Use `merge.sh` anyway.

## 13. Model policy and Claude Code

**OpenCode** (`.ai/agents/`): every layer runs
`model: opencode-go/deepseek-v4.1-flash`.

**Claude Code** (`.claude/agents/`): `manager` and `orchestrator` run `fable`,
`worker` runs `haiku`. The worker has no `Agent` tool, so it is a leaf.

Run the factory in Claude Code:

```bash
claude --agent manager "work T1,T2"
```

Limits live in `~/.claude/settings.json`:

```json
"env": {
  "CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH": "5",
  "CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS": "1000",
  "CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS": "256"
}
```

Nesting (5), session concurrency (1000), and workflow concurrency (256) are
separate knobs. Raise workflow concurrency only for scripted workflows; it is
not subagent nesting.

### Factory commands

- OpenCode TUI: `/run-factory` (selects the `manager` agent).
- Claude Code: start `claude --agent manager`, then `/run-factory`.
- `run factory` = every todo task.
- `run factory T1,T2` = selected tasks.
- `run factory T1,T2` = those tasks.


## 14. No approval prompts

- **OpenCode:** `.opencode/opencode.json` allows every action for this repo.
  Agent-level denies still apply, so workers still cannot push or merge.
- **Claude Code:** `.claude/settings.json` allows the normal tools. The wrapper
  `factory/scripts/claude-factory.sh` additionally runs with
  `--permission-mode bypassPermissions`, so nothing prompts:

```bash
factory/scripts/claude-factory.sh "run factory"
```

Guardrails are unchanged: only `factory/scripts/merge.sh` merges to `main`, and
workers never get `Agent`.

Security: this is safe only because the repo runs on your machine with your
accounts. Do not clone an untrusted repo and use bypass mode in it.

### Claude Code allowlist quirk

The main agent's `Agent(...)` allowlist filters the whole session's available
subagent types, including what a child can spawn. `manager` must list both
`orchestrator` and `worker`:

```yaml
tools: Agent(orchestrator, worker), Read, Grep, Glob, Bash
```

The manager prompt still says to spawn only orchestrators; listing `worker`
just makes the type visible to the orchestrator's Agent tool.

### Run modes (both hosts)

- `run factory` → every todo task.
- `run factory all` → every todo task, one orchestrator per task.
- `run factory T1,T2` → only those tasks.

The wrapper sends plain text, so the manager prompt now encodes these modes.
The slash command and the wrapper behave the same.

### Repeatable smoke test

```bash
factory/scripts/smoke.sh start                          # puts S1 on the board
factory/scripts/claude-factory.sh "run factory S1"      # or /run-factory S1 in the TUI
factory/scripts/smoke.sh clean                          # removes S1, doc, worktrees, branches
```

`start` copies `factory/templates/smoke-task.md` into `board/todo/S1.md`.
`clean` removes every S1 state, `docs/factory-smoke.md`, and any `w/S1*` or
`task/S1` branch.

### Claude Code accounts

Two profiles are kept separate:

- `~/.claude` — claude.ai Pro (plain `claude`).
- `~/.claude-console` — Console API key with the hackathon credit
  (`claude-console`, and `factory/scripts/claude-factory.sh`).

The Console profile was created with:

```bash
CLAUDE_CONFIG_DIR=~/.claude-console claude auth login --console --email ppiyush13@gmail.com
```

Verify with `CLAUDE_CONFIG_DIR=~/.claude-console claude auth status`: it should
show `authMethod: api_key` and `Piyush's Individual Org`.

## 15. Dashboard

Read-only local view of the factory:

```bash
factory/scripts/dashboard.sh        # http://127.0.0.1:13000
```

Shows board columns, match tick/paused state, recorder packets/cash/weather,
and the latest manager/orchestrator/worker sessions with model and status.
It reads `~/.claude-console` transcripts and never writes.

### Multiple managers

Start one manager per disjoint task list:

```bash
factory/scripts/managers.sh "T3,T4" "R1,R2" "T2,V1"
tmux ls
tmux attach -t mgr1
```

Each argument is one manager; each manager dispatches exactly those tasks.
Claims are atomic and merges are serialized, so overlapping lists are safe but
wasteful. More managers means more Fable sessions on the same $500 credit.

### Supervisor

`factory/scripts/supervisor.sh` runs in tmux session `factory-supervisor` and:

- reads `http://127.0.0.1:13000/api/state` every 60s
- starts `auto-mgr-*` sessions for todo tasks with no orchestrator
- gives each manager at most 2 tasks
- stops its own sessions once their tasks are in `done` (5 min grace)
- never touches `spacerace` or user-owned terminal sessions

```bash
tmux attach -t factory-supervisor
tail -f runtime/watch/supervisor.log
touch runtime/STOP        # stop the loop
```
