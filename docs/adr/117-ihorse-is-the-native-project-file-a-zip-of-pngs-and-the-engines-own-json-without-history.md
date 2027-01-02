# ADR-117: .ihorse is the native project file: a ZIP of PNGs and the engine's own JSON, without history
Date: 2026-12-15   Status: **Accepted** 2026-12-17, Chris (shipped v10.1; a new saved format; drafted on `claude/trusting-cray-27soqc`)   Relates to: ADR-041 (masks and overlays are session-lived), ADR-060 (no allowlists in the archive), ADR-112 (the session archive), ADR-024 (detect, don't prevent)

## Context

Image Horse has two ways to keep a document, and neither is a file a person
can carry to another device and keep editing:

| | Keeps layers | Keeps text, shapes, arrows, pins as objects | Keeps masks and overlays | A file you hold |
|---|---|---|---|---|
| Session archive (IndexedDB, cloud) | ✅ | ✅ | ❌ (ADR-041: session-lived; ✅ since 12-16-2026, see ADR-041's amendment) | ❌ |
| OpenRaster (.ora) | ✅ | ❌ flattened into pixels on export (`flattenAllLayersInPlace`; drawn into a copy, the photo untouched, since 12-16-2026) | ❌ (✅ since 12-16-2026: drawn in, and editable in `imagehorse:` attributes, docs/07) | ✅ |
| PNG / JPEG / WebP | ❌ | ❌ | ❌ | ✅ |

.ora's export also *changes the open document*: flattening pushes an undo step
per layer and clears redo. (No longer, since 12-16-2026: .ora export uses the
PSD capture, which draws text and shapes into a copy; docs/07's amendment.) And the session archive cannot be handed to
someone: it is a binary blob keyed to a photo id in one browser's storage.

## Decision

### 1. The file

A ZIP, like .ora, so any unzip tool opens it and the /ihorse page can read it
without the engine:

```
mimetype                  first entry, STORED: application/vnd.imagehorse.project
project.json              the manifest (below)
layers/<n>.png            each layer's own pixels; bottom layer = 0
masks/<n>.png             a layer's mask, grayscale in R=G=B, when it has one
mergedimage.png           the picture as it looks
Thumbnails/thumbnail.png  ≤ 256 px
```

`project.json` names the format (`"imagehorse-project"`), the `version` that
wrote it and the `minReaderVersion` that can read it, the canvas size, the
active layer, the export quality, and the layers bottom-first: name, kind
(`canvas` | `content`), visible, opacity, the paths of its pixels and mask,
its color overlay, and its live **texts** and **shapes** as the engine's own
JSON, which is the JSON the session archive already stores
(`PersistedAnnotation`, `PersistedShape`). One object model, two containers:
nothing new to keep in step when the engine grows a field.

### 2. Reading and writing reuse the archive's code

- **Save** reads the document through ONE `capture_state()` call, the read the
  autosave makes, then the mask bytes and the merged image. Saving never
  changes the document (unlike .ora).
- **Open** adds `mergedimage.png` as a new photo with no artboard padding (the
  .ora import's two steps) and rebuilds it through `restoreLayerStack`, the
  function the resume and the batch export already share.
- **Two engine calls are new**: `get_layer_mask(index)` and
  `restore_layer_mask(index, bytes)`. A restore, not an edit: no history step.
  Overlays go back through `set_layer_color_overlay`, then `clear_history()`,
  so an opened project starts with no undo steps like every other open.

### 3. No undo history in v1

A project is the document as it is now. History would carry every earlier
state, including what the person painted over or deleted, and it would
multiply the file size (a 12 MP photo's steps are ~48 MB each raw). A later
version can add it as an opt-in, under a new `minReaderVersion` if older
readers must refuse it.

### 4. Privacy

Hidden layers, layers at 0% opacity and whatever a mask hides are in the file.
That is the point of a project file, and it is also the one way it can leak
what the picture does not show. Settings says so beside the Save button, and
the Save message names what this file holds ("1 hidden layer, 1 mask…")
whenever there is something.

### 5. The file is untrusted input

`parseManifest` refuses a file that is not a project, needs a newer reader, or
asks for a canvas over 16 384 px a side or more than 500 layers. Every text and
shape keeps its scalars and its numeric arrays and nothing else, and a
non-finite number makes the object unreadable. That check is by **shape**, not
by key, so it is not an allowlist (ADR-060): a field the engine adds tomorrow
rides through. Paths cannot leave the archive. A layer whose PNG is not the
canvas's size fails the open with a sentence instead of coming in blank.

### 6. Save in place (12-30-2026, Night 4)

Where the browser has `showSaveFilePicker` (Chrome and Edge, in a secure,
top-level page), a save writes a file instead of downloading one. The first
save of a photo asks where; Ctrl+S then writes into that file; Save As
(Ctrl+Shift+S) always asks. Everywhere else, a save is still a download.

- **Handles live in memory, keyed by photo** (`lib/ihorse/saveTarget.ts`).
  A reload forgets them and the next save asks again. Keeping them in
  IndexedDB would survive a reload but would also mean the browser asking for
  permission again on the first save, and a stored handle is one more thing a
  photo carries that the person can't see. Revisit if people ask.
  **Revisited 12-30-2026 (Night 5):** they are kept in IndexedDB now
  (`lib/ihorse/handleStore.ts`, its own database `image-horse-project-files`,
  photo id → handle). Asking where on every first save after a reload was the
  bigger cost: a permission prompt on a file the person chose is one click,
  and picking the folder and name again is several, with a chance of saving a
  second copy by mistake. A handle names a file; it holds none of its bytes.
  It is forgotten when its photo is deleted. The in-memory map stays for the
  lookup, which must not wait on a read before the picker opens.
- **Open keeps the file (Night 5).** The open picker (`showOpenFilePicker`,
  for Open Project, Ctrl+O and Settings) and a drop
  (`DataTransferItem.getAsFileSystemHandle`, asked for during the drop event,
  since the item list empties after it) give the file itself.
  `lib/ihorse/fileHandles.ts` attaches it to the `File` the way in hands the
  add funnel, and `openIhorseAsNewPhoto` remembers it only once the project
  really is a photo: a refused open (full gallery) keeps nothing. Only a
  `.ihorse` gets one; a `.psd` or `.ora` saved over as a project would stop
  being that file. Browse Files and the New dialog's picker stay file inputs,
  which give copies, as they do for images.
- **One file, one photo.** Remembering a file for a photo forgets it on any
  other photo whose handle `isSameEntry`, so two photos can't take turns
  overwriting one project.
- **Ask, then build, then write.** The picker and the permission prompt need a
  user gesture, and building a large project takes long enough that a key
  press stops counting as one. So the file is chosen first. A failed or
  cancelled pick builds nothing.
- **One save at a time.** A held Ctrl+S joins the save already running.
- **The privacy note (§4) is not repeated** for the same file while its list
  is unchanged. It is the same warning, and ten seconds of it on every Ctrl+S
  teaches people to ignore it. A new file, or a changed list, shows it again.
- **A file that has gone**, or a write the browser refuses, says so in the
  toast, with a Save As… button: a fresh click is a fresh gesture.
- **Ctrl+S is taken before the text-field check**, so it saves the project
  from a text field instead of opening the browser's Save page, which would
  save the editor's HTML.
- **Opening from the desktop.** The manifest registers the installed app as
  the handler for `.ihorse` (`file_handlers`), and `launch_handler`
  (`focus-existing`) sends a double-clicked file to the open window.
  `lib/ihorse/launch.ts` reads `launchQueue` and opens each file through the
  add funnel. A project that opens keeps its handle, so its first Ctrl+S
  writes back into it, after the browser's permission prompt. (Night 5 gives
  the open picker and a drop the same.)

### 7. The status bar says which file, and whether it is behind (12-31-2026, Night 6)

Once Ctrl+S writes into a file, the person needs to know which file, and
whether it holds the photo as it is now. The status bar names the file
(`Holiday card.ihorse`, with a check) and adds **· edited** once the photo has
changed since its last save into it. Where a save is a download, it names the
copy, and its tooltip says Ctrl+S downloads a new one. Nothing is shown until
the photo is saved into a file, or opened from one it saves back into.

- **What counts as an edit.** The engine's edit revision (every history
  change: an edit, an undo, a redo, a branch; texts and shapes are history
  steps too) and the gallery's `layerRevision` (visibility, opacity, a
  rename, the active layer: no undo step). Both only go up. Not
  `annotationsRevision`: a load bumps it just before it says the document
  changed. Not the undo count, which comes back to a saved value on a
  different document (autosaveMark.ts).
- **Read from the engine itself** (`oplog_edit_revision()`), not from its
  React mirror, which can be a frame behind.
- **Never a false "saved".** A false "edited" costs a needless Ctrl+S; a
  false "saved" lets someone close the tab on work that isn't in the file.
  So a photo stays edited until a save, even when Undo comes back to the
  saved state. A save (or an open) takes its baseline before the project is
  built (just after it is restored), and every look at the photo while it
  runs is kept with it: an edit made meanwhile reads edited when it lands.
  A result that replaces the photo's pixels (an AI result) reads edited at
  once, since its new load would otherwise look like the photo coming back.
  A file stored before Night 6, whose state is not known, reads edited. If
  writing "edited" to the stored row fails, the app tries to remove the row
  instead (in its own transaction), so that after a reload the photo has no
  file rather than one that reads saved. If that fails too, it is only
  logged, and the row can still read saved after a reload.
- **One load at a time.** The engine's revision is only comparable within
  one load of one engine. A photo that comes back from a switch or a reload
  starts a new baseline and keeps its state from before. Nothing is compared
  while a switch is in flight (`activePhotoId !== documentPhotoId`), except
  one last look at the photo being left, after the switch has committed what
  was still open on it (an unapplied adjustment, a text being typed) and
  while the engine still holds it.
- **Kept across a reload** on the photo's row in `image-horse-project-files`
  (an `edited` field beside the handle, written in turn with the photo's
  other writes). A download is noted in memory only: there is no file to
  come back to.
- **The shortcut as this computer writes it** in the tooltips (⌘S on a Mac),
  passed in as `{key}` rather than written into the strings.
- **Not built:** a warning when closing the tab with unsaved changes. The
  autosave keeps the work in the browser either way, so the warning would be
  about the file, not the work; ask before adding a prompt to every close.

### 8. A save asks before it writes over a file that changed elsewhere (01-01-2027, Night 7)

Ctrl+S writes into the same file every time (§6). If anything else wrote to
that file since (this project open in another tab, a sync service such as
Dropbox bringing in another device's copy, another app), the write would
replace that work without a word. So a save checks first, and asks.

- **What it compares.** The file's date (`lastModified`) and size as this app
  last wrote or opened it, against the file as it is now. A write that left
  both exactly as they were is not caught; anything real changes the date.
  The bytes are not hashed: reading a large project back on every Ctrl+S
  costs more than a date and a size tell apart.
- **When it is taken.** Read back right after every write, and from the
  `File` an open read (the open picker, a drop, the desktop), so an open
  whose file changes before its first save asks too.
- **The question.** "This file has changed: {name} has changed since Image
  Horse last saved or opened it." **Replace it** writes, **Save As…** asks
  where (its click is the gesture the picker needs), and **Cancel**, Escape
  or closing the dialog writes nothing. Nothing is built before the answer.
  If the engine holds another photo by the time it is answered, nothing is
  saved. One `ConfirmDialog` with a third, plain button
  (`components/ProjectFileChangedDialog.tsx`, asked through
  `lib/ihorse/fileChanged.ts`).
- **Kept across a reload** on the photo's row in `image-horse-project-files`
  (a `stamp` field beside the handle), so the first Ctrl+S after a reload
  still knows.
- **Not known: write, as before.** A pair stored before Night 7 has no stamp,
  nor does a file that could not be read back after a write. That save writes
  without asking and records one; every later save checks.
- **A file that has gone** when it is checked (moved, renamed or deleted) is
  the existing path: the photo forgets it, and the toast offers Save As.
- **Not built:** merging the two versions, or showing what changed; a check
  between the question and the write (the window is the build's few seconds);
  a check on downloads, which never write over anything.

### 9. Recent projects: the files outlive their photos (01-01-2027, Night 8)

A photo's file is forgotten with the photo (§6), so once a photo is deleted,
or a session starts fresh, getting back to its `.ihorse` meant finding it in
the open picker again. The app already held every file's handle; now it keeps
a list of them.

- **What goes on it:** every file a save wrote into, and every file opened
  with its handle (Ctrl+O, a drop, the desktop, the list itself). Newest
  first, at most 10. The same file (`isSameEntry`) keeps one entry and its
  id, and moves up. Two files with one name are two entries: a handle has no
  folder to show, so each row shows when it was last saved or opened.
- **Where it shows:** the start screen and the New dialog (the first 3),
  Settings → Import / Export under Save / Open project (all of them, with
  **Clear list**), and **Open Recent: {name}** in the command palette, one
  command per file, whose id is the entry's so Most used can count it. An X
  takes one entry off. Nothing shows while the list is empty, so browsers
  that download their saves never see it.
- **Opening one** is a click, which is the gesture the browser's prompt
  needs: it asks once for read-and-write, so the photo it becomes saves back
  into the file with no second prompt. Refused: nothing opens, and a toast
  says so. Allowed: the file goes through the add funnel with its handle,
  as Ctrl+O's does.
- **A file one of the photos already saves to** shows that photo ("…is
  already open. Here it is.") instead of opening a second copy, which would
  take the file off the first photo (§6), edits and all.
- **A file that has gone** (moved, renamed or deleted) leaves the list when
  it is clicked, with a toast.
- **Kept** in its own IndexedDB database, `image-horse-recent-projects`
  (handles only, no file bytes), apart from the photo → file pairs: those are
  forgotten with their photo, and this list is what outlives it. A new
  database rather than a second store in `image-horse-project-files`: a
  version bump there would wait on any tab still open on the old version,
  and every save waits on that database. Losing it only loses the list.
- **Not built:** pinning, folders, thumbnails (reading every file to draw
  one costs a prompt each after a reload), and a list across devices.

## Consequences

- `.ihorse` keeps what `.ora` loses, and `.ora` stays for other editors.
- Masks and overlays now survive in a file but still not in the autosave
  (ADR-041's parked Dexie migration). A project file is, for now, the only way
  to keep them across a reload. That asymmetry should close from the archive
  side, not by growing this format. **Closed from the archive side
  12-16-2026** (ADR-041's amendment): the autosave keeps them too.
- Every way a project comes in (Settings, a drop, Browse Files, the New
  dialog, the palette) goes through the gallery's one add funnel. Open adds
  the merged image first and restores only if that add says "added", so a full
  gallery refuses the project instead of overwriting the photo on screen.
  (`importOraAsNewPhoto` still has the older shape and the same latent risk.)
- `stamp_tool` grows two exports. The wasm size moves by their bytes.
- Not in v1: undo history, layer groups (the engine has none), per-layer
  offsets (layers are canvas-sized, as in the archive), an opt-out of the
  merged image.

## Rejected

- **Wrap the session archive (`IHST`) in the ZIP.** One writer, but a binary
  format a viewer must reimplement, history included by construction, and no
  masks.
- **Extend .ora with an `imagehorse:` namespace.** Other editors would open the
  pixels and silently drop the objects, then write the file back without them.
  A file that claims to be .ora should behave like one.

## Pre-mortem

Warning sign: a field visible in `get_text_annotations()` that does not come
back after Save project then Open project. `e2e/ihorse-roundtrip.spec.ts`
compares the engine's JSON before and after, minus ids and rendered tiles, so
that row goes red first.
