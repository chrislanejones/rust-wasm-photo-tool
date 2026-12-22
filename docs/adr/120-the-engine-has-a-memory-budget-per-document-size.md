# ADR-120: The engine has a memory budget per document size
Date: 2026-12-17   Status: **Accepted** 2026-12-20 (ADR checklist, recommended; revert this commit if Chris picks otherwise)   Relates to: ADR-052 (undo budget readout), ADR-086 (history forks share the undo budget), ADR-112 (§3 restore peak), ADR-113 (Time Machine)

## Context

The engine has one memory rule: undo history may hold **512 MB**
(`DEFAULT_MAX_HISTORY_BYTES`, `src/settings.rs`), oldest steps out first. It
is the same number for a 1 MP screenshot and a 48 MP photo, and it covers
only undo. Everything else the engine allocates has no limit, and wasm memory
never shrinks: a peak is kept until the tab closes.

What that has cost, measured (ADR-112, 2078² documents):

| Path | wasm memory |
| --- | --- |
| First save after an op-log resume, before the idle build | **1,225 MB** after the save (v9.84: 172 MB) |
| 4-layer restore, before 2c | **579 MB** peak (v9.84: 232 MB) |
| The save that carries 20 rebuilt steps | 604 MB after it (a ~221 MB frame) |
| Growing the archive frame by doubling | 379 → 1,050 MB for one save |

Each was caught by a bench written for that change and fixed by a target
picked for that change: "≤ 400 MB", "≤ 320 MB". The targets were sensible
and unrelated to each other, and nothing checks a new path against any of
them. The Decisions page of 12-01 held #536 until restore was under 320 MB;
that was the right call made by hand.

## Decision

**Engine memory is budgeted as a multiple of the document's own size, and
every heavy path is measured against it.**

Let *D* = one RGBA copy of the document's pixels (width × height × 4 × layers,
Canvas included, as `Snapshot::bytes` counts it).

1. **The working budget is about 4 × D** for the live document, its caches
   and any one operation's scratch, at its peak. Undo history is separate and
   keeps its own cap (512 MB, or less on a phone if a later ADR says so).
2. **A path that needs more streams or packs.** Restore keeps steps packed
   until reached (2c); a save allocates its frame once at size; a replay
   reuses buffers. "Needs more than 4 × D" is a design note in the PR with a
   measurement, not a silent peak.
3. **Measured where it is decided.** `editArchive.budget.test.ts`
   (`BENCH_BUDGET=1`) is the place: each heavy path (open, restore, save,
   replay, export) gets a row reporting its peak as a multiple of *D*. The
   bench is opt-in and run at release, not on every gate (AGENTS.md: no
   per-feature QC).
4. **Shown, not hidden.** Diagnostics should report wasm memory and *D* side
   by side, so a report from a user carries the ratio (not built today; the
   engine worker holds the `WebAssembly.Memory` it would read).

The multiplier 4 is a starting point from the numbers above (restore at 2c is
about 3 × D at 2078² with four layers); it is the number to argue about
before accepting.

## Alternatives considered

- **One absolute cap (e.g. 1 GB).** Rejected: wrong at both ends. It lets a
  small document waste memory unnoticed and forbids a large one from opening.
- **Ask the browser (`performance.measureUserAgentSpecificMemory`).** Useful
  for Diagnostics, not as a budget: cross-origin isolated only, Chromium
  only, and it measures after the fact.
- **Leave targets per ADR.** That is today: three good numbers that do not
  add up to a rule.

## Pre-mortem (mandatory)

Six months on, a phone tab is killed opening a 48 MP photo with four layers:
*D* is 768 MB and 4 × D is 3 GB, which no phone gives a tab. The budget said
"fine". Mitigation: the budget is a ratio for finding waste, not permission
to use memory; an absolute ceiling per device class stays the import
boundary's job, and a follow-up ADR may set it.

## Consequences

- A new heavy path ships with one number: its peak over *D*.
- Some old paths will read over budget the first time the bench measures
  them; that list is the follow-up, not a gate failure.
- Time Machine (ADR-113) is the first new feature measured against this: its
  branches share the undo cap, and its pack/unpack must stay within 4 × D.

## Accepted, 2026-12-20

Checked 2026-12-20. Time Machine is the first feature to spend the budget. Its rows were not on master `c5dd305d` (v10.6), whose `editArchive.budget.test.ts` has none; they were on the feature branches, and reached master with #670 (12-21), as decision 3 asks. ADR-113's Measured tables were all taken on those branches, not on `c5dd305d`: `feat/tm-3-restore` (12-18) put the plain 5-step 24 MP restore 39 MiB over; `feat/tm-4-restore-memory` (12-18, the restore-memory fix) put every case within the 512 MiB cap + 4 × D, that restore included; `feat/time-machine` (12-20, the stack merged onto `c5dd305d`) re-ran the 2400 × 1600 row with the same memory. The fix reached master with #670. The 4 stays as written.
