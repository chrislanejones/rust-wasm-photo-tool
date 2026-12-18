# ADR-113: Time Machine branches are saved as snapshot steps in the archive, not as op logs
Date: 2026-11-28   Status: **Accepted** 2026-12-17, Chris (decided 12-01, file flipped 12-17; build is the next big night, ticket #8; drafted on `adr/113-time-machine`)   Relates to: ADR-003, ADR-086, ADR-088, ADR-112, ticket #8

## Context

History forks (ADR-086, a Beta) keep the redo tail an edit-after-undo would
drop, as a `Branch { id, label, fork_node, steps: Vec<Snapshot> }`, listed
under History as the Time Machine. Branches live **in memory only**: a reload
loses every one, and the ADR lists that as the feature's main cost.

ADR-112 (archive v7) gave each saved undo step its full layer stack, and
reserved a `BRCH` section beside `STEP` so this record would not be redesigned
for #8 (ADR-112 §7). This ADR says how a branch uses that slot, whether the op
log has to change, and when the Beta can come off.

Three facts from the code (master `6440463`):

- **Branches are snapshots, not logs.** `Branch::steps` are `Snapshot`s, the
  same structure as undo steps. ADR-052's "a branching history needs cheap
  branches" was about LOG-backed branches; ADR-086 chose snapshot-backed ones
  on purpose, inside the 512 MB undo budget.
- **The op log is linear.** `OpLog::append` with the cursor rewound drops the
  tail (truncate-on-branch). Its Dexie tables already carry a `branch` column
  (`opLogs: [photoId+branch+chunkSeq]`, `keyframes: [photoId+branch+atOp]`,
  always `"main"`, ADR-003), but `oplogManifests` is keyed by `photoId` alone,
  so one log per branch would need a new manifest key: a Dexie `.version()`
  bump.
- **`Snapshot::node` is per session.** Minted by `History`, never persisted.
  A saved branch cannot name its fork by node.

## Decision (proposed)

### 1. A branch is saved in the archive's `BRCH` section, as steps

```text
  BRCH: branch_count(4) {
          label
          fork_kind(4)  fork_index(4)     -- where it hangs, see 2
          step_count(4) { the STEP record for one step } × n
        } × N
```

Each step is ADR-112's per-step record, against the **same PNG pool** as
`STEP`. A branch step whose pixels equal an undo step's costs no pixel bytes
(the common case: a branch is usually a few steps of shapes or adjustments).
Locally: `SavedEdit.branches?: { label, fork, steps: SnapEntry[] }[]`,
optional, no Dexie bump.

Written by `capture_state` (frame v4, transport only) when history forks are
ON and branches exist; with forks off the section is absent and the archive is
byte-for-byte ADR-112's.

### 2. A branch names its fork by position in this archive

`fork_kind` 0 = undo step `fork_index`, 1 = redo step `fork_index`, 2 = the
live document, 3 = step `fork_index` of an earlier branch in this section (the
DAG case `take_branch` already walks). The writer maps `fork_node` to that
position at save time; a branch whose fork isn't in the saved history (it was
trimmed) is not saved. On restore, nodes are minted fresh and the branch is
re-anchored to the restored step's node.

### 3. The op log stays as it is: no v18

Branches are snapshot steps, so nothing about the op log or its persistence
changes. A resume from the op log (the usual path) restores the main timeline
from the log and the branches from the saved edit record, which is written on
every save beside the log. If the record is older than the log (a save in
flight), branches whose fork can't be found are dropped, not guessed.

Rejected: **op-log branches** (one log per branch under the existing `branch`
column). Cheaper per branch for long pixel histories, but it needs a manifest
keyed by `[photoId+branch]` (a Dexie bump and an upgrade function), a branch
table, and replay for every branch restore. Worth it only if snapshot branches
are measured too big.

### 4. Archive version

> **Amended 2026-12-17 (Chris): `BRCH` is a trailer section; no v8.** See the
> amendment at the end. The paragraph below is the original proposal.

