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
| **L3** critical | undo, persistence, recovery, saved formats (`src/ops.rs`, Dexie, op log, archives, sync), the shared feature-registration contract (`features/registry/`; one feature's `*.feature.ts` is L1), CI, build, lockfiles, the gate itself | everything: full browser suite, timing specs, service-worker and keyless harnesses, Convex, marketing, gate-helper mutation run | full |

How a file gets its lane: [`scripts/gate/rules.mjs`](../scripts/gate/rules.mjs),
`LANE_RULES`, first match wins. A change takes the **highest** lane of its
files. A path no rule names is **L3**. Editing the rules, the classifier or a
workflow is L3.

`mouse-companion/` is a separate C++ desktop app that Image Horse neither builds
nor ships, so it is L0. The gate does **not** compile or test it: run its own
`ctest` (see [its README](../mouse-companion/README.md)).

A test file takes the lane of the area it tests: a test beside one feature is
that feature's lane, a test of an L3 area stays L3. So whatever proves ONE
feature lives with that feature, never as a row in an L3 file: a shortcut's
proof is `boundTo` in its own `*.feature.ts`, and `registry.test.ts` reads it
from there. `scripts/gate/classify.test.mjs` pins these lanes and fails if an
L3 registry file keys anything by a feature's id (L3 runs it).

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

## The developer playground

```bash
pnpm dev:playground
```

Opens `/playground.html` on the dev server: the real Paint, Shapes and
Perspective panels and the real canvas context menu, against fixture state,
with hot reload. Three labs:

- **Brush:** the Paint panel at sidebar width; every change is logged as the
  field it would write (`paintStabilizer: "off" → "high"`).
- **Panel:** Paint, Shapes or Perspective at 260 or 220 px, disabled where the
  panel has a disabled state.
- **Menu:** a tile and a canvas state (empty canvas, on a shape, outside the
  image, no image, mid-stroke) go through the real `resolveCanvasMenu`, and
  the surface it picks renders: compact, the long-standing menu, or deferred.

The header has a fixture picker, a light/dark switch and **Reset**, which
lands on the same state every time. `?lab=Menu&theme=light` opens one view
directly.

**Mock engine.** No WASM is loaded and every command is a recorder: the labs
show controls, layout and what a control dispatches, never pixels. What a
setting paints is tested against the real engine by the browser specs.

**Isolated.** `src/dev/playground/isolate.ts` runs before any store and swaps
`localStorage`/`sessionStorage` for in-memory ones and makes IndexedDB refuse
to open, so the playground can't read or write your editor settings or
projects on the same origin.

**Never shipped.** `vite build` builds `index.html` alone. After every app
build, `ensureApp()` runs `scripts/gate/check-no-playground.mjs`, which fails
if the output holds a playground file or the playground's marker string.
Tests: `app/src/dev/playground/playground.test.tsx`.

![Menu Lab, dark](images/playground-menu-dark.png)
![Brush Lab, light](images/playground-brush-light.png)

## Measurements (12-04-2026)

Measured on the dev container: 4 cores, 15 GB, the same shape as a GitHub
`ubuntu-latest` runner. "Before" is master at `f82dcb4` (CI timings from its
runs).

**The browser suite**

| | Before | After |
| --- | --- | --- |
| Workers | 1 | 3 (4 ran the text specs out of memory; 3 peaked at 12.1 GB) |
| CI, per shard | 26–31 min and 37–44 min (2 shards) | 73 min of test time ÷ (4 shards × 3 workers): about 6–8 min of tests per shard, an estimate until this PR's first CI run |
| CI, whole run | 46–51 min | pending this PR's run |
| Local full suite (parallel project) | not run locally (CI only) | 24.7 min wall, 73.1 min of test time (3.0× parallel), 395 passed |
| Serial project (timing + WebRTC specs) | n/a | 4.1 min, 38 passed |
| Slowest file (`text-preview-size`) | 14.8 min on one worker | spread across workers (in-file parallel) |
| `one-tile-per-subtool` "every tile" test | 4.0 min (timed out at 4 workers) | 25.5 s (race fixed) |
| Service-worker CI job | up to 27 min (apt install of Chromium deps: 1522 s) | Playwright container, no install |
| Smoke suite | n/a | 9 tests, 18.5 s end to end |
| One warm spec, one test | build + serve each time | 6.0 s end to end |

**`pnpm gate` on six simulated changes** (Part H; each applied, gated
against HEAD, then reverted)

| Change | Lane | What ran | Time |
| --- | --- | --- | --- |
| Swap a top-bar icon (`TopBar.tsx`) | L0 | tsc, ESLint (1 file), guardrails, related unit tests | 12.6 s |
| Panel spacing `p-3` → `p-4` (`BetaPane.tsx`) | L0 | same | 14.3 s |
| Context-menu control (`menuControls.tsx`) | L1 | + app bundle, 5 specs incl. smoke | 1 min 31 s |
| Brush size range (`PaintSettings.tsx`) | L1 | + app bundle, 4 specs incl. smoke | 2 min 19 s |
| Rust image op (`src/levels.rs`) | L2 | + cargo fmt/clippy/test, every unit test, WASM rebuild (35.6 s), 9 specs incl. pixel baseline + smoke | 3 min 20 s – 4 min 47 s |
| Saved-project logic (`oplogPersistence.ts`) | L3 | everything | 30 min, measured (8 checks reused) |

**Reuse**

| | Before | After |
| --- | --- | --- |
| WASM when `src/` is unchanged | `build-wasm.sh` every time (12 s no-op, minutes cold) | 0.0 s (stamp check) |
| A second `pnpm gate` with nothing changed (L3) | n/a | 1 min 10 s, 11 checks reused |
| A check that passed on identical inputs | re-run by hand | reported `reused` |

**Stability.** Five clean full runs on 3 workers. Each of the three red ones
had one failure, a different test each time. Each turned out to be load- or
concurrency-sensitive, and each was fixed at its cause without retries or
longer timeouts:

- `gallery-skeleton-region` asserts a 300 ms wall-clock grace, so it runs
  serial.
- The WebRTC pairing specs failed 4 of 30 on 3 workers and passed 30 of 30
  on 1, so they run serial.
- `oplog-adjustments-undo` pressed undo before the resumed photo finished
  loading. It and seven more specs now wait for that, as one spec already
  did.

The last run was green end to end.

---

[← 17. Plugins](08-Plugins.md) · [Contents](README.md)
