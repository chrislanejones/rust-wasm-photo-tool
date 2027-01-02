# ADR-129: A quick save of the picture sits beside the full save until it lands

- **Status:** **Accepted** 2027-01-02 (Chris). Built; one commit, revertible.
- **Date:** 2027-01-02
- **Deciders:** Chris
- **Relates to:** ADR-006, ADR-112, ADR-113, ADR-128

## Context

An edit on a photo with one content layer goes to the edit log, on disk in about 0.1 s (#816). A photo with several
layers, or with an edit the log can't record, has only the full save. That one waits for a 2.5 s pause in drawing,
because it holds the engine 0.2 to 0.75 s at 2068×1556 and the next stroke would wait behind it. Measured on a second
layer: a stroke was lost by a reload 0, 0.5 and 1.5 s after it, and kept from 2.5 s.

## Decision

- **`capture_live()`** in the engine: a `capture_state` frame without undo steps. It reuses the PNGs the last full save
  made and stores changed pixels as uncompressed PNG. It changes nothing the next full save writes.
- **`live-<photoId>`** beside `edit-<photoId>` in `image-horse-edits`, 0.3 s after a stroke, or after 5 s of drawing
  without a pause. Every write of `edit-` deletes it in the same transaction.
- **On open**, `loadPhotoEdit` puts it over the full save. That save's own picture becomes the newest undo step. If the
  edits since were only undos or redos, the same steps are divided where the engine stood.
- It names the `edit-` record it was written beside. If that isn't the one on disk, it is ignored.

## Consequences

- A stroke on a second layer is kept by a reload 0.5 s after it. At the very instant, it can still be lost.
- Several edits between two full saves come back as one undo step.
- The engine is held 0.14 to 0.18 s per pause in drawing at 2068×1556, and about 32 MB is written. The first save of a
  new photo, with no PNG to reuse, took 0.26 s and 52 MB.
- No store version change. A build without this ignores the companion and opens the full save, as before. Nothing of it
  goes to the online backup.

## Rejected

- **Run the full save sooner.** It is what made a stroke wait to show (10-07).
- **Shorten the 2.5 s.** The same cost, more often.
