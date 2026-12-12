---
description: Run the factory manager (smoke S1 by default; "all" for the whole board)
argument-hint: [task IDs | all]
---

Run the factory.

- No arguments: dispatch ONLY task `S1` (the smoke task). Ignore every other
  todo task this turn.
- `all`: dispatch every todo task.
- Otherwise: dispatch the listed task IDs.

Read `STATUS.md` and load the `factory` skill first. End with the status block.
