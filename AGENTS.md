# Image Horse — instructions for coding agents

The one shared source for Claude, Codex and any other agent. `CLAUDE.md` adds
only what is specific to Claude. Read this file, then only what your change
touches (the reading budget below). Nothing else is required reading.

## Validate with one command

```bash
pnpm gate
```

It looks at what you changed (commits on your branch since `origin/master`,
staged, unstaged and untracked files), picks a **lane**, runs only what that lane
needs, skips any check that already passed on identical inputs, and prints a
short report. Green `pnpm gate` is the bar for finishing ordinary work.

| Lane | Typical change | What runs | Budget |
| --- | --- | --- | --- |
| **L0** cosmetic | CSS, colors, icons, spacing, copy, tooltips, docs | typecheck, ESLint on changed files, guardrails, unit tests that import the changed files; contrast specs for theme files | 30–90 s |
| **L1** feature | panels, menus, sliders, shortcuts, React behavior | L0 + focused browser specs for the area + the smoke suite | 2–5 min |
| **L2** engine | Rust, WASM, canvas, brushes, image ops, workers | L1 + cargo fmt/clippy/test, WASM build (reused when inputs match), all unit tests, pixel specs | 5–15 min |
| **L3** critical | undo, persistence, recovery, saved formats, CI/build/validation infrastructure, dependencies | everything: full browser suite, service-worker and keyless harnesses, Convex, marketing | full |

Mixed changes take the highest lane. Unknown paths are L3. The rules are in
[`scripts/gate/rules.mjs`](scripts/gate/rules.mjs); details and measurements in
[docs/18-Testing.md](docs/18-Testing.md).

Other commands, for the inner loop:

