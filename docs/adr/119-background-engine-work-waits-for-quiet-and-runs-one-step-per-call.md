# ADR-119: Background engine work waits for quiet, and runs one step per call
Date: 2026-12-17   Status: **Accepted** 2026-12-20 (ADR checklist, recommended; revert this commit if Chris picks otherwise)   Relates to: ADR-024 (the engine in a worker), ADR-112 §2 (the undo build), ADR-081 (one async grammar)

## Context

The engine is one worker with one queue (ADR-024). Whatever runs on it, the
next brush dab waits behind.

Two measured cases where work nobody asked for blocked the hand:

- **The autosave capture.** `capture_state()` PNG-encodes the composite,
  every undo step and every layer: 1.1–1.6 s on the worker for a 2068×1556
  document with two strokes. The save timer armed at stroke end and fired
  just as the next stroke began, so every `paint_move` queued behind it: the
  "wait to see my stroke" report. Fixed with `whenStrokeQuiet`
  (`lib/strokeGate.ts`): the save waits until no stroke has ended for a quiet
  window, bounded by a maximum wait so a backup is never starved.
- **The undo build after an op-log resume.** The first save rebuilt every
  undo step inside `capture_state`: 4.8 s and 1.3 GB of wasm memory at 2078²
  with 20 steps (ADR-112, 11-28). Now `lib/undoHistoryBuild.ts` builds one
  step per engine call (about 0.3 s at that size) after 1.5 s with no edit,
  and any edit restarts the wait. The save that follows took 168 ms.

Both landed as fixes. The pattern is not written down, so the next
background job (thumbnails, a cache warm-up, a Time Machine branch pack) can
be written as one long call again.

## Decision

**Engine work the person did not just ask for waits for quiet and runs in
short calls.**

1. **Quiet first.** It starts only after a quiet window with no edit, read
   from the engine's own edit revision (`oplog_edit_revision`) or the stroke
   gate, not from a timer since some UI event. An edit restarts the wait.
2. **One step per call.** A call does one bounded unit (one undo step, one
   tile row, one thumbnail) and returns how much is left. The target is a
   call under about 300 ms at the largest common document size; a call that
   cannot be split that fine says so in its doc comment with a measurement.
3. **Superseded, not cancelled mid-call.** A newer start drops the older job
   between calls (a token, like `startUndoHistoryBuild`), never by
   interrupting the engine.
4. **Bounded deferral where data is at stake.** A job that protects user data
   (the autosave) has a maximum wait after which it runs anyway.

## Alternatives considered

- **A second engine worker for background work.** Rejected for now: the
  document lives in one wasm instance's memory; a second instance needs its
  own copy (double the memory ADR-120 is about) and a way to bring results
  back, which is the atomicity cost ADR-024 already paid once.
- **`requestIdleCallback` on the main thread.** Rejected: idle on the main
  thread says nothing about the worker's queue, which is where the wait is.
- **Making each job fast enough.** Always welcome, never sufficient: the
  document size is the user's, and a job fast on 12 MP is slow on 48 MP.

## Pre-mortem (mandatory)

Six months on, a person edits continuously for twenty minutes and the undo
build never runs, so the save after a crash has no undo history. Quiet never
came. Mitigation: decision 4 for any job whose absence loses data; for the
undo build the cost of never running is the v9.84 behavior (no undo across a
reload), which is the documented fallback, not a loss of the picture.

## Consequences

- Background work finishes later in wall time and in more calls. Measured
  for the undo build: 20 calls, 4.1 s in total, the slowest 320 ms.
- Every such job needs a "how much is left" answer from the engine, and the
  UI can show progress from it (`useUndoHistoryStore.pending`).
- Review question for a new background job: what is the longest single call
  at 2078² and at 48 MP?

## Accepted, 2026-12-20

Checked against master `c5dd305d`: decision 1's quiet window has two readings on master now, `oplog_edit_revision` (src/lib.rs) and, since #688 (v10.6), the engine's `edit_revision()` that autosave decides "unsaved" by. Nothing here changes code.
