# ADR-127: An opened file keeps its own size; a pasted picture is still trimmed

- **Status:** **Accepted** 2026-12-31 (ADR checklist, d31b-adr127, recommended). Built in this branch, on its own.
- **Date:** 2026-12-29
- **Deciders:** Chris
- **Relates to:** ADR-016 (the Canvas layer), ADR-070 (one op-log version per release), ADR-112 (the archive trailer), ADR-117 (`.ihorse`), ADR-118 (a format change opens in the release before it)

## Context

A PNG with clear margins loses them. Measured 12-27-2026 on v10.12's code:

| File | Opens as | Exports |
| --- | --- | --- |
| 800×600, a 240×360 picture in it | 260×380 canvas (240×360 + the 10 px border) | 240×360 |
| 800×600 photo flattened on a clear canvas | 820×620 canvas | its trimmed size, where its edge is clear |

- **The margin goes at import, not at export.** `set_artboard_border`
  (`src/lib.rs`) measures the photo layer's drawn pixels and rebuilds the
  document around them, plus the border. By the time Export runs there is
  nothing to put back.
- **Export trims again.** `excluding_background_parts` crops to the drawn
  pixels, so keeping the margin in the document alone would not be enough.
- **Nothing saved holds the file's place.** Not the edit record (`SavedEdit`),
  not the op log. Kept in memory only, a photo would export 800×600 before a
  reload and 240×360 after it. Same photo, two answers: worse than today.
- **"The file always wins" is wrong too.** Chris decided 12-18-2026 that a
  311×452 picture pasted on a clear 500×500 canvas exports 311×452
  (`e2e/pasted-picture-size.spec.ts`).

The stakes: icons, logos and sprites are saved with margins on purpose, and a
wrong size is found after the file has been sent somewhere. The saved record is
user data, so the change has to survive a rollback.

## Decision

**A file that was opened keeps its own size. A picture pasted or dropped onto a
canvas keeps today's trim.** The document remembers which it is, in one saved
field.

### 1. The field

`frame`: a box in document pixels, and what it is.

| Value | Set by | Export's size |
| --- | --- | --- |
| `file` + x, y, w, h | opening a file as a photo: import, a drop into the gallery, a gallery switch to a photo with no saved edits, an AI result | the box, grown to hold anything drawn outside it |
| `page` + x, y, w, h | New Canvas | the drawn pixels, as today; the box only when nothing is drawn |
| none | every photo saved before the field, and a document after a crop or a new canvas size | the drawn pixels, as today |

Adding a picture to an open document (Add to Layer, a paste, a drop onto the
canvas) never sets or changes it. That is the whole difference between
"opened" and "pasted": which call brought the picture in, never a guess from its
pixels.

- **Opening** builds the document as the *file's* size plus the border. The
  800×600 file opens as 820×620, and the margin is on screen.
- **The border setting** rebuilds around the box instead of the drawn pixels.
- **Turn, flip and resize** move the box with the picture. **Crop and canvas
  size** drop it: that size was chosen outright.
- **Undo** brings back the box its step had.
- The status bar, Resize & Compress and Export read one number, as
  `usePhotoBounds` gives them now.

In the engine this replaces `pages`, which already remembers a New Canvas's
page, in memory only, for the empty-canvas fix in #746.

### 2. Where it is saved, and what a rollback does

| Format | Change | Version bump? | The release before it |
| --- | --- | --- | --- |
| Edit record (`SavedEdit`, IndexedDB) | optional `frame`, not indexed, as `branches` was | no, and no Dexie bump | ignores it |
| Cloud archive | a `FRAM` section in the v6 trailer | no: a reader skips a section it doesn't know | skips it |
| Op log | one op appended at the end of the enum | **v19 → v20** | can't read v20: retires the log and opens the picture |
| `.ihorse` | optional `frame` in `project.json` | no, `minReaderVersion` stays | ignores it (the drill checks) |

The rollback rule is ADR-118's: the build before it opens the photo with its
edit and drops what it can't read. After a rollback the photo **exports trimmed,
as it does today**, and loses only the undo steps the op log held. If that older
build saves the photo, the field is gone for good: "none", so today's trim.

The op log is the only bump, and it is that release's one bump (ADR-070). The
undo steps need the field as well: an archive step without it would undo a crop
and forget the size the file had. The
`FRAM` section and the record therefore hold one box for the canvas and one for
each step; a step without one reads as "none". (The `STEP` section itself does
not change: its layout is what v10.13 reads.)

### 3. Old photos

A photo saved before the field **exports as it does today**, for as long as it
exists. Its margin is not in the saved document, so nothing can restore it
without opening the original again, and that would move the edits made since. No
migration, no question to the user. Opening the original file as a new photo
gets the field.

### 4. The empty canvas that was reopened

#746 left one edge: a canvas drawn on, emptied, saved and **reopened** exports
with its border, since the page's place is only in memory. `frame: page` in the
record settles it with no code of its own.

## Alternatives considered

- **Leave it.** Rejected: the size is wrong with no message, and only on files
  whose margin somebody made on purpose.
- **Always export the file's size.** Rejected: breaks the pasted picture
  (12-18-2026).