| Command | Use |
| --- | --- |
| `pnpm gate:plan` | show the lane and what would run, run nothing |
| `pnpm check:quick` | typecheck + lint + guardrails only |
| `pnpm test:affected` | unit tests for what changed |
| `pnpm exec playwright test e2e/<spec>.spec.ts` | one browser spec (reuses the built app; one warm test ~6 s end to end) |
| `pnpm test:e2e:dev e2e/<spec>.spec.ts` | the same against the Vite dev server, for hot-reload iteration (never a gate) |
| `pnpm test:e2e:smoke` | the smoke suite |
| `pnpm gate:full` | force L3 |
| `pnpm release:check` | release only: clean-build L3 + proof that this exact commit passed full CI |
| `pnpm run doctor` | is this machine set up (`pnpm doctor` is pnpm's own command) |
| `pnpm timing` | the 20 slowest browser tests and the most expensive gate checks |

## Development efficiency policy

Development speed is a first-class engineering requirement.

1. Use `pnpm gate` as the standard final validation command.
2. Select validation based on the actual risk and dependencies of the change.
3. Do not execute the entire E2E suite for ordinary UI changes.
4. Do not rebuild Rust, WASM or production assets when their complete build inputs have not changed.
5. Do not repeat successful checks against unchanged inputs.
6. Inspect relevant files and dependencies only. Avoid broad repository scans without a concrete reason.
7. Do not read archived ADRs, QC reports or day logs unless directly relevant.
8. Do not create ADRs for ordinary UI or feature changes.
9. Do not update manual counters when equivalent automated validation exists.
10. Do not perform release QC for individual low-risk features.
11. Prefer the least expensive testing layer that accurately validates the behavior.
12. Investigate failures instead of repeatedly rerunning identical commands.
13. Escalate validation for shared infrastructure, engine behavior, image accuracy, undo, persistence, recovery and saved formats.
14. Never weaken or bypass legitimate safety tests to meet performance targets.
15. Full regression and production validation remain mandatory before release.

In practice:

- **During development** run the narrowest red/green loop that proves the
  behavior: one vitest file, one browser spec. **At the end** run `pnpm gate`
  once. Do not re-run a check that passed unless something it reads changed;
  the gate already refuses to, and says "reused".
- **A failure is information.** Read the log the gate prints. Re-running an
  identical command on identical inputs is not investigation; the gate flags
  it when you do.
- **Never** raise a guardrail baseline, add an exclude glob, skip a test, add
  retries or lengthen a timeout to get green.

## Reading budget

Read what the change needs and stop.

| Change | Read |
| --- | --- |
| CSS, icon, spacing, copy | the component, and [06.1 UI Consistency](docs/06.1-UI-Consistency.md) if you touch tokens or scales |
| Menu item or menu control | `app/src/features/canvas/canvasMenu/` and the `canvas-context-menu*` specs |
| Brush settings | the settings panel, `usePaintTool`, the store it reads, and `brush-color-exact.spec.ts` |
| Any other panel or feature | the files you change, their direct imports, and the specs `pnpm gate:plan` lists |
| New image operation | [02 Architecture](docs/02-Architecture.md) (engine section), [15 Engine Worker](docs/15.0-Engine-Worker.md), the neighboring op in `src/` |
| Persistence, undo, saved format, op log | [02 Architecture](docs/02-Architecture.md), the ADRs it links for that subsystem, `src/ops.rs` header |
| Architectural change | the relevant ADRs from [adr/INDEX.md](docs/adr/INDEX.md), then the architecture chapter |
| CI or build | [11 CI](docs/11-CI.md), [18 Testing](docs/18-Testing.md) |

Do **not** read all ADRs, `docs/qc/`, `docs/day-logs/`, `docs/archive/` or
`docs/PARKING_LOT.md` for a feature. Search them only for a specific question
(`rg -n "<term>" docs/adr`). [03 File Map](docs/03-File-Map.md) says where a
thing lives when you do not know.

## Feature development

- Prefer an existing feature module and registry over cross-cutting changes.
  A feature's name, icon, shortcut hint and setting options live once, in its
  `<feature>.feature.ts` (`defineFeature`, `app/src/features/registry/`); the
  surfaces import it. Nothing to register: `registry.test.ts` finds every
  `*.feature.ts` and checks ids, shortcuts and palette placement. A shortcut
  names the handler it reaches (`boundTo`) in the same definition; never add
  a per-feature row to the registry test, which would make the change L3.
- Use the developer playground (`pnpm dev:playground`) for panel, menu and
  brush-control work: real components, fixture state, a deterministic Reset,
  no WASM and no access to your saved data.
- Reuse production components (`components/ui/`), design tokens, the
  playground's fixtures and the existing action APIs (`CanvasMenuCommands`,
  `usePublishPanelActions`, the palette's `ctx.actions`).
- Scaffold only the files a feature needs. A new panel:
  `pnpm create:feature --name <name> --type panel` (definition, panel, test).
- Use focused tests while iterating and the standard `pnpm gate` for final
  validation.
- Mock tests verify UI behavior; real engine and browser tests verify pixel
  and integration behavior.
- Unknown or shared-infrastructure changes must escalate to the appropriate
  validation lane (the registry contract itself is L3; one feature's
  definition is L1).
- Do not add unnecessary registration tables, documentation, manual counters
  or per-feature QC.

## What is required, and what is not

| Practice | Policy |
| --- | --- |
| Validation | `pnpm gate`; CI runs the same classifier and one required status, `CI gate` |
| ADR | only for a decision that changes architecture, a saved format, or overturns a recorded ADR |
| Day log | optional |
| QC (`imagehorse-qc`) | at release, not per feature |
| Changelog (`docs/Change-summary.md`) | written at release from the merged PRs, not edited per feature |
| Engine-call tally | retired: `engineAsyncMigration.contract.test.ts` enforces the real invariant (no un-awaited value-consuming call) without a per-feature edit |
| Guardrail baselines | lower them when you pay one down; never raise them |
| Full E2E | L3 changes, every push to master, nightly, and release |

## Hard rules (safety, not ceremony)

- Do not change image-processing behavior, saved formats or the op-log version
  (`OP_FORMAT_VERSION`, `src/ops.rs`) as a side effect. Those are L3 changes
  with their own compatibility tests and need the owner's decision.
- E2E never talks to a real backend: specs import `test` from `e2e/guard/test`,
  and the harness builds with placeholder keys (`e2e/guard/backend.ts`).
- The WASM is built only through `scripts/build-wasm.sh` (pinned wasm-pack and
  binaryen; see the script header).
- Do not merge, deploy or release without the owner's approval. A release
  needs `pnpm release:check` green on the exact commit.
