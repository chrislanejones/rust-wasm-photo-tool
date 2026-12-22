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
live document, 3 = step `fork_index` of **any branch** in this section,
written before or after this one (the DAG case `take_branch` already walks);
the reader resolves anchors once all branches are read. Not only an earlier
one, because a parent can be newer than its child: take a branch and the
timeline you left becomes a new branch, while a branch that forked off that
timeline earlier now hangs from it. (Amended 12-19-2026 to say what is
built.) The writer maps `fork_node` to that position at save time; a branch whose fork isn't in the saved history (it was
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
2. Measured: save bytes and time, and memory after a restore against the
   512 MiB cap + 4 × D (ADR-120), with **the most branches the undo cap holds
   at 24 MP (4, all forked at one step), and 12 at 2400 × 1600**, the size
   that holds them beside 12 undo steps. Both are in the Measured tables
   below (12-18-2026, and again after the restore-memory fix): every case
   within budget. (Amended 12-19-2026: 12 branches on a 24 MP photo can't
   exist under the cap, which holds five 24 MP steps in all.) If Chris picks
   (b) or (c) on the ADR checklist, this commit is reverted.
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

## Implementation notes, 2026-12-18 (doc 23 step 3, `feat/tm-3-restore`)

- **The saved-edit road** (`loadFromSaved`, a v7 record): the record's
  steps, then each branch's steps (`stash_live_as_snapshot(3, …)`) and the
  branch (`add_restored_history_branch`), then the live stack, then
  `finish_history_branch_restore`. The cloud copy takes this road too.
- **The op-log road (§3).** The log restores the live document and the
  main timeline as before. With the Beta on and branches in the local
  record, the engine first checks the record is the log's state
  (`begin_log_history_restore`): the record's live composite equal to the
  log's pixel for pixel, and no more undo or redo steps than the log has
  gestures on each side of its cursor. Then the record's steps go in beside
  the log's gestures, in the same lockstep a live session keeps (undo and
  redo still seek the log; the step only answers "which node am I"), its
  branches after them, and the log's live document is put back. A record
  that fails the check gives no branches and the resume is exactly what it
  was (`an_op_log_resume_takes_nothing_from_a_record_older_than_the_log`).
  With the Beta off, or no branches saved, this road reads nothing new.

## Measured, 2026-12-18 (§5.2, doc 23 step 5, `feat/tm-3-restore`)

`editArchive.budget.test.ts` (`BENCH_BUDGET=1`), "Time Machine: a 24 MP
photo with 12 branches". Each row ran in its own process, so the restore got
a fresh wasm instance. Setup: Node 22, the release wasm of this branch (1,058,300 B), a 4-CPU container. The photo
is the bench's synthetic image (smooth fields plus grain), which PNG barely
compresses: about 42 MB a step at 24 MP. A fork is a stroke, undone, then a
new edit. Save is `capture_state` plus `encodeArchive`. Memory is the wasm
`Memory` size after the restore. Wasm memory never shrinks, so that is the
restore's high-water mark. The budget is the 512 MiB undo cap plus 4 × D
(ADR-120). *D* is one RGBA copy: 96,000,000 B (91.6 MiB) at 6000 × 4000,
and 15,360,000 B (14.6 MiB) at 2400 × 1600.

