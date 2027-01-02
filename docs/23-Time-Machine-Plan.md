# 23. Time Machine (plan)

[← Native PSD Support (plan)](22-Native-PSD-Plan.md) · [Contents](README.md) · [Remove Without the Static (plan) →](24-Remove-Fill-Plan.md)

> **Status: built, and out in the History forks Beta since v10.7** (built
> 2026-12-18; planned 12-17). Steps 1–3 are three
> stacked PRs (`feat/tm-1-engine` → `feat/tm-2-archive` → `feat/tm-3-restore`);
> the rollback drill passed; the 24 MP measurement is in ADR-113 "Measured". It
> read over budget; `feat/tm-4-restore-memory` brings every case within (ADR-113
> "Measured again after the fix"). The §5.2 question for Chris stands. The Beta
> stays on. Chris,
> 12-16: ADR-113 is Accepted; build Time Machine as the next big night. Ticket #8.

History forks (ADR-086, the `history-forks` Beta, `ih_history_forks`) keep the
redo tail an edit-after-undo would drop, as a branch listed under History. The
branches live in engine memory only: a reload loses them. ADR-113 saves them in
the archive as snapshot steps beside the undo steps. This page is the night's
order of work. It decides nothing ADR-113 does not.

## Where the code stands (master `fc90d655`)

| Piece | State |
| --- | --- |
| `History::branches`, `Branch { id, label, fork_node, steps }`, `take_branch` | built, `src/history.rs` |
| The switch | `lib/historyForks.ts`, handed to the engine at start and on toggle |
| Archive | `editArchive.ts` writes **v6 + the `IHTX` trailer** (`WRITE_VERSION = 6`) and reads v7. Trailer sections today: `STEP`, `MASK`. A reader skips a section tag it does not know |
| Restore | steps stay packed until undo, redo or branch travel reaches them (ADR-112, 2c) |
| Tests | `e2e/history-forks.spec.ts`, `lib/historyForks.test.ts` |

## Decided: `BRCH` is a trailer section, no v8

Chris, 12-17. ADR-113 §4 proposed archive **version 8, compat 7**. The writer
has stayed on v6 + trailer, and the trailer already carries a section (`MASK`)
that older readers skip with no version bump, so `BRCH` is a third trailer
section: no version change, and the release before opens the photo and drops
only the branches (ADR-118's rule). ADR-113 carries the amendment.

## The night, in PRs

Each PR red test first, one `pnpm gate` at its end. The archive and restore
are L3.

1. **Engine: export and import branches.** `capture_state` gains the branch
   list (frame v4, transport only, ADR-113 §1) when forks are on; a restore
   entry point takes branches back and re-anchors each to the restored step's
   fresh node (§2). The fork is written as a position (`fork_kind`,
   `fork_index`), never a node. Red: a cargo test that captures a forked
   history and restores it into a fresh engine, then `take_branch` returns the
   same pixels.
2. **Archive: the `BRCH` trailer section.** In the `IHTX` trailer's table
   beside `STEP` and `MASK`, against the same PNG pool; no version or
   `compat` change; decode skips a branch whose fork is not in the saved history. Local
   `SavedEdit.branches?` (optional, no Dexie bump). Forks off: the archive is
   byte for byte today's. Red: `editArchive.test.ts` round trip with two
   branches and one trimmed fork; the masterV6Reader fixture still opens it.
3. **Restore on both resume paths.** From the saved edit and from the op log
   (main timeline from the log, branches from the record, §3). Red:
   `history-forks.spec.ts` gains "a branch survives a reload", on both paths.
4. **Rollback drill.** The release before opens a photo saved with branches,
   with its edit, and without them (ADR-118 decision 2).
5. **Measure** (ADR-113 §5.2, ADR-120): a 24 MP photo with 12 branches, save
   bytes and time, and wasm memory after a restore against the 512 MB undo
   cap and 4 × D.

Not in the night: the Beta coming off (§5.3 needs four weeks in the Beta
ring), and the list's keyboard and screen-reader pass (§5.4), which is its
own UI PR.

## Done means

- A forked history reloads with its branches, from the cloud copy and from the
  local copy.
- Forks off writes the same bytes as before.
- The release before opens it, edit intact.
- The measurement table is in ADR-113.

---

[← Native PSD Support (plan)](22-Native-PSD-Plan.md) · [Contents](README.md) · [Remove Without the Static (plan) →](24-Remove-Fill-Plan.md)
