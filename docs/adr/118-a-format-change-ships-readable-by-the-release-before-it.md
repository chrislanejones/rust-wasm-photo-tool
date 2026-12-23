# ADR-118: A format change ships readable by the release before it
Date: 2026-12-17   Status: **Accepted** 2026-12-20 (ADR checklist, recommended; revert this commit if Chris picks otherwise)   Relates to: ADR-070 (op-log variants are append-only), ADR-112 (the archive trailer), ADR-116 (op log v19), ADR-117 (.ihorse)

## Context

Vercel's instant rollback puts the previous build back in seconds. Nothing
rolls back the user's data: a photo saved by the new build stays in IndexedDB
and in the cloud, and the old build is the one that has to open it.

ADR-112 met this the hard way. Its first plan wrote cloud archive **version 7**
at once, and v9.84 answers a version it does not know with "could not be
read": on a device with only the cloud copy, the photo would open with **no
edit**. The plan was changed to write **v6 plus a trailer** first (the
`IHTX` magic after the v6 body, ignored by a v6 reader), and the rollback
drill (`e2e/archive/rollback-drill.spec.ts`) proved it: a photo saved by the
new build opens with its edit in v9.84's own build. Version 7 became a later,
separate step.

ADR-116's op log v19 repeated the check with a different answer that is still
safe: v9.98 opens a v19 edit byte for byte, writes nothing into the v19 log,
and retires it (`e2e/archive/rollback-drill-v19.spec.ts` on #610). The photo
keeps its picture; the release before loses only the op-log undo across a
reload.

Both were decided case by case. Nothing says this is the rule, so the next
format change can skip it.

## Decision

**Every change to a saved format ships in a release whose predecessor can
still open what it writes.** "Open" means the photo appears with its edit as
the old build would have drawn it. The old build may drop what it does not
understand (an op log it retires, a trailer it ignores, a field it never
reads); it may not refuse the record, show "could not be read", or write
over the newer data with less.

Saved formats here: the cloud archive, the local `SavedEdit` record, the op
log frames (`OP_FORMAT_VERSION`), the synced preferences document
(`PREFS_FORMAT`), `.ihorse`, and any Dexie schema.

1. **Two steps when the old reader refuses.** If the previous release rejects
   the new version outright, the first release writes something it accepts
   (the old version plus an ignorable extension, like the trailer) and reads
   both; the release after it may write the new version.
2. **A rollback drill per format bump.** The PR that bumps a format carries a
   drill against the previous release's own build, as #610 did, and the PR
   says which of the two answers it got: "opens in full" or "opens, drops X".
3. **One bump per release** (ADR-070's rule for the op log, extended to every
   format), so "the release before" is always one known reader.

## Alternatives considered

- **Roll forward only; never roll back past a format change.** Rejected: the
  rollback is the one fast repair for a broken release, and a rule that
  disables it on exactly the riskiest releases removes it when it matters.
- **Version-gated writes behind a flag flipped after a week.** Rejected as the
  general rule: it is the two-step plan with a timer instead of a release, and
  a flag is one more thing that can be on in one tab and off in another. A
  format may still use it.
- **Leave it to each ADR.** That is today, and it worked twice because the
  same person remembered. It is the case this ADR exists for.

## Pre-mortem (mandatory)

Six months on, a release writes prefs format 4, is rolled back for an
unrelated bug, and the old build resets everyone's saved export recipes,
because it treats an unknown format as empty and syncs the empty document
back. The drill was skipped because "prefs aren't photos". Mitigation: the
format list above names the prefs document, and decision 2's drill question
is the same for it: what does the release before do with this record, and
does it write anything back?

## Consequences

- A format change costs two releases when the old reader is strict. That is
  the price, and it is paid only once per format: the new reader is written
  to accept unknown trailing data or unknown fields from then on.
- Readers become tolerant on purpose: unknown trailing bytes, unknown fields
  and newer minor versions are read past, with one diagnostics line.
- The drill needs the previous release's build on hand; `rollback-drill*.ts`
  already show how to serve both from one origin.

## Accepted, 2026-12-20

Checked against master `c5dd305d` (v10.6): the one format change in flight, Time Machine's `BRCH` trailer section (ADR-113), is exactly decision 1's "old version plus an ignorable extension": no version bump, and the 12-20 drill against v10.6's own build (`e2e/archive/time-machine-rollback.spec.ts` on `feat/time-machine`, local store and cloud copy alone) answered "opens, drops the branches". `BRCH` has since reached master (#669, #670, 12-21).

"Drops" includes a write. The drill checks the photo reopens with its edit; it does not check what v10.6 writes next. v10.6's `savePhotoEdit` writes the whole local record, and its archive writer writes no `BRCH`, so its next save of that photo replaces the record without the branches. A roll forward then finds the edit and no branches (ADR-113 §4: "a save by an older build over it writes no `BRCH`, so the branches go"). This ADR reads that as dropping a field the old build never reads, the same kind of loss as ADR-116's retired op log, not as writing over the edit with less. If Chris reads "write over the newer data with less" to cover it, then `BRCH` needs the old build to keep what it cannot read, and no release can give v10.6 that; the rule would then say so as an exception.