| Case | Forks | Branches held (of 12) | Undo | Save: capture + encode | Archive bytes (branches) | Restore | Wasm after restore | vs cap + 4 × D |
|---|---|---|---|---|---|---|---|---|
| 24 MP, 12 forks along the timeline (the plan's case) | on | **0** | 5 | 5.0 s + 0.21 s | 323,513,757 (0) | 13.4 s | 917 MiB (10.0 × D) | **over** by 39 MiB (878) |
| same edits | off | — | 5 | 4.9 s + 0.21 s | 323,513,757 | 12.9 s | 917 MiB (10.0 × D) | **over** by 39 MiB |
| 24 MP, 12 forks at one step (the most 24 MP holds) | on | **4** | 1 | 4.8 s + 0.24 s | 296,785,785 (169,038,033) | 15.4 s | 1,284 MiB (14.0 × D) | **over** by 406 MiB |
| same edits | off | — | 1 | 2.0 s + 0.07 s | 127,747,752 | 4.5 s | 555 MiB (6.1 × D) | within (878) |
| 2400 × 1600, 12 forks along the timeline | on | **12** | 12 | 4.1 s + 0.21 s | 248,422,857 (150,043,381) | 9.3 s | 554 MiB (37.9 × D) | within by 17 MiB (571) |
| same edits | off | — | 12 | 1.7 s + 0.06 s | 98,379,476 | 4.4 s | 233 MiB (15.9 × D) | within |

The first save after the restore took 1.5 s, 1.4 s and 0.3–0.6 s.

What it says:

1. **There are no 12 branches on a 24 MP photo.** §5.2 can't be met as
   written. A 24 MP step counts 96 MB against the 512 MiB cap, so the cap
   holds five steps in all, and branches go first (ADR-086). With 12 forks
   along the timeline, none survive the editing. With every fork at one
   step, 4 do. The 12-branch save cost is measured at 2400 × 1600, the size
   that holds them beside 12 undo steps.
2. **Over budget, said plainly.** Restoring 4 branches at 24 MP peaks
   406 MiB over cap + 4 × D, and the same edits with forks off are within.
   Per branch step, the restore adds about 2 × D of wasm memory: (1,284 −
   555) / 4 = 182 MiB at 24 MP, and (554 − 233) / 12 = 27 MiB, or 1.8 × D,
   at 2400 × 1600. The cap counts 1 × D for each. The likely cause: branch
   steps always restore through the layers path (build the step live, then
   `stash_live_as_snapshot` packs it), and a one-layer main step goes in as
   plain pixels. Not fixed here; it is the follow-up before the Beta comes
   off.
3. **Forks on with nothing held costs nothing.** The plan's 24 MP case
   writes the same archive bytes as forks off, in the same time.
4. **The plain 24 MP restore of 5 steps is already 39 MiB over**, with
   forks off. That's master's restore, one of the old paths ADR-120 expected
   to read over budget the first time.
5. **Save time with branches is 2–2.5 × forks off** (PNG-encoding the
   branch steps). Archive bytes grow by the branch steps' PNGs: about 42 MB
   each at 24 MP and 12.5 MB each at 2400 × 1600, on a photo that barely
   compresses.

**Question for Chris (kind 2, no version change):** what should §5.2 ask
for, given point 1?

- (a) Read it as "the most branches the cap holds at 24 MP, and 12 at the
  size that holds them", as measured above.
- (b) Give branches a cap of their own.
- (c) Count a packed step at its PNG size, not its pixel size. More would
  fit, and the memory rows above would have to be measured again.

I'd pick (a) for the Beta-off check, with point 2 fixed first.

## Measured again after the fix, 2026-12-18 (`feat/tm-4-restore-memory`)

Point 2 above is fixed. A per-call probe of the 24 MP restore found three
costs a branch step paid that its undo budget never counted:

1. **`push_restored_layer` took `&[u8]`.** wasm-bindgen copies the JS array
   into wasm memory, and the engine then copied it into a new layer, so the
   pixels were in memory twice at the peak. It takes `Vec<u8>` now and keeps
   that buffer. The JS call is unchanged (a `Uint8Array`).
2. **A packed step held its composite PNG beside its layers' PNGs.** When
   one layer's pixels *are* the composite (the compositor's straight-copy
   case, `layer_that_is_the_composite`, now shared by both), the composite
   is that layer's PNG: same pixels, same encoder, same bytes. It is shared,
   and no composite-sized scratch is built to find that out. Any other
   stack is flattened and encoded as before.
3. **A held PNG kept its encoder's spare capacity.** The output `Vec` grows
   by doubling, so a 40 MB PNG sat in up to 64 MB for the life of the step.
   History's held PNGs are trimmed now; a save's short-lived ones are not.

Nothing saved changes: the archive bytes are identical in all six cases.
Both builds ran in the same session, back to back, one process per row,
because this session's machine was slower than the first table's.

| Case | Forks | Branches | Wasm after restore, before → after | vs cap + 4 × D | Restore, before → after | Save (capture + encode) |
|---|---|---|---|---|---|---|
| 24 MP, 12 forks along the timeline | on | 0 | 917 → **734 MiB** (8.0 × D) | within (878) | 16.9 → 17.4 s | 6.0 → 6.0 s |
| same edits | off | — | 917 → **734 MiB** | within | 16.9 → 17.1 s | 5.9 → 5.8 s |
| 24 MP, 12 forks at one step | on | 4 | 1,284 → **651 MiB** (7.1 × D) | within (878) | 19.2 → 15.5 s | 5.6 → 5.8 s |
| same edits | off | — | 555 → **490 MiB** | within | 5.7 → 4.7 s | 2.5 → 2.4 s |
| 2400 × 1600, 12 forks along | on | 12 | 554 → **382 MiB** (26.0 × D) | within (571) | 11.1 → 11.5 s | 4.9 → 5.0 s |
| same edits | off | — | 233 → **147 MiB** | within | 5.3 → 5.3 s | 1.9 → 1.9 s |

- **Every case is within the 512 MiB cap + 4 × D now**, including master's
  own 5-step 24 MP restore, which was 39 MiB over.
- **A restored branch step costs about its PNG.**
  `branchRestoreMemory.engine.test.ts` pins it at no more than 1 × D (what
  the cap counts). It was 1.91 × D on #670's build and is 0.45 × D now.
- Save and restore times are unchanged within run-to-run noise. The restore
  with branches is faster, because a one-layer step is encoded once, not
  twice.

The §5.2 question above is still Chris's: 24 MP holds at most 4 branches
under the cap. The recommendation (a) no longer waits on point 2.

## Re-run on today's master, 2026-12-20 (`feat/time-machine`, on v10.6)

The 2400 × 1600 / 12-branch row, again, on the merge of the Time Machine
stack onto master `c5dd305d` (v10.6, with #688's edit-revision autosave).
Same command, one process per row; the release wasm of this branch is
1,094,836 B (master's: 1,082,459 B).

| Case | Forks | Branches | Wasm after restore | Archive bytes (branches) | Restore | Save (capture + encode) |
|---|---|---|---|---|---|---|
| 2400 × 1600, 12 forks along | on | 12 | **382 MiB** (26.0 × D), same | 248,422,857 (150,043,381), same | 8.7 s | 3.6 s + 0.17 s |
| same edits | off | — | **147 MiB**, same | 98,379,476, same | 4.1 s | 1.4 s + 0.05 s |

Memory and bytes are identical to the table above. The times are 20–30 %
faster than the fix's run and within 10 % of the first table's; that run
noted its machine was slower, so this is the machine, not the code. Nothing
in the table above changes.