`version 8, compat 7`. v9.84 (ADR-112's reader) reads a v8 archive and skips
`BRCH`: the user loses the branches on that device, never the edit. A v9.84
save over it writes v7 and drops them; branches are evicted first anyway
(ADR-086), so this matches how the feature already treats them.

### 5. When the Beta comes off

All of these, in order:

1. Branches survive a reload (this ADR), e2e on both resume paths.
2. Measured on a 24 MP photo: save bytes and time with 12 branches, and
   memory after a restore against the 512 MB budget.
3. Four weeks in the Beta ring with no "the editor got heavy" report
   (ADR-086's pre-mortem sign) and no "Cloud archive could not be read" in
   Diagnostics.
4. The Time Machine list keyboard- and screen-reader-checked (it is a list of
   buttons today).

Then the default flips to ON in `lib/historyForks`, and Settings › Beta keeps
an Off switch for one release.

## Consequences

+ A branch outlives a reload, which is the one cost ADR-086 called the
  feature's main one.
+ No op-log change and no Dexie change.
- Saves with branches are bigger; bounded by the undo budget (branches share it
  and go first).
- A third reader of the STEP record encoding (undo, redo, branch steps), which
  is why it is one function, not three.

## Pre-mortem

Six months later this was a mistake because people with long pixel histories
kept 12 branches of full-size steps and every save carried them: autosave got
slow on exactly the users who like the feature. Warning sign: capture bytes per
save with forks on, against forks off, on the same document.

## Amendment, 2026-12-17: `BRCH` rides in the trailer, no v8 (Chris)

Chris, 12-17: use `BRCH` as a trailer section, no v8.

The archive writer never moved to v7: it still writes **v6 + the `IHTX`
trailer** (`editArchive.ts`, `WRITE_VERSION = 6`), and the trailer already
carries a section older readers skip with no version change (`MASK`).
ADR-112 §7 named this path for `BRCH` ("while the writer is still on the v6
trailer, `BRCH` goes in the trailer's table with the trailer's `compat` left
at 7"), and `editArchive.rollback.test.ts` pins that an unknown `BRCH` in the
trailer is skipped.

So §4 becomes:

- **`BRCH` is a section in the trailer's table**, beside `STEP` and `MASK`,
  against the same PNG pool. Archive version stays 6 + trailer; the trailer's
  `compat` stays 7. Nothing is bumped.
- **The release before opens the photo with its edit and drops only the
  branches** (ADR-118's rule): a v6 reader stops after the body; a trailer
  reader without `BRCH` skips the section.
- A save by an older build over it writes no `BRCH`, so the branches go,
  as §4 already accepted for v8.
- If the writer ever moves to v7, `BRCH` moves with the other sections into
  the v7 table; that is the writer's change, not this ADR's.

§1's record layout, §2's fork positions, §3 (no op-log change) and §5 (when
the Beta comes off) are unchanged.

## Implementation notes, 2026-12-18 (doc 23 step 1, `feat/tm-1-engine`)

Nothing here changes a decision above. Three things the code had to settle:

- **The capture frame stays v4.** MASK already took v4, so §1's "frame v4"
  holds as written: the branches are a tagged `BRCH` tail after the MASK
  trailer, written only with forks on and a branch held. Nothing before the
  tail moves when it is there (`forks_on_writes_the_forks_off_frame_then_only_the_branch_tail`),
  and with forks off the frame is master's byte for byte (pinned against
  master `4112c7ae`'s bytes, `forks_off_capture_state_is_byte_for_byte_masters`).
  A branch step names pixels the frame already carries (the canvas, an
  undo or redo step's composite, a STEP pool slot) instead of sending them.
- **§2, `fork_kind` 3, counts through every branch's steps in the section,
  not only earlier ones.** Branches are kept in age order, and taking a
  branch archives the timeline it displaces as the newest, so a parent can
  be newer than its child (test: `a_branch_off_a_branch_comes_back_hanging_off_the_same_state`).
  Writing parents first would change the order the branches come back in,
  and with it their ids, which goes first under the budget, and the panel.
  The reader resolves every anchor once all branches are read. **Chris:
  this reads "an earlier branch" as "a branch"; say if you want it the
  other way.**
- **Re-anchoring is by the node each restored step was given, by
  position.** The restore notes the node it mints for undo step *i*, redo
  step *i* and branch step *i*; a branch then hangs off that node. A fork
  the undo budget trimmed during the restore has no live node, so its
  branch is dropped. Looking the index up in the restored stack would have
  grafted it onto whichever step is at that index now
  (`a_branch_whose_fork_was_trimmed_is_dropped_not_misanchored`).

## Implementation notes, 2026-12-18 (doc 23 step 2, `feat/tm-2-archive`)

- **`BRCH` continues `STEP`'s PNG pool and `MASK`'s mask list.** It writes
  the pool and mask counts it starts from, then only its own new entries,
  so a branch step costs only pixels no step or the canvas already has; one
  that repeats them points at them. A reader whose `STEP` or `MASK` did not
  read the same way skips `BRCH` (the counts don't match) and opens the
  photo without branches, never with a branch on the wrong pixels.
- **A reader drops a branch whose fork is not in the saved history**, and
  any branch that hangs off a dropped one, renumbering the kind-3 indices
  of those kept. v9.84's reader (`masterV6Reader`) and v10.3's skip the
  section by its tag: same edit, no branches.