- **Remember it in memory only.** Rejected: a different file after a reload.
- **Read the original's size again at export.** It needs no saved field.
  Rejected: the size alone doesn't say *where* the drawn part sat after a turn
  or a resize, and the original can be missing (a cloud-only photo, "Keep full
  quality" off).
- **Paint the margin with alpha 1 so the trim keeps it.** Rejected: it changes
  the user's pixels, and a JPEG or a flatten would show it.
- **A preference, "Keep clear margins".** Rejected: a second saved format, and
  one more setting to know about, where the way the picture came in already says
  what is wanted. An Export checkbox can come later without a format change.

## Pre-mortem (mandatory)

Six months on, exports come out bigger than the picture, with a clear band down
one side. A path that changes the document's size did not move the box: a new
crop, or a restore that takes the log's road rather than the archive's. The
pixels are right and the box is stale, so nothing fails loudly.

What limits it: the box is checked where it is read. One that does not lie
inside the document counts as "none", and export falls back to today's trim. The
engine changes size in few places, all of which call `forget_page` or move the
page today; the new field takes the same calls, and a test drives each one. The
warning sign in review: a PR that sets `self.width` and doesn't mention `frame`.

The second failure is quieter: a paste path starts calling the *open* road, and
the 12-18 decision breaks. `pasted-picture-size.spec.ts` stays as it is and must
stay green, unedited.

To turn it off: stop writing `file`. The reader treats the photo as "none", with
no format change.

## Consequences

- An opened file with margins gets a bigger canvas than today, and more memory
  with it: 820×620 instead of 260×380 in the measured case. A 6000×4000 sheet
  with a small drawing on it costs what a 6000×4000 photo does (ADR-120).
- Someone who relied on the trim has to crop. Worth a line in the release notes.
- It is an **L3** change: engine, op log and archive. It wants a release of its
  own bump, not a night beside other format work.

### Tests it needed (written: see As built)

| Test | Proves |
| --- | --- |
| 800×600 file with a 240×360 picture: opens 820×620, exports 800×600 | the bug |
| The same after a save and a reload; and from the cloud copy alone | the field is saved, in both stores |
| 311×452 pasted on a clear 500×500 exports 311×452 | `pasted-picture-size.spec.ts`, unchanged |
| A picture dropped onto an opened 800×600 file: still 800×600; hanging over its edge: grown to hold it | the box and the drawn pixels together |
| Turn, flip, resize: the box follows. Crop, canvas size: it is dropped. Undo and redo of each | the box moves with the document |
| The border setting on, off, changed: the exported size stays | the border is not the file |
| A photo saved by the release before: exports as it did | old photos |
| A canvas drawn on, emptied, saved, reopened: exports its page | #746's last edge |
| Log v20: encode, decode, replay = the live document; a v19 log still opens | the bump |
| Rollback drill against the release before, local store and cloud copy alone | ADR-118 §2: "opens, drops the box" |
| A box outside the document counts as none | the pre-mortem |

## Questions for Chris

1. Is "opened keeps, pasted trims" the rule? (Recommended.)
2. A drop into the **gallery** opens a photo, and a drop onto the **canvas** adds
   to one. Is it right that the two differ here? (Recommended: yes. They already
   do different things.)

## As built

Night 12-31-2026, op log v20.

- **The field** is `src/frame.rs`: one box and its kind (1 file, 2 page), in
  place of `pages`. `frame()` checks the box where it is read. Every place that
  sets the document's size moves it or drops it; `tests/file_frame.rs` drives
  each, with undo and redo.
- **An AI result keeps the box the file had**, rather than becoming a new file.
  The model is sent the whole document, border included, so calling the result
  "the file" would add a border on every run. A result of another size has none.
- **A layered file (`.ora`, `.psd`, a plugin's format) still trims.** Its size
  can include our own border, so it can't be taken as the file's (Chris,
  01-01-2027; [Parking Lot](../PARKING_LOT.md)).
- **The border setting on a New Canvas** still goes around its bottom picture's
  drawn pixels, as before. Only an opened file's box holds it open.
- **The op log's base has no room for a new field** (its tuple is at postcard's
  limit), so the log says the box in its first op, `Op::Frame`, joined to the
  first step. It is no undo step. A document with a frame has two more ops.
- **The capture** the autosave reads carries the boxes too (its version is 5;
  it is never stored).
- **Rollback, measured** (`e2e/archive/rollback-drill-v20.spec.ts`, v10.16's
  production build on the same IndexedDB): it opens the photo with its edit and
  its undo steps, exports it trimmed, and writes no byte of the v20 log. One
  thing the table above doesn't say: v10.16 saves a photo again when it can't
  read its log, so **opening** a photo there is enough to lose the field. A
  photo not opened during the rollback keeps it. Run again against v10.17's
  production build on 01-01-2027, with the same result.

| Test | Where |
| --- | --- |
| Opens, exports, reload, saved edit alone, a drop on it, emptied canvas, `.ihorse` | `e2e/opened-file-size.spec.ts` (all five red on v10.16) |
| Pasted on a clear canvas | `e2e/pasted-picture-size.spec.ts`, unedited |
| Log v20, and a log v10.16's engine wrote | `tests/oplog_v20_frame.rs` |
| The `FRAM` section, skipped, damaged, with branches | `app/src/lib/editArchive.frame.test.ts` |
