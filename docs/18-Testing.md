# 18. Testing and the gate

[← 17. Plugins](08-Plugins.md) · [Contents](README.md)

> See also: [CI](11-CI.md) · [AGENTS.md](../AGENTS.md) (the policy every agent follows).

One command validates a change: **`pnpm gate`**. It classifies what changed,
runs what that risk needs, reuses any check that already passed on identical
inputs, and prints one report. CI runs the same classifier.

## The four lanes

| Lane | Typical change | Runs | Budget |
| --- | --- | --- | --- |
| **L0** cosmetic | CSS, colors, icons, spacing, copy, tooltips, docs; a `.tsx` edit that only changes strings, JSX text, comments or lucide icon names | `tsc`, ESLint on the changed files, guardrails, vitest for tests that import the changed files; the two contrast specs when a theme file changed | 30–90 s |
| **L1** feature | panels, menus, sliders, shortcuts, React behavior, marketing, Convex functions | L0 + browser specs mapped to the area + the smoke suite | 2–5 min |
| **L2** engine | Rust, WASM, canvas, brushes, image operations, worker communication | L1 + cargo fmt/clippy/test, the WASM build (reused when its inputs match), every unit test when Rust changed, the pixel specs | 5–15 min |
| **L3** critical | undo, persistence, recovery, saved formats (`src/ops.rs`, Dexie, op log, archives, sync), CI, build, lockfiles, the gate itself | everything: full browser suite, timing specs, service-worker and keyless harnesses, Convex, marketing, gate-helper mutation run | full |

How a file gets its lane: [`scripts/gate/rules.mjs`](../scripts/gate/rules.mjs),
`LANE_RULES`, first match wins. A change takes the **highest** lane of its
files. A path no rule names is **L3**. Editing the rules, the classifier or a
workflow is L3.

The changed set is the union of commits on the branch since the merge-base
with `origin/master`, staged, unstaged and untracked files.

### Which browser specs run

1. `AREAS` in `rules.mjs`: explicit source → spec mappings (brush → the brush
   specs, canvas menu → the `canvas-context-menu*` specs, and so on).
2. Specs that mention a `data-testid` or `aria-label` string the changed file
   defines (old or new version).
3. A changed spec runs itself.
4. L2 adds the pixel baseline: `brush-color-exact`, `export-matches-canvas`,
   `oplog-canvas-restore`.
5. Every L1+ run adds the smoke suite.

`pnpm gate:plan` prints the lane, the reason for it, and the checks it would
run, without running anything.

## Commands

| Command | What |
| --- | --- |
| `pnpm gate` | classify, run, report |
| `pnpm gate:plan` | the plan only |
| `pnpm gate:full` | L3 regardless of the change |
| `pnpm check:quick` | the static group: `tsc`, ESLint, guardrails |
| `pnpm test:affected` | the unit group |
| `pnpm test:e2e:smoke` | the smoke suite |
| `pnpm test:e2e` | the whole default harness: parallel project, then the serial one |
| `pnpm test:e2e:dev <spec>` | a spec against the Vite dev server (hot reload; not a gate) |
| `pnpm release:check` | clean-build L3 on a clean tree, then proof that CI passed on this exact commit |
| `pnpm run doctor` | machine prerequisites (`pnpm doctor` alone runs pnpm's own command) |
| `pnpm timing` | slowest 20 browser tests, slowest files, gate check history |
| `pnpm wasm:ensure` | build `pkg/` only if its inputs changed |

Options: `--base <ref>`, `--lane L2` (raises, never lowers), `--no-cache`.

## Reuse: nothing is rebuilt or re-checked on unchanged inputs

**Artifacts.** `pkg/` and the e2e bundle `www-dist/` carry a stamp: the
fingerprint of every input they were built from
([`scripts/gate/fingerprint.mjs`](../scripts/gate/fingerprint.mjs)) plus the
sha256 of the built file. Equal stamp → reused; anything else → rebuilt through
the one build path (`scripts/build-wasm.sh`, `pnpm run build`).

| Artifact | Inputs |
| --- | --- |
| `pkg/` | `src/`, `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml` (rustc pin), `.cargo/` (rustflags), `scripts/build-wasm.sh` (wasm-pack and binaryen pins), `IH_WASM_FEATURES` |
| `www-dist/` | `app/` minus tests and test fixtures, `shared/`, `convex/`, root manifests and lockfile, `pkg/`'s fingerprint, Node major, the `VITE_*` env, `app/.env*` contents |

The second half of the stamp catches a build made outside the gate on top of a
stamped artifact (`pnpm build` with your real `.env`, a feature-free
`build:wasm`): the inputs match, the bytes do not, so it is rebuilt.

**Check results.** Each check records the fingerprint of what it reads in
`.cache/gate/results.json`. A check that passed on the same fingerprint is
reported `reused` and not run. Failures are never reused; re-running a failure
on identical inputs prints a warning to investigate instead.

## The browser harness

`playwright.config.ts`:

- **Parallel.** Files spread across workers (`PW_WORKERS`, default 3; on a
  16 GB machine four run the text-rendering specs out of memory). Inside one
  file tests keep their order on one worker, because several files build on
  earlier steps; files whose tests are independent opt in with
  `test.describe.configure({ mode: "parallel" })`. Each test has its own
  browser context, so storage and the engine worker are per test.
- **`serial` project.** The specs that measure wall-clock time or memory
  (`annotation-performance`, `find-duplicates`, `batch-crop-full-res`,
  `topbar-sides`, `gallery-skeleton-region`) and the ones that pair two
  browsers over real WebRTC (`pair-connection`, `pair-send`,
  `phone-no-engine`: concurrent handshakes on one machine interfere) run on
  one worker, as their own pass. The list is `SERIAL_SPECS` in
  `scripts/gate/rules.mjs`.
- **Server.** [`scripts/gate/e2e-server.mjs`](../scripts/gate/e2e-server.mjs)
  ensures `pkg/` and `www-dist/` (reused when current), then serves the
  production bundle with `vite preview`. `PW_SERVER=dev` serves the dev server
  instead; CI's browser jobs serve the artifacts built once by the `build` job.
- **Traces** are off on the green path; re-run a failure with `PW_TRACE=on`.
- `PW_CHROMIUM_PATH` points at a preinstalled Chromium when the machine's does
  not match the pinned Playwright revision.

## The smoke suite

[`e2e/smoke.spec.ts`](../e2e/smoke.spec.ts), one 256×256 fixture, one page per
test: boot (demo mode), import + render, brush stroke, undo/redo byte-exact,
add layer, export PNG, save and reopen, canvas menu, phone without the engine.
It proves the editor works end to end; the feature specs prove the details.

## Measurements (12-04-2026)

MEASUREMENTS_PLACEHOLDER

---

[← 17. Plugins](08-Plugins.md) · [Contents](README.md)
