# Claude

Follow [AGENTS.md](AGENTS.md). It is the shared instruction source for every
agent; this file holds only what is specific to Claude.

- Finish ordinary work with one `pnpm gate`. Do not also run the checks it ran
  by hand, and do not run it again unless you changed something since.
- Commit and PR text: describe what changed and the gate's lane and result. No
  model identifiers in commits, PRs or code.
- When a step was skipped or a check is red, say so plainly with the output.
