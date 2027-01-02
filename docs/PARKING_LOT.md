# Parking Lot

Adjacent problems noticed mid-session that stay OUT of that session's
diff (global CLAUDE.md hard rule 4). One session = one target; these
wait their turn.

## OPEN — an opened .ora or .psd still loses its clear margins (filed 01-01-2027, from #817)

A picture file keeps its own size since ADR-127. A layered file (`.ora`, `.psd`, a plugin's format) does not: it exports
trimmed, as it always has. Chris, 01-01-2027: keep trimming for now.

Calling the whole document the file's size is not the fix. Image Horse writes its own border into these files, so an
800×600 photo is saved as 820×620 and would then export at 820×620, where today it is trimmed back to 800×600. A fix has
to tell our border from the file's own margin: write the file without the border, or say in the file where the picture
sits. Files already saved have neither. Found by CodeRabbit (`restoreLayeredDocument`, `app/src/lib/layered/bridge.ts`).

## OPEN — with several layers, an edit made just before a reload can still be lost (filed 01-01-2027)

A photo with more than one content layer has no edit log. Its only copy is the archive, saved 2.5 s after the last edit
and again, best effort, as the page closes. Read from the code, not measured. The archive holds a PNG of every layer,
so it can't simply be written sooner.

## FIXED 01-01-2027 (`fix/reload-keeps-last-edit`) — an edit made just before a reload could be lost (filed 12-31-2026, from #806)

Wider than first filed: any edit in the 2 s or so before a reload, on any photo, since the log waited for a pause before
its save. New edits now go to disk at once: the ops, and for a log not on disk yet its base as raw pixels. The PNG
follows after the pause, as before. Saved in about 0.1 s at 2068×1556, where the PNG alone holds the engine 1.5 s. A
reload at the very instant of an edit can still lose it.

## FIXED 12-31-2026 (`fix/qc-1231` in Spanish and French, #802 in English) — the Perspective panel's status line was cut off (filed 12-31-2026)

`tools.perspective.status.layer` ("Warping layer **Photo** — text & shapes stay editable") ended in an
ellipsis in Edit › Perspective, Distort and Skew, at 1024 and 1440 px. In Spanish and French the row now
wraps (`PerspectiveSettings.tsx`, `STATUS_TEXT`), no word changed, and `e2e/i18n-fit.spec.ts` passes over
nothing.

**English is cut too**, which the first note missed because the sweep reads only Spanish and French: the
sentence is 282 px in a 202 to 212 px row, so "stays editable" can't be read there either. It was left alone
that night, whose rule was that English doesn't change. The way out: drop the `:lang(en)` part of
`STATUS_TEXT`, so it wraps in every language.

## OPEN — the live editor's Convex deployment is not the one CI deploys to (filed 12-30-2026)

The live editor uses `brave-ant-608` (4 users, 34 edits, 5 shares on 12-30-2026). CI deploys every merge
to `pastel-alligator-180`, which has no users. So #776 and #782 passed every check and reached nobody, and
the 207 backfill cannot have run on the real accounts: `storageUsage` was not on `brave-ant-608`. Nor were
`transfers`, `trash`, `mcp`, `pairSessions` and `aiJobFiles`.

**Caught up 12-30-2026, 11:27 pm ET:** `brave-ant-608` was backed up, then deployed by hand from `f8386c67`
(all 21 modules, no schema errors), and the backfill wrote 4 counters (602,392,576 bytes). The dry run after
it found 0 mismatches. **Tried signed in by Chris on 12-31-2026**, on the live editor with v10.16: a cloud save,
a share link and Send to phone all work.

| In order (Chris) | |
| --- | --- |
| ~~1. Bring `brave-ant-608` up to `master`~~ | **Done 12-30-2026.** By hand: docs/12-Deploying.md, "The Convex deployment" |
| ~~2. Run the backfill there~~ | **Done 12-30-2026.** 0 mismatches |
| 3. Move the site to `pastel-alligator-180` | Data, file storage, server variables, then Vercel's `VITE_CONVEX_URL`. Its own project: [runbook](runbooks/backend-cutover.md) |
| 4. Drop `--warn` from `live-backend-check` in `ci.yml` | A mismatch then fails the job |

Until 3, CI warns on every run (`scripts/live-backend-check.mjs`), and every backend change needs step 1 again.

## FIXED 12-31-2026 (`fix/paste-zoom-wait`) — a paste test measured the canvas before the photo was on it (filed 12-31-2026)

`e2e/paste-new-layer.spec.ts`, "a paste with no room for its bar opens Layers", failed once in #794's gate and 1 of 4
alone on master `d4a4e6fc`. This entry first blamed the zoom, wrongly: passing runs are at 133% too. An empty canvas is
300 × 150, so the test's "wider than 0" was true before the photo was drawn, and it pasted 600 × 300, a box with room
under it. With the engine's download held back 4 s it failed 3 of 3. It now waits for the photo's canvas, 276 px.

**OPEN:** other specs wait the same way ("`main-canvas` wider than 0"). They are safe only where a later step waits for
the photo. Search `e2e/` for `width ?? 0`; #598 is one such fix, not merged.

## OPEN — Spanish and French: what the languages week left (filed 12-31-2026)

| Open | |
| --- | --- |
| **No native speaker has read them** | Editor, site, blog and voice. Send `docs/i18n/review-es.md` and `review-fr.md`. Both stay Beta until then |
| 132 lines say a glossary word another way | The same reader settles them: `node scripts/i18n/glossary.mjs --list` |
| No real recognizer has heard a Spanish or French command | Every test uses a stand-in. Try the help sheet's phrases with a microphone |
| A new stamp says "APPROVED" | It needs a word in each language, and it is what gets stamped |
| Settings › Feature Flags is English | The flags' names and descriptions (`featureFlags`) |
| "¿Borra todo?", "Supprime tout ?" | Voice asks before a delete by putting a question mark on the order. For the reader |
| The editor's report-only security policy doesn't list `clerk.imagehorse.app` | It blocks nothing now. It would block sign-in once enforced (ADR-122): `script-src`, `connect-src` and `frame-src` in the root `vercel.json`. The website has its own policy and no sign-in |

## FIXED 12-30-2026 (`fix/quota-reads-counter-again`) — #729, the storage quota that reads the byte counter, waited for the 207 backfill (filed 12-27-2026)

Taken out of the v10.13 train until the backfill had run. Chris reported it done on 12-30-2026, and the
code went back in as it was tested for #729. **Corrected the same night:** the backfill had not reached the
real accounts, and neither had this fix. Both reached them at 11:27 pm ET
("the live editor's Convex deployment", above).
The review also found that removing or replacing an edit deleted a file another row still used; both now check first.

## FIXED 12-24-2026 (#732, v10.12) — P0: an import before start-up has read the saved gallery replaces it (filed 12-23-2026)

Every import saved its own list over the saved gallery. One saved before start-up had read that list
lost an earlier session's photos. A save now keeps them until the gallery is reopened or let go.
Guarded by `e2e/gallery-startup-import.spec.ts`; found by `docs/qc/qc-1223.md` (G3). Untested signed
in, and with a photo arriving from a paired device during start-up.

## FIXED 12-24-2026 (`fix/shape-on-photo-switch`) — a half-drawn shape stays on screen when the photo changes (filed 12-24-2026)

Every way to change photo now commits an open shape or text box to its own photo first, as a tool
switch does. Enter on Previous / Next no longer refuses for those two; it still does for a pasted
picture, a pen path and a Smart Callout, which have no commit of their own. Page Down and Space on
a thumbnail with one of those three open are not covered by this fix and were not tested.

## FIXED 12-23-2026 (`chore/samples-nativity`) — the site's copy of the landscape sample is no longer shown (filed 12-21-2026)

The site's copy is gone (`marketing/public/samples/sample-project.ihorse`,
129 KB), with the test that kept it the same as the editor's. No page opened it.
The editor opens Gifts at the Manger now too. The landscape stays as the small
project the end-to-end tests drop (`e2e/fixtures/`).

## OPEN — Time Machine: taking a branch with the undo budget full loses the oldest undo steps (filed 12-27-2026)

Beta "history forks", on a photo reopened from its log. This entry used to say a
live session does the same. Measured, it does not:

| Twelve steps, room for six | Before | After |
| --- | --- | --- |
| Live: undo 1, 3 or 5, then edit | 12 undo steps | The left timeline is not kept as a branch; no undo step is lost |
| Reopened: take the saved branch | 12 undo steps (5 snapshots, 7 from the log), 1 branch | 5 undo steps; going back does not bring the 7 back |

Why: a jump between timelines marks the log stale, so states only the log holds
must become snapshots first (`hold_log_only_states`), and there is no room. It
does not fit `src/log_history.rs`. The ways out, for Chris:

- **Say so before the jump** (recommended): "This drops your 7 oldest undo
  steps." Nothing in the engine changes but a count to ask for.
  **Built 12-28-2026** (`fix/tm-budget-warn`, card `d28-tmbudget`, not saved yet):
  `history_branch_drops`, and Take it / Cancel before the jump. The steps are still
  dropped, so this entry stays open and the red test stays ignored.
- Refuse the jump while the budget is full. That is the live session's rule
  (steps before branches), but the branch is on screen and would not open.
- Keep the log's part before the fork alive through a jump. The real fix; it
  changes what the log means after a jump, so an ADR comes first.

Red test, ignored until then: `taking_a_branch_at_a_full_budget_keeps_the_logs_older_states`
(`src/capture/branch_tests.rs`). The live rule is a normal test beside it.

## FIXED 12-23-2026 (`fix/tm-restore-review`) — Time Machine restore: CodeRabbit's findings on #670 (filed 12-21-2026)

All seven, red tests first. The first four had one cause: the saved steps did
not know which of the log's gestures they were. The engine now finds that out
when it opens the photo, by comparing each step with the log's own replay
(`src/log_history.rs`), so the record carries nothing new. Steps that are not
the log's states give no branches, and the photo opens on the log alone.

Left as it is: when the undo budget itself is full, the log's older states are
not held as a branch is taken. Holding them would push out a branch or a step
the user can see. See the OPEN entry on it, filed 12-27-2026.

Seen on the way and NOT changed, because with the Beta off everything stays
byte for byte master's. Read in the code, not reproduced:

- With history forks off, after an op-log resume and one new edit, the History
  list shows only the new row while Undo still counts the older steps, and a
  click on a row counts from the wrong end (`history_labels`, `jump_to_history`).
- With forks off and more gestures than snapshots, undo past the oldest
  snapshot and then redo can skip states (`try_oplog_redo`).
- With forks on, an edit made while undone past the oldest snapshot can hang
  the abandoned steps on the wrong state.
- `loadFromSaved` names the document's owner only at its end, the same kind of
  window finding five closed for the op-log road.

What follows is the report as filed.

CodeRabbit's first full review of #670 (TM 3/3, head `e743e275`). Its three
major findings were fixed in #670 before the merge: the op log no longer
records while the record's steps are rebuilt (it cut the redo tail), a
branch that won't build opens the photo on the log alone, and with the
Beta off no branch is decoded. Its re-review (head `b6f7ca77`) found the
same failure on the saved-edit road, fixed in #670 too: a branch that won't
build drops the branches and the photo opens without them. Parked 12-21-2026
when Chris chose to fix those first. All but the benchmark row are Beta-only
(History forks on); the re-review rates the two design rows marked major:

| Finding | Where | Needs |
| --- | --- | --- |
| A record capped shorter than the log hides the older log steps' labels in History after the branches come in: `history_labels()` stops synthesizing the log timeline once a snapshot stack is non-empty, while `undo_count()` still counts them. Undo still reaches them | `restoreLayerStack.ts` `restoreSavedSteps` over the log; `src/lib.rs` `history_labels` | Merge the log-only labels around the imported suffix |
| **Major.** A record saved just before a pixel-neutral stroke (same color inside an opaque area) passes `begin_log_history_restore`: counts fit and the canvas matches, but its steps are one gesture behind the log, so undo can land on the wrong state | `src/history.rs` `begin_log_history_restore` | Check the record's log position (cursor or op count), not only counts and pixels; the record would have to carry it |
| **Major.** With a record capped shorter than the log, taking a restored branch archives only the snapshot stack's states: the log-only states older than it are lost to that timeline, and the log no longer matches the snapshots afterwards | `src/history.rs` `take_branch` over a log resume | Branch travel that carries the log-only states, or refuse a record shorter than the log when it has branches |
| A snapshot stack shorter than the log can leave the working-copy archive without the older steps it would write | the working-copy save after a log resume with branches | Follows from the row above; fix together |
| A failed gallery switch can leave the incoming log's document in the engine under the outgoing photo's save marker | `useEngineCore.ts` op-log resume | Narrowed by the fix above (an optional branch can no longer fail the load); a load that fails after `restoreOplog` still needs the marker and the document kept together |
| `editArchive.budget.test.ts` reuses one wasm instance across cases (`initSync` returns the first), so later cases' memory is cumulative | the opt-in 24 MP benchmark | A distinct module tag per case, or one process per case |
| `time-machine-rollback.spec.ts` step 4 can reopen the injected archive instead of a record v10.3 wrote | `e2e/archive/time-machine-rollback.spec.ts:299` | A distinguishing edit in v10.3, then wait for it in IndexedDB |

## FIXED 12-23-2026 (`test/drop-specs-wait`) — four specs drop a file without checking anyone is listening (filed 12-21-2026)

All five drop specs now drop through one helper, `e2e/fileDrops.ts`
`dropFilesOnWindow`, which waits until the window takes a drag. Red first,
with the editor's drop listeners attached late and the wait taken out:
`heic-import`, `layered-open-switch`, `ora-layers` and `psd` fail at 500 ms.
`ihorse-night2` drops later than that and fails at 3 s. With the wait, 60 of 60
at 500 ms (six drop tests, 10 each, 3 workers). `e2e/file-drops.spec.ts` keeps
it pinned with `holdDropListeners`.

## FIXED 12-21-2026 (`claude/trusting-brahmagupta-e8nhhf`) — Export does not hold on to the photo it was handed (filed 12-21-2026)

Fixed, red tests first (`useExportActions.test.tsx`, 4 fail on the old code):
a single-image Export now opens only when the gallery AND the engine hold its
photo. If they differ (a failed or unfinished load), Export opens that photo
first, which retries a failed load, and stays shut if it fails again. While a
single-image Export is open, a change of either one closes it with "The open
photo changed, so Export closed. Choose Export again to export it." A ZIP of
ticked photos reads each photo itself and stays open. Verified in unit tests
only: no E2E harness can fail a photo load or land an import under an open
dialog on cue. What follows is the report as filed.


CodeRabbit on #694 (the full-screen Gallery), a Minor architecture finding,
left for later by Chris 12-21-2026. Not reproduced in the app yet; traced in
the code. Nothing leaves the browser without a second click (Download,
Clipboard, Share), but the dialog can name one photo while acting on another.

Export takes no photo IDs: `openExport` (`app/session/useExportActions.ts`)
reads the ticks and the gallery's active photo when it runs, and the dialog's
single-image actions (File Name, Clipboard, Share link, the layered formats)
read the open document.

| Case | What happens | Why |
| --- | --- | --- |
| One photo B ticked, A on the canvas, B fails to load | The first Export opens nothing (right). Export again opens the dialog named B; Clipboard copies A | The second time `only.id === activePhotoId`, so the `documentPhotoId` check is skipped: the gallery says B, the engine still holds A |
| An import that was already pending finishes after Export opened | The one-tick layout's actions follow the new canvas, not the pick | The dialog reads the document live; Share waits for the switch, then uses whatever arrived |

Applies to every way into Export (top bar, Alt+E, the dock, the full-screen
viewer's Export (N)); the viewer made it visible because it promises
"exactly the photos you picked".

Needs: `openExport` checks `documentPhotoId === only.id` whatever the
active ID says (the first case alone is about one line), and the dialog
carries the accepted IDs and checks the document before each single-image
action, or closes when the document changes under it. Red test first: a
one-tick Export after a failed load, and an import landing while the dialog
is open.

## FIXED 12-27-2026 (`fix/tool-page-shots`) — "FINE PRINT" is cut off on the English sitemap at 360 px (filed 12-24-2026)

The tab was 1 px short. The `max-width` that only Spanish had is now every
language's. Guard: `marketing/e2e/languages.spec.ts`.

## BUILT 12-30-2026 (#759, v10.14), native read still OPEN — #249: voice in Spanish and French (filed 12-24-2026)

Voice understands Spanish and French beside English (ADR-126), marked Beta. It shipped before a native read of the
command words, and no real recognizer has heard them. Both are still to do.

## FIXED 12-24-2026 (`fix/qc-1224-faults`, #740) — three places where Spanish or French is wrong or cut off (filed 12-24-2026)

Each has a red-first test in the suite. The canvas menu was cut in French on more tools than listed
here (Compress, Levels, Crop, Pins, Distort, Perspective, Skew); the one fix covers them.

From QC 12-24 ([report](qc/qc-1224.md)). No text was changed.

- `GalleryCount.tsx:143` has its label, "Photo navigation", typed in, so a screen reader hears English
  in every language when the photo arrows sit in the Gallery bar. `gallery.nav.group` is already
  translated and used by `PhotoNav.tsx`. Red pins: L3a in `e2e/archive/qc-1224.spec.ts`.
- French canvas menu with nothing selected, 1024 and 1440 px: "Copier vers un nouveau calque", "Couper
  vers un nouveau calque" and the "Rien de sélectionné" beside them are cut off. Red pin: L3b.
- `/es/sitemap`: the tab "HERRAMIENTAS" is cut to "HERRAMIENT…" at 360 and 1024 px.

## FIXED 12-24-2026 (`fix/voice-esc-keeps-shape`, #742) — Esc on the voice bubble also throws away a shape being drawn (filed 12-24-2026)

The voice tool binds its Esc once, at mount, ahead of the shape's own, and stops the key there.

On master, before the voice branch. Draw a shape, leave it open, press Alt+M, then Esc: the bubble
closes and the shape is gone. Both listeners are on the window's capture phase (`VoiceHost`,
`useDrawingTools`), where `stopPropagation` does not stop the other one. The voice branch fixes the
same thing for picked shapes (`useAnnotationSelection` asks whether a bubble is open) but not for this.
Red pin: V6 in `e2e/archive/qc-1224-voice.spec.ts`.

## FIXED 12-31-2026 (`feat/keep-file-frame`, ADR-127) — a PNG with clear margins loses them (filed 12-18-2026)

An 800×600 PNG with a 240×360 picture in it exports 240×360, and a photo
flattened onto a clear canvas (820×620 document, 800×600 file) reads its trimmed
size. The recommended pick (card d27-margin) is to keep the file's full size.
It needed a saved field, so an ADR came first: [ADR-127](adr/127-an-opened-file-keeps-its-own-size-a-pasted-picture-is-still-trimmed.md) (accepted and built 12-31-2026).

- The margin goes at IMPORT, not at export. `set_artboard_border` rebuilds the
  document around the drawn pixels: measured, the 800×600 file opens as a
  260×380 canvas (240×360 plus the 10 px border). Export then has nothing to
  put back.
- Keeping it means the document remembers where the file sat. Nothing saved
  holds that today: not the edit record, not the op log. Kept in memory only,
  the same photo would export 800×600 before a reload and 240×360 after it.
- A rule of "the file's size always wins" breaks a decision from 12-18: a
  311×452 picture pasted on a clear 500×500 canvas exports 311×452
  (`pasted-picture-size.spec.ts`). The ADR has to say what tells the two apart.

The other three rows of this list were fixed 12-27-2026
(`fix/resize-compress-leftovers`): Compress on an edited photo, the panel
weighing the lit format, and the empty clear canvas. The last had
one edge left, fixed with ADR-127: a canvas drawn on, emptied, saved and
REOPENED exported with its border, because the page's place was only remembered
while the photo was open.

## OPEN — HEIC import Beta (ADR-087): what the first pass left out (10-06-2026, carried over 12-17-2026)

Found while porting #130 onto master (`feat/beta-heic-import`, #316), and
still true after the rebase onto master (`claude/heic-beta-rebased`). None is
a regression; each is HEIC-with-the-Beta-on only.

| What | Where | Notes |
| --- | --- | --- |
| The Batch watermark LOGO picker does not take a HEIC | `features/tools/settings/BatchSettings.tsx` `handleFile` / `decodeImageFile` | The 09-11 branch converted there too. Left out to keep this PR to photo import; a logo is rarely an iPhone photo. Needs the converted file for both the bitmap and the `<img>` preview. |
| Never run against a real iPhone file | e2e fixture is ImageMagick + libheif's own writer | Live Photos, 48 MP grid-tiled shots and HDR gain maps untested. One pass with a real phone photo (measured, not viewed) before the Beta graduates. |
| Paste (Ctrl+V) of a HEIC with NO mime is dropped | `handlePasteFromClipboard` filters on `type.startsWith("image/")` | Same as master. A pasted `image/heic` does reach `openImportDialog` and is converted; only a typeless one is lost. |

Fixed on this branch 12-19-2026, red test first: a HEIC dropped on an open
photo and sent to "Add Image to Gallery" was decoded twice (the dialog's
preview, then `handleAddPhotos` on the original); the gallery now takes the
converted WebP (`heic-import.spec.ts`, 2 decodes → 1). And every decode kept
its libheif context, a copy of the whole file, on the worker's heap for the
rest of the session; it is freed now (`heicCodec.test.ts`, 517,248 B kept
after 20 decodes → 0).

## FIXED 12-22-2026 (#713) — `heic-import.spec.ts` "decoded once" can drop its drop under full-suite load (filed 12-20-2026)

Seen once, in the L3 gate on `feat/time-machine` (#698): 549 of 550 passed, and
`heic-import.spec.ts:128` timed out after 60 s waiting for "Add Image to Gallery"
after its synthetic drop. The dialog never opened. The same spec passed 3 of 3 on
its own on that branch, and once in the v10.6 QC (`qc/1220`). Nothing in #698
touches import or drop.

The likely cause is the test, not the app. It dispatches `dragenter`/`dragover`/`drop`
on `window` as soon as the first photo is stored, with no wait on anything that
shows the drop listener is ready. Under load the drop can land before it is.
Needs: a wait on state that says the listener is ready, then a red-first
reproduction under CPU load (ADR-121). No retries, no longer timeout.

## FIXED 12-16-2026 (`claude/layered-open-switch-17974447186274`) — a layered open can lose its layers if another photo is picked mid-open (filed 12-16-2026)

CodeRabbit on #648, a major finding, in the shared funnel
`lib/layered/importAsNewPhoto.ts` (PSD, `.ora`, plugin formats) and the same
shape in `ihorse/open.ts`.

Reproduced by `e2e/layered-open-switch.spec.ts`: a three-layer `.ora` is
dropped, and another photo is picked the moment the file's photo shows in the
gallery. On master the file's photo came back flat (its "Canvas" and "Photo"
layers, not the file's three) in every run.

The fix is the first of CodeRabbit's two ways: A's restored stack is saved
before B can take the engine. `restoreOpenedPhoto` runs the restore and a
direct save of A as ONE turn of the document queue. It is queued with nothing
awaited after the add, which queued A's load synchronously, so the turn runs
right behind A's load and before any load a click asks for. If the engine does
not hold A when the turn runs, the open says so instead of reporting layers.
The modified flag is now set only while A is still the photo on screen; after a
switch it used to mark B.
`.ihorse` open now restores again on a new engine instance only under the
same "still this photo" guard as the layered funnel (`stillOnOpenedPhoto`);
before, it had none.

The same e2e found a second fault in 3 runs of 8 on master: the picked photo
showed "Loading" for good. The open's load replaced the engine's document
under the switch's read of the outgoing photo, and the switch dropped that
superseded error as if a newer switch had won. It now goes on to load the
pick (`useImageSession`, "OUTGOING GONE").

## FIXED 12-22-2026 (`fix/settings-lists-a11y`) — the layer rename box runs under the row's buttons (filed 12-22-2026)

Seen in the screenshots for the Layers list fix below, and the same before
it. Double-click or F2 on a layer name, and the rename box's outline reached
past the name and under the eye, arrows and merge buttons, which sat on top
of it: its right edge was 81 px past the first button's left at 1440 × 900.
`.layer-rename-input` had `flex: 1`, but its parent `.history-index` isn't a
flex container, so the input kept its default width. It is now
`width: 100%` with `box-sizing: border-box`: it fills the name's space and
stops there (`docs/day-logs/2026-12-22/layers-list-a11y-renaming.png`).
Guarded in `e2e/layers-list-a11y.spec.ts`: the box's right edge is at or
before the first button's left, and the box is wider than 60 px. Red before
the fix.

## FIXED 12-22-2026 (`fix/settings-lists-a11y`) — the Layers list fails axe (filed 12-22-2026)

axe 4.14.1 on the Review panel's Layers list, three layers, light and dark
(`e2e/archive/layers-list-a11y.spec.ts`):

| Rule | Where | Fix |
| --- | --- | --- |
| `nested-interactive` | every row: eye, up, down, merge down, duplicate, delete, and the active row's opacity slider, all inside the row's button | `ReselectBar` `split`: they sit beside the row's button |
| `color-contrast` | every inactive layer's name: 2.07:1 light, 2.73:1 dark | Inactive layers were typed `"redo"`, a deliberate dim. They are now `"undo"`, full strength. The active layer keeps its accent outline and its slider |
| (rename) | the rename box sat inside the row's button | New `ReselectBar` `editing`: while a row is renamed, its inner part is not a button (no role, tab stop or keys). Focus returns to it on Enter or Escape as before |

Guarded by `e2e/layers-list-a11y.spec.ts` (no control inside a row's button;
the faintest layer name ≥ 4.5:1 in both themes; the rename box in no button,
and focus back on the renamed row's button after Enter) and
`reselect-bar.split.test.tsx`. All red before the fix except the focus
check, which guards behavior that already worked. The archive spec expects
zero on the list and the section, in both themes and mid-rename.

## FIXED 12-22-2026 (`fix/settings-lists-a11y`) — Corner Radius: once a corner is picked, its button's name doesn't say which (filed 12-21-2026)

Found fixing the swatch-row buttons below (same `RowModeButton`). Once a
corner was picked, the small print under the Corner Radius track read "Top
Right · Alt", but its name stayed "Corner Radius: one corner at a time. …",
so the visible words weren't in it (axe `label-content-name-mismatch`,
confirmed in the browser on the picked state only). The name is now
"Corner Radius: Top Right, one corner at a time. …" once a corner is picked,
and unchanged before. Every spec that finds the button before a pick still
does. Guarded by a unit test (the name holds the words, before and after a
pick; red before the fix) and the hand-run
`e2e/archive/settings-lists-a11y.spec.ts`: zero on the button, both states,
light and dark, and nothing on the Shapes panel either.

## FIXED 12-21-2026 (`fix/settings-lists-a11y`) — the Guides and Recent Colors lists fail axe (filed 12-21-2026)

axe 4.14.1 (`e2e/archive/settings-lists-a11y.spec.ts`), two rows in each, light
and dark. Both lists failed the same two rules as the History list did:

| Rule | Where | Fix |
| --- | --- | --- |
| `nested-interactive` | every row: the ✕ ("Delete guide", "Forget this color") inside the row's button | `ReselectBar` `split`, as History and the Time Machine |
| `color-contrast` | every unselected row: 2.07:1 light, 2.73:1 dark | Neither list set `type`, so every row got the "redo" default and its 0.45 fade. Both now pass `type="undo"`: full strength. The selected row still has its accent ring and raised fill |
| `label-content-name-mismatch` | the Guides panel's "Opacity 100% · Alt" and "Tints & Shades · Ctrl" (every swatch row's, `ColorSwatchGrid`) | axe counts the `aria-hidden` key hint as visible words. `RowModeButton` now draws the key from `data-key` in CSS, and Tints & Shades is named "<row> Tints & Shades" (it was "tints and shades") |

Guarded by `e2e/settings-lists-a11y.spec.ts` (no nested button; the faintest
row label ≥ 4.5:1 in both themes, read as painted with the row's opacity) and
the unit tests for the swatch rows and Corner Radius. The archive spec now
expects zero on both lists and both panels. Screenshots:
`docs/day-logs/2026-12-21/settings-lists-a11y-*.png`.

## FIXED 12-21-2026 (`feat/tm-list-a11y`) — the linear History list fails two axe rules (filed 12-20-2026)

Found running axe (4.14.1) on the History section for the Time Machine list.
The Time Machine list was clean; master's linear list above it was not:

| Rule | Where | Fix |
| --- | --- | --- |
| `nested-interactive` | every undo row: a `role="button"` with its ✕ ("Delete entry") inside | The History rows use `ReselectBar`'s `split`, as the Time Machine does: the ✕ sits beside the row's button. No spec found rows by the old combined name |
| `color-contrast` | the "Current State" label: `--accent` as text, 2.8:1 on the light row (`#c98f3f` on `#ffffff`) | `--primary-strong` (`#7d5927`, 6.3:1; dark unchanged, `#fcdfc2`, 11.1:1) |

The odd dark reading (1.27:1 once, nothing the next run) was the check, not
the app: rows fade their colors (`transition: all 0.12s`), and axe ran mid-fade
right after the theme switch. Both checks now wait until the section has no
running animation. Guarded by `e2e/history-list-a11y.spec.ts` (no nested
button; ≥ 4.5:1 in both themes), and the hand-run
`e2e/archive/tm-list-a11y.spec.ts` now expects zero on the whole section.

Left as they were: `TransformCropSettings` and `LayerSettings` reuse the
`history-list` class with their own rows; axe was not run on them.

## FIXED 12-27-2026 (`fix/tool-page-shots`) — the old tool screenshots are still on the tool pages and the timeline (filed 12-16-2026)

The eight tool pages now show the home tour's set with its words, in all four
languages, and the old files are deleted. The timeline's last frame had already
moved to `tour-batch`. `/pixelate-image` shows the Magic Wand, as it did before:
the tour has no Redact picture. Guard: `marketing/scripts/tour-shots.test.mjs`.

## FIXED 12-19-2026 (`fix/autosave-edit-revision`, 507312af) — the autosave can miss the last edit when the undo count comes back to a saved one (filed 12-18-2026)

> **Fixed on `fix/autosave-edit-revision` (507312af):** "unsaved" is decided
> by the engine's edit revision (`edit_revision()`, on every
> `capture_ui_state`), which only ever increases, compared with the revision
> the landed write captured, within one load of one engine
> (`app/session/autosaveMark.ts`). The flush decides dirty at call time, not
> from the last render, and a write that lands after the document moved
> re-arms the debounce. Red first: the hook test (4 of 8 on master) and
> `e2e/autosave-fast-edits.spec.ts` (forks off, forks on, switch: red on
> master; 80 of 80 with the fix). Forks off reproduced on master.


Found writing `history-forks.spec.ts`'s reload tests (Time Machine part 3).
Vivid, Noir, Undo, Undo, Warm, clicked as fast as the app answers: in 4 of 9
runs the saved record stayed at "undo 2, no branch" for 30 s while the engine
was at undo 1 with a branch. The tests now wait for each step's save, as a
user who pauses would.

The cause, read from `useImageSession.ts`: `isDirty` compares the undo count
with the last saved one. Vivid is saved at 1; the save of Noir (2) is still in
flight when Undo, Undo, Warm bring the count back to 1. That render reads
clean (1 = 1), so the debounce effect bails and clears its timer; when the
save of 2 lands, nothing re-runs the effect. The page's teardown save uses the
same check. So a reload, or a switch, can come back without the last edit.
By the same reading (not run), forks off too: a save at 1, then a step, two
undos and an edit before that step's save lands, ends back on 1. Not fixed
today (persistence code, L3, its own PR): one way is to mark dirty on the
engine's edit revision, not the undo count.

## FIXED 12-18-2026 (`fix/1218-small`) — Batch › Resize & Compress cuts a four-digit Size (filed 12-16-2026)

In a 1600 × 873 viewport on the live v10.2 the Size box reads "160 px" when the
value is 1600; the button below says "Resize All Images to 1600". The reset
arrow takes the room. Three digits fit.

12-18-2026: the inline value box is 48 px (`size-slider.tsx`), sized for "-100",
"100%" and "5.00". `KeepOrWidthSlider` (Resize's Size, Crop's Output width) now
asks for a 64 px box (`wideValue`): four or five digits beside "px". Both rows
are alone in their cluster, so no other track moves. Pinned by
`e2e/batch-resize-size-fits.spec.ts`: 4096 typed, the input does not scroll and
the unit stays in the box, at 1600, 1280, 1100, 1024 and 900 px windows.

## FIXED 12-12-2026 (`fix/scale-escape-both-sides`, not merged) — Escape in a Scale box restores one side, not both (filed 12-11-2026)

> **Fixed on `fix/scale-escape-both-sides`:** the Scale box reports the
> baseline it takes (`ScrubNumberField` `onBaseline`, focus / Enter / drag
> press) and on a cancel calls `onRestore` instead of `onChange(start)`; one
> hook, `useScaleBaseline`, keeps width and height at each baseline and puts
> both back. Used by `CanvasResize` and `ResizeSettings`.
> `DimensionFields.scaleEscape.test.tsx` covers both components (typing
> Escape, Escape mid-drag, lock on, Enter then Escape, blur then Escape); it
> was red first (4 of 10: both components left 500×500).

With the lock off (a 1000×1000 photo set to 500×700), typing 20 in Scale and
pressing Escape leaves 500×500: the box restores its percent, but the percent
drives both sides. CodeRabbit on #607; same in Edit › Canvas Size
(`CanvasResize.tsx`) and Resize & Compress (`ResizeSettings.tsx`).

## FIXED 12-07-2026 (#581) — 6 browser specs red on master since #579 (Voice joins the panel group) (filed 12-07-2026)

> **Fixed by #581 (`bb34ce4c`):** #579 raised `TOPBAR_MIN_WIDE` to 985. These specs run at Playwright's default 1280 px; with Tools open the bar is 1280 − 284 − 12 = 984, one short, so it went compact, and AppShell's `panelsClosable` drops the panels' close buttons and `data-paste-yields` whenever the bar is compact. 980 keeps the measured ~964 px signed-in row with 16 px of slack. A new `topbar-sides` test pins 1280 with Tools open (red at 985). #580's full suite was green on top of it.


Master CI fails on `e9a98cda` (#579) and `f9d4a342` (v9.93), run 47756218326;
`fix/gate-lane-rules` reproduced the same six locally (403 passed, 6 failed):

| Spec | Test |
|---|---|
| `shape-under-panels.spec.ts:88` | the shape's box sits under the Tools panel |
| `shape-under-panels.spec.ts:121` | dragging the shape into the Tools panel closes it |
| `paste-new-layer.spec.ts:130` | the pasted box sits under the Tools panel |
| `paste-new-layer.spec.ts:159` | dragging the pasted box into the Tools panel closes it |
| `paste-new-layer.spec.ts:245` | a paste with no room for its bar opens Layers |
| `gallery-tile-layout.spec.ts:102` | hovering the bar reveals its close button |

All six wait on a panel (`[data-paste-yields="tools"]` after `Alt+KeyT`, or the
"Close Gallery" button) that never shows. #579 ran L1 (8 specs), so the full
suite first saw it on master. Not investigated further.

## FIXED 12-17-2026 (#662) — signed in, the compact top bar overflows at 1001–~1031 px with both panels docked (filed 12-03-2026)

**Fixed by #662 (merged 12-17), the fold-the-user-button route, not by hiding
the zoom %.** Below a 472 px compact bar (a 1040 px window with both panels
docked) the bar leaves out its user button; the Settings footer holds the
account and the cog's tooltip says so. Hiding the % was Chris's first pick
(12-16) but would have changed nothing (below).

**12-19-2026: fixed by #662 (the user button folds into Settings below 1040 px).
Chris to confirm on the ADR checklist.**

**12-17-2026: Chris picked "hide the zoom % below 1040 px" (12-16), and it would
change nothing.** In this state the bar is already compact, and compact already
hides the % (`TopBar.tsx`, `{!compact && …%}`): 1001–1041 px with both panels
docked is a 433–473 px bar, under `TOPBAR_MIN_WIDE` (980). Measured keyless in
Chromium (`topbar-sides.spec.ts`'s setup): no % at 1001, 1031, 1039 or 1041, and
2–9 px of slack after the last control. The ~30 px the signed-in user button adds
is what spills. Not built; back to Chris with the other two options (fold the
user button into Settings at that width, or float the panels as drawers below
~1040 px).

**12-17-2026: Chris picked "fold the user button into Settings at that width".**
Built on `claude/topbar-fold-user`: below a 472 px compact bar (a 1040 px window
with both panels docked) the bar leaves out its user button; the Settings
footer already holds the account, and the cog's tooltip says so.

Just above BP_COMPACT with Tools and Review both docked, the bar is the window
less 568 px (433 px at 1001). Keyless it fits (#565's e2e checks 1001/1025/1050).
Signed in, the user button adds ~30 px and the trailing controls cross the bar's
right edge by up to ~31 px. Same on master before #565 (CodeRabbit measured it
there); #565's compact pills take no extra room. Fitting it needs a layout call,
not a padding tweak: drop or fold a button at that width, or float the panels as
drawers a little above BP_NARROW. Chris's call.
## FIXED (ADR-116, accepted by Chris 12-16) — Smart Brush strokes replay without their containment (found 12-03-2026)

**12-12-2026, `feat/smart-stroke-replay`:** a Smart Brush stroke records as an
appended `Op::SmartStroke` (op log v19) and replay recomputes its edges through
the live brush's own code; the `#[ignore]` is gone and the test is green, with
`tests/oplog_v19_smart_stroke.rs` and `e2e/smart-stroke-survives-reload.spec.ts`
beside it. Worse on master than written below: one Smart stroke retired the
photo's op log at the next save. Merged as #610 on 12-13, reverted the same
night until ADR-116 was decided; Chris accepted it 12-16 and it was re-applied
for its own release (ADR-070). The
rollback drill is green; it found that v9.98 retires (does not rewrite) a v19
log, written up in ADR-116.


`Op::Stroke` records color, radius, hardness and opacity, but not that the Smart
Brush was on, its strength, or the edges it read. Replay (`ops.rs`, `Op::Stroke`)
calls the plain `dab_coverage`, so after a reload a Smart Brush stroke redraws
as a Regular Brush stroke and can spill past the edges it stopped at. The fix
needs `Op::Stroke` to carry the containment: an op-log bump (v18 → v19), Chris's
call. Pinned by `i8_a_replayed_smart_stroke_is_the_painted_stroke`
(`src/paint_color_tests.rs`, `#[ignore]` with the reason). The Smart Brush is a
Beta behind `ih_smart_edge`, so nobody without the flag can hit it.

12-19-2026: merged as #659 (the op-log bump to v19, `Op::SmartStroke` with its
containment). It landed after the v10.4 release, so it ships in the next one;
rerun the rollback drill against that release's predecessor before tagging.
12-20-2026: rerun against v10.4 (`0f9f8b5f`) on 357622c7, the code v10.5 shipped: PASS (1 test, 43 s). v10.4 opens a photo edited
by v19 with the Smart stroke flattened in, writes no byte of the v19 log, and rolling forward opens the edit.
One review finding left over is filed below.

## FIXED 12-20-2026 (#691) — a Smart stroke can replay over fallback-font text when a face misses the restore's wait (filed 12-19-2026)

**12-20-2026: merged as #691.** Built as the
review suggested. Before replaying a log with an `Op::SmartStroke`, the restore asks the
engine for a text face (in the base or added by the log) that isn't registered. If it finds one,
the log is refused, the resume uses the saved edit / working copy, and Diagnostics logs "op log
refused: Smart stroke near text in a face that didn't load". Logs without Smart strokes replay as
before. The Smart Brush is unchanged.


From CodeRabbit's review of #659 (op log v19), checked against the code; not fixed in #659.
The op-log restore waits at most 4 s for the runtime faces (`RESTORE_FONT_WAIT_MS`,
`engineFonts.ts`), then replays anyway. `Op::SmartStroke` replay (`apply_stroke`, `ops.rs`)
rebuilds the edge map from `doc.composite_flat()`, which includes text. A text in a face that
has not registered yet (Liberation Mono or Serif) is drawn in the embedded Sans, so the edge
costs near its glyphs differ from the ones the live brush read, and a Smart stroke painted
near that text can come back with different pixels. The composite check does not see it: it
compares the rebuilt engine with the rebuilt log.

Narrow: it needs the Smart Brush Beta (`ih_smart_edge`), a Smart stroke near text in a runtime
face, and that face failing to load within 4 s on resume. Regular strokes are not affected.
The review's suggested fix: refuse a log whose Smart strokes depend on text in a face that is
not registered, so the resume uses the working copy, as it already does for a refused log.

## CAUSE FOUND 12-03-2026 — P0: Brush / Smart Brush leaves brown, coffee-like marks (filed 12-03-2026)

**Outcome (night 12-03, `fix/brush-discoloration`; full log in
`docs/day-logs/2026-12-03.md`).** The Brush and the Smart Brush paint clean:
the live color invariants (I1–I7) hold for both in Rust, replay (I8) holds for
the Brush (Smart Brush replay is the open entry above), and the app matrix measured 0 off-color pixels
on white, black, transparent and a photo, after Magic Eraser, after a selection,
after Perspective, at DPR 2, in export and after a reload. **The brown is the
same panel's Blur Brush.** Blur and Pixelate averaged straight RGBA, so a
transparent pixel's `(0,0,0)` counted as black wherever a dab reached
transparency: every photo's edge (its 10 px transparent margin), paint on its
own layer, cut-outs.

| Part | State |
|---|---|
| Pixelate | **Fixed** (alpha-weighted cell average; opaque cells byte-identical). Rust B3 + e2e C3, red first |
| Blur | **Fixed on `fix/blur-brush-premultiplied`, waiting for Chris**: `Op::Blur` replays through the same kernel, so saved blurs near transparency replay without their dark fringe after the fix |
| Magic Eraser | No brown from it in tonight's runs; nothing to log |
| Still open | If Chris saw brown with the plain Brush only, the questions in the day log |

**Original brief (kept as written):** Chris reports unwanted brown, coffee-colored
material while painting with the Brush and the Smart Brush. Nobody has seen it
on a real canvas yet, and the only picture is an illustration. Never worked on
before: no commit, PR, issue, ADR or note mentions it (searched 12-03-2026).

**Reproduce it before changing the engine.** If it won't reproduce, say so
with the evidence. Don't ship a guessed fix.

### What is already known (checked 12-03-2026 on `6eddf331`)

| Fact | Where |
|---|---|
| Default brush color is red `#ef4444`, not brown | `app/src/lib/defaultToolSettings.ts:26` |
| A **brown swatch `#8b5a2b`** has been in every color row since #550 (12-01-2026) | `app/src/lib/colors.ts:17` |
| The app's accent and hover ring are a warm brown | `app/src/styles.css:207`, `ToolButton.tsx:47` |
| Smart Brush is **off unless the `ih_smart_edge` Beta flag is on** (Settings › Beta, or `localStorage.ih_smart_edge = "1"`). Flag off, the engine never gets `set_smart_brush` | `app/src/lib/smartEdge.ts`, `lib/featureFlags.ts:180` |
| The Smart Brush's feel was never signed off on a real canvas | ADR-014, `featureFlags.ts:184` |
| Engine entry point | `src/paint.rs:313` `set_smart_brush(enabled, strength)` |
| Brush engine files last changed 09-24-2026 (#231) | `git log -- src/paint.rs src/edges.rs` |

So rule out the plain explanations first: the brown swatch picked by accident
(it sits next to pink), and the warm-brown UI ring read as paint.

### Files to read

`src/paint.rs`, `src/edges.rs`, `app/src/hooks/usePaintTool.ts`,
`app/src/lib/smartEdge.ts`, `app/src/features/tools/settings/PaintSettings.tsx`,
`app/src/lib/defaultToolSettings.ts`.

### Suspects, in no order (none confirmed)

- RGB or alpha blending: premultiplied vs straight alpha, or a stroke blended over itself.
- Brush settings left over after switching modes or tools.
- The edge-detection buffers leaking into pixel colors (they may only limit WHERE paint goes).
- Layer compositing and opacity.
- A live stroke, the committed stroke and Undo/Redo replay drawing different pixels.
- A selection overlay left over, especially after Magic Eraser.

If the brown shows up during **Magic Eraser** instead, it's a different bug
(PatchMatch rebuilding the area from nearby pixels). Log it separately and keep
it out of this fix.

### The test matrix

| | Regular Brush | Smart Brush (flag on) |
|---|---|---|
| Backgrounds | white, black, transparent, a photo | same four |
| Selected color | comes out exactly as picked (RGB) | same |
| Opacity, hardness | work as set | same |
| Edge containment | none | stops at object edges |
| Texture or color it adds | **none** | **none** |

Also check: one layer's paint doesn't touch another's, repeated strokes
over the same spot, switching tools mid-session (Magic Eraser → Brush), export,
and Undo/Redo after a reload (the saved op log).

### Done means

1. A reproduction (steps + a pixel readout), or a written "could not reproduce" with the matrix above as evidence.
2. The fix in the engine or the hook, whichever owns the cause.
3. A Rust pixel test that fails before the fix and passes after.
4. A Chromium e2e test (Brush, and Smart Brush with the flag on).
5. Before and after screenshots, of a test image. Not Chris's own photos.
6. **Do not remove or switch off the Smart Brush to make it go away.**
7. Gates: `cargo fmt --check`, `cargo clippy -D warnings`, `cargo test` (plus `--features tiles`), `pnpm -C app exec tsc --noEmit`, `pnpm lint`, `pnpm -C app test`, `./scripts/guardrails.sh`. Run `pnpm run build:wasm` after any Rust edit. It touches the canvas, so `imagehorse-qc` is owed before the next release.
8. Cloud box: start with `bash scripts/cloud-setup.sh`.

## OPEN — e2e leftovers from #553–#556 (filed 12-02-2026, v9.87)

- ~~**"Nothing leaves" menu tests count the Clerk loader.**~~ **FIXED 12-04-2026** (QC for v9.89):
  both specs' `open()` now skip the placeholder `clerk.*.invalid` loader the way
  `pair-send.spec.ts` does; it is still blocked, just not counted. It had gone red 4 runs in 6.
- **Fixed 10 s waits in the reload specs.** `color-alpha-survives-reload` (CodeRabbit nitpick on
  #556) and its two siblings sleep before reloading instead of polling the persisted op log.
  Polling needs the binary log decoded from IndexedDB, so it's one PR for all three.
- **`night20-screen-reader.test.tsx` "Stamp presets" fails in the main checkout only** (its
  `.env.local` turns auth on, so `ConvexProviderWithAuth` is missing). Green in CI and in clean
  worktrees. Stub the env in the test.

## DONE — QC 11-26-2026 (`qc/1126`): two things that worked as built, decided by Chris 11-26-2026

Found by `docs/qc/qc-1126.md`. Neither was a regression.

| Where | What was seen | Chris's call |
|---|---|---|
| Export footer with a recipe picked | With **Email small** picked, the footer read **"Not compressed"** while the recipe wrote a 1024 × 768 JPEG at q70 (5,367 B against a 5,151 B original). It read the gallery's Resize & Compress result, not the recipe's file | **Hide the line when a recipe is picked** (both scopes). Done in v9.82, test in `DownloadDialog.adapts.test.tsx`. Showing the recipe's real size stays the "Estimated file size" idea below |
| Stroke Stabilizer after a reload | Set High, reload, Resume editing: it is **Off**. Tool settings are session-only (`partialize` keeps `toolSettings` out) | **Leave as is.** Session-only like every other tool setting. Closed |

## OPEN — Export dialog leftovers (`feat/export-hierarchy`, 11-24-2026)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the emoji data (`@emoji-mart/data`) loads when the picker first opens, not up front; the main chunk went 868,420 → 758,791 B gzip. Still open: the trail-square day (Chris's call: count every square in America/New_York, or keep each commit's own offset; the 11-24 square came from #514's commit being written with a UTC timestamp) and the four dialog ideas.

The Export dialog now adapts to the task (v9.75). The design review that led to it
also listed these. Each is its own change.

| Idea | Why it waits |
|---|---|
| **Estimated file size** before downloading | Resize & Compress already measures "Image weight"; reuse that, don't build a second estimator |
| **Quality slider** for JPEG, WebP and AVIF in the dialog | Quality lives in Resize & Compress today; two places for one setting need a decision first |
| **Resize during export** (original, %, width × height, max edge) | A recipe does it on one image now (v9.76); a size picked without saving a recipe is what's left |
| **Compression preview** (original vs. compressed) | Large; the compare-mode work is the place to start |
| ~~**Recipes for single images**~~ | **Done v9.76 (#516)**, under File Name on Selected image |

Noticed along the way:

| Where | What |
|---|---|
| `marketing/scripts/gen-trail-data.mjs` | GitHub PR commits are dated by their **UTC** day, so an evening (EST) commit makes a square on the next day (#514 showed on 11-24 for 11-23) |
| App bundle | Main JS chunk ~862 KB gzip on the local test build (827 KB at v9.71). The emoji data (~80 KB gzip) is still loaded up front in `StampSettings.tsx`; lazy-loading it is the cheapest win |
| `pnpm lint` | Warnings went 54 → 55 with #514 (warnings are the backlog, not a gate) |

## FIXED 11-23-2026 (`marketing/facts-v969`) — marketing facts sweep leftovers

| Where | Was stale | Now |
|---|---|---|
| `app/src/lib/featureFlags.ts`, `ih_pair` | Settings › Beta said "Sending photos between them comes next", though #485 (11-18) shipped sending | Names Send to phone and the phone's Send photos to computer |
| `marketing/public/system-architecture.mermaid` | Dated v8.81: 7 stores, no Transfer, MCP or Pair, the old service-worker and WebGPU story | Redrawn at v9.69, checked with mermaid's own parser (plus a broken-edge control that fails) |

## FIXED 11-22-2026 (`test/callout-leader-s4-cause`) — callout-leader §4 flakes: a leader follow that read two states

One bug, seen three times: `e2e/callout-leader.spec.ts` §4 (Align ▾ alone, Align ▾ in
a group, an arrow-key nudge) failed once each on #452 and #454 (11-09), and on 5 CI
runs across 4 branches on 11-18 and 11-19 (#484, #485 and #487 before they merged).
The 10-31 row under "two e2e failures on master after v9.45" is the same test and
very likely the same race (no dump survives from it).

What failed: after the reload, Undo landed on a layer with no shapes and a text with
a different id. The cause, found with op-log dumps plus a trace of every engine call
(`E2E_OPLOG_DUMP=1`, day log 2026-11-22): `followLabels` (hooks/usePinSteps, run by
useTextTool) read the shapes and the texts in two worker round trips. A Ctrl+Z
between them paired the moved pin with the label's old place, and the follow
redrew a leader that needed nothing onto the rewound log. That dropped the redo
tail (12 ops → 8), the redo fell back to snapshot restore and broke the log, a
broken log is never saved, and the resume used the archive, whose undo steps hold
no shapes. Fixed by posting both reads in one tick.

| Measured | Result |
|---|---|
| 4× CPU, one worker | 0/200 failed (also 0/40 on 11-21) |
| 4× CPU, one worker, `taskset -c 0`, before | **5/200 failed**, every one with the stray leader write in its trace |
| Same, after | **200/200 passed** |
| Forced-order unit test, real engine (`usePinSteps.test.ts`) | red before (log 8 ops, broken), green after |
| Tried 11-19: redraw the leader inside the group move | No better (1/24 vs 0/24). Not shipped; not the cause |

Left open, each its own change:

| What | Why it's left |
|---|---|
| ~~The archive's undo steps (`SnapEntry`) store texts and no shapes, and restored texts get fresh ids~~ **FIXED 11-28-2026** (`feat/243-archive-keeps-shapes`, ADR-112): each step keeps its layer stack (archive v7, capture v3), text ids are kept on a v7 restore; case 4 is a `test` now | Any resume that falls back to the archive loses shapes from undo. This bug was one way in; the gap is a persistence change (`dexie-migration` rules apply to the archive record too). `e2e/text-placement-undo.spec.ts` case 4 is already a `test.fixme` for exactly this |
| The follow can still write after a key press that lands between its reads' reply and its write | With one consistent read it writes only when a label really moved; not seen in 400 runs |
| `usePinSteps`' pin-follow pairs React's shape list with an engine text read | Its "the leader moved itself → skip" rule kept it out of every run; same shape of risk |

## FIXED 11-21-2026 (`test/e2e-flakes-1121`) — `shapes-fill-first.spec.ts` CI flake was an app race

`:97` and `:191` failed on 4 CI runs (11-20, 11-21), never locally (0 of 56 at
4× and 8× CPU). The first failure artifact showed the pick checked in the panel,
the shape unchanged, and no edit box open.

The cause: a panel change reaches a reselected shape through an effect that
updates the edit state on React's NEXT render, and Enter is a window listener.
When Chrome ran the Enter keydown first, `commitEdit` committed the style from
before the pick. A swatch click and Enter in one task reproduced it **3 of 3**.

Fix: `commitEdit` now applies `withLatePanelRestyle`, a diff of the store
against the panel as the shape was selected, so the commit no longer depends
on render order. Repro 0/3 → 3/3; 41/41 shape and callout specs.

## FIXED 11-21-2026 (`test/e2e-flakes-1121`) — `pair-send.spec.ts:68` "nothing goes to a server" flake

Failed on #492's run and #494's run with 3 lines: a websocket to the build's
placeholder Convex deployment and two frames (156 B, 209 B). Caught locally in
1 run of 3: the Convex client reconnecting on its own timer, sending `Connect`
and a `ModifyQuerySet` for the signed-out app's `users:me` and
`subscriptions:getByUser`. No photo bytes. The check now ignores exactly those
two message shapes on the placeholder host, the way it already ignored Clerk's
loader retry. Any Mutation, Action, Authenticate or other query still fails it.
12 of 12 passed locally.

## FIXED 11-21-2026 (`test/e2e-flakes-1121`) — `annotation-multiselect.spec.ts:179` marquee flake

Failed once on #493's PR run: "Expected length: 1, Received length: 0" for the
callout. The test read the layer once, straight after Enter on the callout
label, before the label had committed. It now waits for the input to close and
polls for the callout, the way `callout-leader.spec.ts` already did. 5 of 5
passed at 4× CPU on one core.

## FIXED 11-20-2026 (`fix/convex-deploy-check-helpers`) — "Convex deploy (prod functions)" job red on master since 11-18-2026

The deploy worked; the check after it was wrong. It skipped helper modules by a
hand-kept list that MCP and pairing never joined, and it expected
`mcp.testkit.ts`, which Convex never bundles (two dots in the name). The check
now reads the source: a module must be live only if it exports a query,
mutation or action. Run against prod: 21 expected, 21 live.

## FIXED 11-09-2026 (night/1109-text-box-survives) — ADR-024-F7: a dragged text box lost on some ways back

Every resume path forced in `e2e/text-box-survives.spec.ts`. Details in ADR-060's 11-09 addendum.

| Path | Was | Now |
|---|---|---|
| Op-log resume | Never ran for a boxed text: replay drew it unwrapped, the save retired the log | Replays through `build_text_annotation`; the log is kept |
| Commit of a dragged box | 3 undo steps | 1 step, 1 gesture (`lib/commitSteps`) |
| Archive resume, then undo | Undo snapshots lost the box, quad, shadow, outline | `restoreStoredText` for every path |
| Layer JSON, cloud, in-session undo/redo, duplicate, nudge, Perspective | Fine | Fine, and tested (cloud through the archive) |

## FIXED 11-15-2026 (#472, #475) — compare mode leftovers (feat/gallery-labels-compare-bar, 11-12-2026)

| What | Why it's left |
| --- | --- |
| ~~The compact master bar has no Compare two photos button~~ | Fixed 11-15-2026 (#475, v9.64): the compact layout's Gallery tab has a Compare tile (`features/gallery/CompareModeTile.tsx`). e2e in screenshot-compare. |
| ~~Esc does nothing in compare mode until two photos are being compared~~ | Fixed 11-14-2026 (#472): Esc ends compare mode while picking too. e2e in screenshot-compare. |
| ~~The wide top bar's Gallery toggle counts as "elsewhere"~~ | Fixed 11-14-2026 (#472): it carries `data-compare-keep`, like the compact bar's Gallery tab. e2e in screenshot-compare. |

## OPEN — v9.64 leftovers, carried from the 11-15-2026 day log (filed 11-18-2026)

The day log listed these as "for PARKING_LOT, each needs your call" and never filed them. It's archived now ([archive/day-logs/2026-11-15.md](archive/day-logs/2026-11-15.md)), so they live here. Copied as written; not triaged.

| From | Item |
|---|---|
| Find duplicates (#473) | ~~Duplicate fingerprints aren't saved; saving them needs a Dexie migration~~ **FIXED 11-28-2026** (`feat/243-photo-fields`, ADR-112): saved as optional fields on the gallery manifest row, which isn't Dexie, so no migration. Trusted while computed from the current thumbnail Blob |
| Find duplicates (#473) | ~~Groups chain (A~B, B~C puts A, B, C together); rotated or mirrored copies aren't found~~ **FIXED 11-23-2026** (`feat/dupes-png-estimate`): groups form around their first photo, and the hash is matched in all 8 turns and flips (5 bits through a turn, 6 straight). See the day log 11-23 |
| Find duplicates (#473) | ~~The hash reads the current thumbnail, so a heavily edited photo no longer matches its original~~ **FIXED 11-28-2026** (`feat/243-photo-fields`, ADR-112): the fingerprint of the first thumbnail is kept from import, and a match is the closer of original and current. Photos imported earlier can't get a pre-edit original back |
| Auto tone (#476) | ~~Auto tone on a multi-layer document reads only the active layer~~ **CLOSED 11-23-2026, as designed**: Auto only sets the Adjustments sliders, and Adjustments edit the active layer alone (`tonal_preview_begin` copies `self.active`; `adjust_commit` writes that layer back). Reading the layer it will change is right; reading the whole document would tune one layer to the others' pixels |
| Rename tokens (#474) | ~~The `{date}` file date isn't kept after a reload (needs a stored field)~~ **FIXED 11-28-2026** (`feat/243-photo-fields`, ADR-112): `PhotoEntry.fileDate`, from import |
| Rename tokens (#474) | ~~AI Rename info text still says "colour" / "recognise"~~ **FIXED 11-19-2026** (`fix/v964-leftover-words`): "color" / "recognize" |
| Compact Compare (#475) | ~~The compare lightbulb says "the top bar's Compare button", which the compact layout doesn't have~~ **FIXED 11-19-2026**: on compact it names the Gallery tab's Stop comparing button |
| Compact Compare (#475) | ~~Compact layout while comparing: two "Stop comparing" controls (the tile and the status X)~~ **FIXED 11-19-2026**: the X shows on the wide layout only; compact keeps the tile |

## FIXED 11-18-2026 (`fix/text-preview-size`, ADR-106) — committed text is drawn ~10% narrower than its preview (found 11-14-2026, #472)

| What | Now |
|---|---|
| ~~At the same font size, the engine draws text about 10% narrower than the textarea preview: `HHHHHHHH` at 48 is 241 canvas px committed, 268.6 in the preview (Liberation Sans)~~ | Fixed on the PREVIEW side: the engine, every saved text and the commit are unchanged. The textarea's em is the size × `text_em_ratio` (units_per_em ÷ ascent-to-descent height, read off the engine), its line pitch, padding and pen are the engine's. Preview ink = committed ink within 1 px for every face at 24/48/96, every Text in Box cell, a wrapped paragraph and a rotated text (`e2e/text-preview-size.spec.ts`) |
| The no-box frame is still measured at the tool's size, so it is ~10% roomier than the text | The commit's no-box Center/Right anchor (`alignAnchorShift`) is measured against that frame; shrinking it moves where those texts land for the same clicks. A change of its own |
| Rotated: the text and its plate now pivot on the engine's pivot (the tile's top-left), the frame and its handles still on the box's | Moving the frame's pivot changes the rotate drag's geometry; a change of its own |

## FIXED 11-14-2026 (#472) — centered or right text with NO box can land off its preview (11-11-2026, #462 review)

| What | Why it's left |
|---|---|
| ~~A text with no dragged box, set to center or right~~ Fixed: `alignAnchorShift` now anchors no-box text on the engine's widest line, and `editAnnotation` subtracts the same shift. e2e in text-align. Was: the textarea is the measured text plus `0.6 × font size`, wider than the engine's tile (widest line plus `side_padding` a side), so the lines center in a slightly different width and the commit can land a few px off the preview | Boxed text was fixed in #462 (`alignAnchorShift`, anchored on the box). With no box there's no box to anchor on; the fix needs the engine's widest-line width at commit time and a matching inverse in `editAnnotation`. Left text is unaffected |

## OPEN — 33a leftovers (11-09-2026)

| What | Why it's left |
|---|---|
| ~~Restored texts get fresh ids, and a history snapshot's copy a different one~~ **FIXED 11-28-2026** (`feat/243-archive-keeps-shapes`, ADR-112): a v7 restore gives every text its saved id (`set_text_restore_id`); older records still get fresh ids | Was already so; nothing found that keys on a text's id across a reload |

## OPEN — MCP needs an attended check before it's switched on (#452, #453, #454, 11-09-2026)

| What | Why it's left |
| --- | --- |
| Read one real OAuth token's claims | The claim names in `convex/mcpClaims.ts` come from Clerk's docs. |
| Run the endpoint on a real Convex deployment | The tests use `convex-test` on the edge runtime. |
| Choose the default scopes | ADR-095 never listed any, and `profile email` is a placeholder. |
| Check a 50 MB image URL fits in an HTTP action's memory | Only smaller files have been tested. |

## OPEN — from imagehorse-qc 11-13-2026 (v9.63, `docs/qc/qc-1113.md`)

| What | Why it's left |
| --- | --- |
| ~~After an op-log resume, the next archive the photo writes has no undo history, so an archive resume (log retired) comes back with undo 0. Pixels and texts are right~~ **FIXED 11-28-2026** (`feat/243-archive-keeps-shapes`, ADR-112 §2): `capture_state` rebuilds the older steps from the log at write time, inside the undo budget; `e2e/text-placement-undo.spec.ts` case 6 | The same on v9.55 (e2e/archive/qc-1113.spec.ts Q2d/Q2e), so it isn't new. Fixing it means the archive carrying history only the op log holds, which goes through `dexie-migration` |
| ~~Masonry draws the open photo inset in its tile; the others fill theirs~~ | **FIXED 11-17-2026 (#486, `8c89a7c6`)**: the open tile fills like the others (inset 48 px → 0, `e2e/batch-masonry-open-tile.spec.ts`) |
| ~~An in-page `#marketing` link on `/design-system` switches the tab but keeps the scroll~~ | **FIXED 11-17-2026 (#486, `8c89a7c6`)**: each tab's section bar carries the id and scrolls in (`marketing/e2e/design-system.spec.ts`) |

## DONE 11-13-2026 — owed after v9.59 (11-08-2026)

| What | Why it's left |
| --- | --- |
| ~~GitHub Releases for v9.52 through v9.58~~ | Done: `gh release list` on 11-18-2026 shows a Release for every tag from v9.35 through v9.64. |
| ~~`imagehorse-qc` on the production build~~ | Done 11-13-2026 on v9.63, PASS: `docs/qc/qc-1113.md`. |

## OPEN — Transfer leftovers (feat/transfer-ui, 11-04-2026, ADR-102)

| What | Why it's left |
| --- | --- |
| The privacy policy says photos wait "at most 7 days" | True only once `transfers.expire`'s cron is uncommented. Switch it on before the Beta goes past Chris |
| A HEIC sent from an iPhone fails to import in Chrome/Edge (it stays in the Inbox with "Couldn't open") | The editor's HEIC import is #316, still open. Safari decodes HEIC itself |
| The Inbox is reachable only while the top bar is on screen | The dialog lives in TransferHost beside LookHost (same cost as ADR-100). The arrival toast covers an empty gallery when the top bar is up |
| The server cannot see the online switch | It is per device, in the browser. Both sides check it before any call; a modified client could still upload while it is off |
| Per-file progress on the phone is a state (waiting → sending → sent), not a percentage | `fetch` exposes no upload progress; a percentage needs XHR |
| `transfers.create` takes the type from the upload's `Content-Type` | No magic-byte check (a mutation can't read bytes); the import decodes the file anyway. An action could check it in v2 |

## OPEN — share-link trash leftovers (feat/share-trash, 11-03-2026)

| What | Why it's left |
| --- | --- |
| A gallery photo deleted in the browser does not reach the trash | The server has no original to restore it from; Transfer / sync (89, 192). ADR-101 |
| Cloud edit backups delete immediately | A restored backup has no gallery photo to attach to, same reason |
| `shares.remove` and `shares.moveToTrash` both exist | `remove` stays for everyone without the Beta; fold them together when the Beta graduates |
| `trash.purge` re-reads paid rows aged 7–30 days on every run | They sit inside the range but outside their window; bounded by `maxRows`, fine at today's size |
| No browser look at the Trash yet | Logic and wiring are tested in jsdom; how it sits in Settings › Shared wants a look with the Beta on |

## HALF FIXED 11-03-2026 (feat/share-trash: shares) — deleting one row deletes a file another of the user's rows still uses (11-03-2026)

**Shares: fixed in feat/share-trash** — `deleteShareRecord` deletes the image only if
`isStoredFileReferenced` says nothing else points at it, asked after the row is gone.
**Edits: still open** (`deletePhotoEditRecord`, and `photoEdits.save`'s replace path).


Found writing the stored-bytes counter (feat/stored-bytes-counter). `deletePhotoEditRecord`
and `deleteShareRecord` delete the row's file through `deleteStoredFiles`, with no
reference check. If an edit and a share (or two edits) point at the same storage id, removing
one leaves the other pointing at nothing. The app never creates that today (each save and
each share uploads its own file), so it is a guard, not a live bug. The counter is exact for
it anyway: it subtracts only when no row of the user still points at the file. The fix is
`isStoredFileReferenced` after the row delete, as `aiJobFiles.expire` does; PR 3 of Night
11-03 does it for shares.

## OPEN — Copy look → Paste to selected leftovers (feat/copy-paste-look, 11-02-2026)

| Item | What is true now | Why it waited |
|---|---|---|
| Copy from a photo that is not open | Copy look reads the OPEN photo's op log (`oplog_look`). Right-click on the open photo says Copy look; on any other photo it says Paste look to selected… | Reading another photo's look means decoding its persisted log without loading it; a second reader of that format |
| Not-open photo with edits of its own | Skipped, with "has edits of its own — open it and paste there" | Its edits restore on top of the stored file, so writing the look into that file would put them on the wrong pixels |
| Not-open photos re-encode | Their stored file is replaced (JPEG/WebP/AVIF at the photo's own quality, else 92); no undo for them. The dialog says so | Same as Batch Resize, Crop, Logo, Text and Compress All today |
| Top bar hidden | The host sits beside Settings (the one place with the live engine in both layouts, so AppShell gains nothing). With the top bar hidden there is no host: Ctrl+Alt+C / V and the menu items do nothing | Moving it needs an AppShell mount, off-limits that night |
| Peak memory | The e2e records the JS heap peak only; the scratch engine's wasm memory is not in it | `performance.memory` sees only JS |

## CLOSED 11-25-2026 — STALE: two e2e failures on master after v9.45 (10-31-2026)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. Every row is fixed; the callout-leader one is closed by the 11-22-2026 FIXED entry above.

| Test | What is true now | Why it waited |
|---|---|---|
| `callout-leader.spec.ts:156` Align ▾ on the callout alone | Master CI on v9.45 (run 41209062771, shard 1) failed at **line 134**: after the reload the label is moved but its leader is back at its pre-align spot. Every failure before #419 was at line 136 (the empty undo step #419 fixed), so this is a new way to fail. Local, master build at 8× CPU: **0 in 40**. Probes saw the live log and the disk log match (10–11 ops) every run. Guess, not verified: the archive autosave keys (`undoCount`, `hasBeenModified`, `layerRevision`) do not change on a joined (`continue_step`) leader follow, so an autosave taken between the align and its follow could win on restore. May be the same thing as the "2 runs in 32 short log" note under the v9.45 fix.<br>**Night 11-02: the guess tested, and it is not this failure.** A test hold paused the leader's follow (useTextTool's follow effect) for 8 s after Align bottom so both autosaves could land in between, then reloaded: joined after the reload, 3 of 3. But the probe during the hold showed the callout ALREADY joined with the pin moved too (y 433 → 866): Align ▾ on the picked callout moves pin, label and leader together in one step, so there is no "label moved, leader not" window in this test for an autosave to catch. Whatever moved the leader back on CI is something else. callout-leader + smart-callout: 15 of 15 on the night's build. The experiment was not kept | Could not reproduce; a fix without a repro is a guess 11-07-2026 count: line 134 also fails in the Align group (:163) and nudge (:205) tests, 9 CI runs since 10-31. Two were after the v9.55 op log coverage check, seven before it. Repro on one core: `E2E_CPU_THROTTLE=4 taskset -c 0 pnpm exec playwright test callout-leader -g "Align|nudge" --repeat-each 8`: 2 of 24 ended with the log broken at 6 ops and failed at the undo after the reload. 40 healthy runs all had coverage 1 and no stale log. What breaks it is still unknown. **11-22-2026: found and fixed, see the FIXED callout-leader §4 entry at the top.** |
| ~~`TextSettings.sections.test.tsx` (#420), unit~~ | **FIXED 10-31-2026.** It failed 3 of 4 in a checkout with cloud keys in `app/.env.local`: `ColorSwatchGrid` → `useUserColors` → the real `useConvexAuth` with no provider. The test now blanks both keys in `vi.hoisted` before `lib/cloud.ts` loads, like `cloud.test.ts`. The full suite passes with placeholder keys set (240 files / 2,154 tests) | — |
| ~~`photo-switch-state.spec.ts:178` §0.5 bounce~~ | **FIXED 11-02-2026 (fix/photo-switch-bounce).** The click back to A took the "abandon a failed switch" shortcut: the ownership marker still said A because B's load, already past its last stale check, had not claimed yet, so A returned "already loaded" and B landed after. The shortcut now waits the load queue out and asks again, loading A back if B won. `e2e/photo-switch-bounce.spec.ts` holds B's load at that point (lib/testHold.ts): 5 of 5 red before, 50 of 50 green after at 4× CPU; §0.5 50 of 50 at 4× CPU; all 22 photo-switch tests green | — |

## OPEN — first bulk night leftovers (feat/bulk-night, 10-28-2026)

| Item | What is true now | Why it waited |
|---|---|---|
| Batch Resize: the open photo | Resized in the engine from its working copy (≤ 2048 px). A target bigger than that copy **skips** the open photo with a reason, instead of writing it smaller than its original | Same gap #413 parked for Batch Crop: there is no way for a panel to reload the open photo from new stored bytes without an AppShell wire |
| Batch Resize: history label | The open photo's step reads **"Resize"**, not "Batch Resize" | The label is the engine's (`snap("Resize")`) and the op log synthesizes it after a reload; a custom label is an op-log change, off-limits that night |
| Batch Resize: photos not on the canvas | Their stored file is replaced; there is no undo for them | Same as Batch Crop, Logo, Text and Compress All today. A per-photo history entry for a photo that is not open needs the archive to record one |
| Peak memory | The e2e records the JS heap peak (179 MB for six 6–8 MP photos). The engine's wasm memory is not in that number | `performance.memory` sees only JS; measuring wasm needs the module's `Memory` handle |
| Select ▾ Larger than… | Compares the **file size** (KB/MB) | A pixel-size rule ("wider than 3000 px") is a second item if anyone asks |

## FIXED 11-02-2026 (fix/panel-headers-match-tiles) — tile names and panel headers still disagree on 9 sub-tools (fix/one-tile-per-subtool, 10-28-2026)

**Fixed:** every header below now says its tile's name (the header changed, never
the tile). `e2e/one-tile-per-subtool.spec.ts` now ASSERTS tile = first heading for
every enabled tile in every group, instead of printing the table, so it can't
drift again. The command palette's mode entries follow (they read the same mode
labels): Magic Wand, Brush, Blur Brush, Clone Stamp, Emoji.


Night 10-28 §1 made Arrows & Diagram Shapes one name everywhere. The sweep
in `e2e/one-tile-per-subtool.spec.ts` prints every tile next to its panel's
first heading, and these still differ (tile → header):

| Group | Tile | Panel header |
|---|---|---|
| Enhance | Resize & Compress | Resize (the panel has two sections) |
| Select | Magic Wand | Wand |
| Create | Brush | Paint |
| Create | Clone Stamp | Clone |
| Create | Blur Brush | Blur |
| Create | Emoji | Emojis |
| Edit | Layers | Edit Layer |
| Edit | Canvas Size | Background Canvas Size |
| Edit | Guides | Horizontal and Vertical Guides |

Pen, Eraser, Text, Shapes, Pins, Stamps and every Batch tile already match.
Pick one name per row and change the header (the tile label is also the
palette entry and the screen-reader name, and some e2e specs click by it).
Out of the night's scope: the plan asked for the Arrows name only.

## OPEN — tier pending leftovers (fix/tier-pending, 10-27-2026)

- ~~**Settings › Storage still flashes "Sign in with a Pro account"** while
  `users.me` is in flight. StoragePane reads `me` directly through
  SubscriptionButton (`tier === null`), not the user mode, so `tierPending`
  does not reach it. SubscriptionButton already has `planLoading`; pass it down.~~
  **FIXED 11-02-2026 (chore/deps-1102):** StoragePane takes `planLoading` and
  shows a placeholder until the plan lands. `StoragePane.loading.test.tsx`
  (a vitest with the cloud hooks mocked, not an e2e: the Playwright build is
  the logged-out demo, with no way to be a signed-in paid user).
- **Before Clerk loads, a signed-in user is "demo"** (`userMode` default). The
  boot splash waits up to 1.2 s for `authResolved` and hides most of it, but a
  slow Clerk can still show "12 max" before the skeleton. Not pending today:
  logged-out users would get the skeleton too.
- **OCR's Extract Text button is disabled (no lock) while pending**, then
  enables. It never says "Paid plan" to a paid user now, but it is still a
  disabled-then-enabled control. The AISettings "Checking your plan" toast has
  no vitest of its own (the panel is heavy to mount).

## OPEN — PNG Compress leftovers (fix/png-export-size, 10-27-2026)

- **No dithering.** Compress reduces a PNG to at most 256 colors without
  dither (dither noise costs bytes; the target case is logos). A PNG *photo*
  compressed below Quality 100 can band in skies and gradients. Look at one
  before deciding whether to add dithering.
- ~~**The "≈" estimate ignores color reduction.** `getImageWeight` forces PNG to
  relative quality 100, so a PNG Compress shows the lossless estimate for the
  ~350 ms before the real measurement lands.~~ **FIXED 11-23-2026**
  (`feat/dupes-png-estimate`): a PNG re-encoded below Quality 100 shows a
  skeleton until the measured size lands (falls back to "≈" only if the
  measurement fails). On a flat-art PNG the old "≈" said 57 KB; measured 15 KB.
  `e2e/png-compress-estimate.spec.ts`.
- **OPEN (11-23-2026): picking a format shows the previous format's "≈" for a
  moment.** The weight estimate is state set by an effect, so on the click the
  readout shows the old format's number under the new one until the engine
  answers (seen: WebP's "≈ 13 KB" under PNG). Same family as the fix above;
  keying the estimate by its inputs would close it.
- **Apply Resize on a flat-art PNG still grows it** (honestly): Lanczos adds
  edge colors and Apply Resize is lossless. Dragging Quality is what shrinks
  it. A hint line in the panel was offered and declined on 10-27.

## OPEN — CI does not run `pnpm -C marketing test:scripts` (10-24-2026)

- The trail-days tests are not in CI. The push that added
  `- run: pnpm test:scripts` after `pnpm build` in ci.yml's `marketing` job
  was refused: the agent's GitHub token has no `workflow` scope. Add that
  one line (with a comment: fixture git repos, no network) by hand.

## FIXED 10-27-2026 (chore/lint-marketing-scripts) — `pnpm lint` does not cover `marketing/scripts/` (10-24-2026)

- The lint gate is `eslint app/src`, so the generator scripts are never
  linted. Run directly, `gen-trail-data.mjs` has one real finding
  (`no-regex-spaces`, the `releases.ts` block split) plus node-globals
  `no-undef` noise, because no config block gives `marketing/scripts/*.mjs`
  node globals. Adding one is its own small change.
- **Fixed:** `pnpm lint` is now `eslint app/src eslint.config.mjs
  marketing/scripts`. `eslint.config.mjs` gives `marketing/scripts/**/*.mjs`
  Node globals, and gives `gen-og-images.mjs` exactly `document` and
  `requestAnimationFrame` for its `page.evaluate` bodies (not all of
  `globals.browser`, so a stray `window` in the Node half still fails). The
  regex became `/\n {2}\{\n {4}version: /`; `gen-trail-data.mjs` run before
  and after wrote byte-identical `commits.ts`, `features.ts`,
  `celebrationStats.ts` and `source-dates.json`. 47 errors → 0; the warning
  count stays 52.

## FIXED 10-24-2026 (fix/trail-squash-dates) — squash merges move night work to the merge day on the Trail Log (10-24-2026)

- `marketing/scripts/gen-trail-data.mjs` counts `git log master` by author
  date, and a squash merge is dated when it merges. Night 10-23's 9 commits
  landed on master Saturday and Friday read 0. Fixed for 10-23 with a
  record-only merge (`git merge -s ours` of the six PR branches: their
  commits join master's history, no file changes). GitHub's own graph still
  follows master only.
- **Built:** `marketing/scripts/trail-days.mjs`. A one-parent commit whose
  subject ends in `(#N)` or `(#N, #M)` counts as PR N's commits, each on its
  own author date, read from the checked-in cache
  `marketing/src/data/squash-prs.json` (307 PRs, from
  `gh pr view N --json commits`). A commit already in master's history (the
  10-23 record-only merge, a stacked PR's base) is never counted again, so
  #389 and #393-#398 add 0. A PR with no cache entry counts once on its merge
  day, as before. The generator asks `gh` only for PRs missing from the cache
  (`--offline` never calls it, `--refresh-prs` re-fetches all); the marketing
  build reads the committed output and never runs it. Tests:
  `pnpm -C marketing test:scripts` (node --test, fixture git repos). Total squares 930 → 1283; 10-23 stays 9, 10-24 goes
  10 → 5 (the double-counted squashes), 10-21 2 → 7 (Night 10-21's #390).

## CLOSED 11-25-2026 — STALE: screenshot compare leftovers after the #394 user-test fixes (10-23-2026; C13, C20 and the flake fixed 10-24)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. All four bullets were struck as FIXED on 10-24-2026.

- ~~**C13, a JPEG re-save of text in a saturated color shows a false change.**
  The default sensitivity (50, tolerance 28) stays. Measured: the fixture
  `a.png` re-saved at q82, q80, q75 and q70 shows **0 changes** at 50 (and at
  45/40/35/30), so a q82 case on the fixture would be green before and after
  any change and proves nothing. A 1440×900 settings page with pure-blue
  (#0000ff) bold nav text, re-saved at q82, shows 3 changes at 50, 2 at 45,
  1 at 40, 1 at 35 and **still 1 at 30** (tolerance 38): the nav text, where
  JPEG's 4:2:0 chroma subsampling smears color across the glyph edges. No
  small default change reaches 0, while the known pair keeps 3 changes at
  IoU ≥ 0.89 all the way down to 20. The fix belongs in the engine
  (`src/image_diff.rs`): compare luma at the full tolerance and chroma at a
  looser one, or over 2×2 blocks, then add a saturated-text q82 pair to
  `e2e/fixtures/compare/make-fixtures.mjs`. The repro page is a dozen lines;
  rebuild it from this note.~~ **FIXED 10-24-2026 (Night 10-24 §2):** luma
  and alpha are compared at the tolerance and chroma (Cb, Cr) at 1.5 times it,
  per 4×4 block and per pixel. The fixture pair `blue-nav.png` /
  `blue-nav-q82.jpg` showed **2 changes** at the default (7 at 30) and now
  shows **0** at every sensitivity up to 60; blue, red, green and magenta text
  at q90 to q50 (24 pairs) all go from 2 to 7 changes to **0**. The known pair
  keeps **3 changes**, boxes unchanged, IoU **0.90 / 0.96 / 1.00** (the e2e
  bar is now 0.89). 2880×1800 bench within noise of master (15 to 18 ms).
  WASM +549 B.
- ~~**Alt+0 resets zoom but keeps the pan**, everywhere, not just in compare
  (a hand pan with H/Space survives Alt+0 too). Left alone: the pan is
  CanvasArea's local state, `handleZoomReset` lives in `useCanvasActions` and
  cannot reach it without a new prop through AppShell or moving the pan into
  a store, and no test covers Alt+0 today. Compare no longer depends on it:
  Done/Esc put back the view from before the first zoom-to-change. A
  "reset view" that zeroes the pan wants its own session and its own spec.~~
  **FIXED 10-24-2026 (Night 10-24 §4): the pan moved to `stores/useViewStore.ts`
  and Alt+0 zeroes it with the zoom. AppShell unchanged. Compare's Done/Esc
  still put back the view from before the first zoom-to-change (C8 green).
  On the shortcut sheet and in 05-Keyboard-Shortcuts.md; e2e/zoom-reset-pan.spec.ts.**
- ~~**C20 (odd), pins sit on the box's top-left corner**, over the first letter
  of the change.~~ **FIXED 10-24-2026:** the pin sits outside the box's
  top-left corner (up and left by its radius) and slides along the box's side
  where the photo's edge leaves no room. Rust tests on `mark_regions`
  positions plus a compare e2e case.
- ~~**`smart-callout.spec.ts` "the leader follows the pin and the label, and
  still does after a reload" flakes**: the dragged pin lands 1 px off in y
  (599 or 601 vs 600).~~ **FIXED 10-24-2026: the spec's coordinate math, not
  the app.** After the reload, `pins()` opens the Pins panel, which resizes
  the canvas over about 70 ms (1200×900 → 1184×888). `dragPin` read the
  drag's start while the canvas was still moving and its end after it
  settled, so the drag carried the canvas's own motion (seen: +0.06 to
  +0.19 px; past 0.5 the rounded center reads 601). Both ends now come from
  one reading of a canvas that has held still for two frames. Master: **1 of
  20** failed; after: **20 / 20**, and the whole spec 20× green.

## OPEN — Annotation performance and editing work (2026-10-20)

Work is on `feat/annotation-performance-baseline`. The benchmark and prototype
are implemented; the four user-facing milestones remain open. Results,
measurement limits and reproduction commands are in the
[benchmark report](benchmarks/README.md).

- [x] Benchmark 10, 100 and 500 annotations. The engine harness measures
  direct shape/arrow raster batches, recomposition, commit cost and memory at
  1200×800 and 4000×3000. Six browser cases measure paced pointer-to-DOM and
  following-frame-opportunity latency, local/worker round trips and main-thread
  JS heap; they verify real drag, commit and undo. Physical display latency
  and total browser/GPU memory are outside these measurements. Run
  `pnpm run build:wasm`, then
  `pnpm --silent run bench:annotations > /tmp/annotation-baseline.json`
  with other builds/tests stopped. Recorded samples:
  [engine baseline](benchmarks/annotations-baseline.json).
- [x] Prototype dirty-region rendering. The `dirty-regions` Cargo feature adds
  an explicit-damage compositor with conservative full-frame fallbacks.
  Eighteen WASM cases compare exact pixels and timing against full-frame and
  tiled paths; native tests cover old/new bounds, overlapping/translucent
  objects, text shadows, clipping, undo, recording and unsupported states.
  The current `tiles_flush` runs **after** full recomposition; it is not a
  dirty-region compositor and is no longer called by the normal editor.
  Automatic invalidation and production integration are still pending.
- [ ] Smart Callouts: anchored arrows, numbered markers and editable labels.
  **v1 shipped in v9.35 (10-21, #390)**: Pins ›
  Drop: Callout places pin + label + leader as one undo step; the leader follows
  the pin and the label (Text tool) and survives reload; deleting the pin takes
  all three, and since 10-22 so does deleting the label or the leader
  (Reselect ✕, or emptying the label). Joined by geometry (`lib/callouts.ts`), no format change. Pins
  renumber themselves (delete closes the gap, Next inserts, Renumber).
  **Night 10-23**: a label moved by Align ▾ (alone and in a group), by the Text
  tool's Placement and by an arrow-key nudge is now tested to keep its leader
  joined in one undo step (e2e/callout-leader.spec.ts) — all four already
  followed, nothing needed fixing. The Pins panel has **Leader: Line · Arrow**
  (Line by default): a line leader is the Line shape (kind 2), because
  `arrow_style` has no "no head" value and adding one would be a format
  change; callouts made before keep their arrow. Left open:
  - A Callout sub-tool entry of its own (needs AppShell's `penMode` line).
  - ~~Undoing a text's Placement with the Text tool open breaks the op log~~
    **FIXED 10-25-2026 (Night 10-24 §1).** The cause was not the Placement:
    any undo while a text was still open in the editor went down snapshot
    undo (the engine will not replay its log over a text it is not drawing),
    and that marks the log broken. Escape pressed with focus outside the
    editor, the Undo button, or Ctrl+Z after a click elsewhere all did it.
    Every history move now closes an open text first, the way Escape does
    (`useHistory` → `closeTextEdit`); if the editor holds typing, that press
    only throws the typing away. e2e/text-placement-undo.spec.ts.
  - ~~Leaving the Text tool for Pins right after a Placement pushes an empty
    undo step~~ **FIXED 10-25-2026**: an unchanged text commit is no longer a
    step (`update_text_annotation`, tests/text_commit_noop.rs).
  - **OPEN — a fallback undo after a reload restores a flattened picture.**
    The saved undo steps keep pixels and a text list, no shapes and no layer
    stack, so when the op log can't serve the undo (more than one content
    layer, or a log broken before the save) the step comes back with its
    shapes baked into the pixels. Needs a saved-edit format change:
    **ADR-093 (proposed)** lays out the options. Pinned as `test.fixme`
    case 4 in e2e/text-placement-undo.spec.ts.
  - Multi-select's Align ▾ menu opens below the selection: with the selection
    near the bottom of the canvas it lands under the gallery strip, where it
    cannot be clicked.
  - An app build from before 10-23 reads a line-leader callout as a plain line
    and a pin (the leader does not follow there). Only matters with two app
    versions open on one photo; noted, not fixed.
  - ~~e2e/text-placement-undo.spec.ts case 2 and callout-leader.spec.ts fail
    on CI~~ **FIXED 10-31-2026.** Not the test: an undo then a quick redo on a
    callout's label pushed a no-op third step (the leader moved back to the
    undone label, then forward again), so the Ctrl+Z after the reload spent
    itself on that and changed nothing. The label follow paired the Text
    tool's list, a render behind the engine, with the engine's leader; it now
    reads both from the engine (`followLabels`, hooks/usePinSteps.test.ts).
    Reproduced 4 runs in 10 with Chrome's CPU slowed 8×; 0 in 20 after.
    callout-leader's Align ▾ (alone) had the same extra step on master, 3
    runs in 24 at 8×; 0 after the fix.
    Left open:
    - Both specs' `reloadAndResume` waits for `[aria-busy="true"]` to be
      gone, but that attribute only exists on the per-photo panels (Resize,
      Levels…). With Text, Pins or Shapes open nothing carries it, so the wait
      passes at once and does not hold the undo press back from a photo still
      loading. It was not the cause here (the press reached the engine every
      time); a real "loaded" signal is still missing.
    - A label move followed by an undo inside one engine round trip could
      still have its follow land after the undo. Not seen; noted.
    - Unexplained, 2 runs in 32 at 8× (one batch, after the fix; 0 in the
      24 since, 0 on master in 24): callout-leader's Align ▾ test reached
      the reload with a 6-op log instead of 10, and the Ctrl+Z after the
      reload fell back to the flattened picture (all shapes gone) — the
      ADR-093 hole. How the log got short is not known.
- [x] Drag latency (10-21): the 21 ms was AppShell re-rendering per move; a drag
  now writes the edit box through `lib/liveEditGeometry` (event → DOM ~6 ms,
  [write-up](benchmarks/README.md#where-the-drags-21-ms-goes)). The corner-radius
  dot followed on 10-22: it writes `liveEditGeometry` too and the panel takes the
  radius on release. `takeLiveEdit` folds the dot's radii into a commit, so Enter
  right after release keeps them (tested); Enter MID dot-drag takes the same path
  but is not tested on its own.
- [x] Annotation alignment and multi-select (Night 10-22). Shift-click with
  any annotation tool, Create › Select objects (click, marquee, drag), Ctrl+A,
  arrows, Esc; an "N selected" bar with Align ▾ (to the selection's bounds;
  one object keeps "to the canvas"), Distribute ▾ (equal gaps, 3+), Duplicate,
  Delete. Every action is one engine call and one undo step, before and after
  a reload (`src/annotation_group.rs`, e2e/annotation-multiselect.spec.ts).
  A callout picks and aligns as one box; a connector between picked boxes
  moves with them, one left behind re-routes in the same step. Left open:
  - Resizing a group (out of scope by plan).
  - Select objects has no panel of its own: it shows whichever Shapes panel
    was last open (it shares the Shapes tool and carries no mode).
  - ~~Shift-clicking a second shape while the first is open in the edit box
    does not add the open one~~ — fixed 10-23: both are picked and the edit
    box commits and closes.
  - ~~Reselect rows Shift-click exact objects~~ — fixed 10-23: a row adds the
    whole callout, as a canvas pick does; taking one out takes that part.
  - During a group drag only the outlines move; the objects jump on release
    (one engine move, by design — the drag stays out of React).
  - ~~Hit-testing for picks is by box~~ — fixed 10-23: shapes are hit by the
    engine's rule (lib/annotationHitTest), so an unfilled shape is picked by
    its outline ring, as a single-shape click.
- [x] Screenshot comparison (Night 10-23). Right-click a gallery photo →
  Compare with this, or the top bar's Compare with another photo…: the open
  photo (B) shows every changed pixel tinted, with Overlay, Side by side,
  Blink and Slider views, a Sensitivity slider, a "N changes" list that zooms
  to each, and Mark changes (a box and a numbered pin per change, pins after
  B's last, ONE undo step). The diff is `src/image_diff.rs` in the engine
  worker (2880×1800 in 19 ms, docs/benchmarks); annotations on either photo
  never count. e2e/screenshot-compare.spec.ts. Left open:
  - No scaling or auto-alignment: photos of different sizes compare their
    top-left overlap, and the Slider view stretches A over B's box.
  - A is compared from its stored ORIGINAL, so edits made to A since upload
    (a crop, a brush) are not part of the comparison.
  - The top bar has a separate button, not a Compare ▾ menu (no dropdown
    primitive in the repo; one is a new dependency).
  - Phone: out of scope (the phone does not load the engine).
- [ ] Human-test Smart Brush edge behavior. Keep the beta gate until a person
  checks high/low contrast edges, equal-luminance color edges, gaps, soft
  boundaries, image borders, zoom, fast strokes and undo. Automated kernel
  tests do not constitute human sign-off.

## OPEN — the editor's Vercel project lost every deployment overnight (10-14-2026)

At about 07:27 UTC on 10-14, `edit.imagehorse.app` returned 404 `DEPLOYMENT_NOT_FOUND`,
and the `image-horse` project had **0 deployments**. The production branch was still
`master`. Retention on the project reads previews 1 day, production 7 days, keep 10.
With no production deployment left, Vercel made the **first branch push** production:
`feat/oplog-tonal-presets` (#368, unmerged, op-log v13) went live at 07:43 UTC.

| Question | State |
|---|---|
| Why did every deployment go? | Unknown. It fits the retention setting, but that isn't proven. |
| Restore | A production deploy of `master` is Chris's call (auto mode refused it). |
| Users who edited on v13 | Master can't read a v13 log. They fall back to the working copy (image kept, that session's undo lost). |
| Guard | Any agent push to a branch can become production while the project is empty. |

Also: #368's "Deploy sentinel" job went green on a re-run only because production
was serving #368's own build. That green proves nothing about master.

## WIDENED 11-03-2026 (feat/stored-bytes-counter) — `storedBytes` undercounts past 2,000 rows per user (10-14-2026)

**Night 11-03: widen + migrate written, narrow owed.** `storage_usage` counter kept by
every edit/share add and remove path (`convex/storageUsage.ts`); the quota still
reads `storedBytes()`. Owed, in order: Chris runs `storageUsage:backfillStoredBytes`
(dry run, then `apply`) on dev, then prod; then a narrow PR switches the quota to the
counter and keeps a recount check. ADR-101.

**12-30-2026: narrow done.** Chris reported the backfill done, and the quota reads the counter
(`storageQuota.quotaUsage`). The recount check is the backfill's dry run. **Corrected the same night:** the
live editor's deployment, `brave-ant-608`, had neither the code nor the backfill until 11:27 pm ET
("the live editor's Convex deployment", above). Below is the entry as filed.

`convex/storageQuota.ts` reads at most `SUM_ROW_CAP = 2_000` `photo_edits` rows and
2,000 `shares` rows per user. Past that, extra rows count as 0 bytes and the quota
fails **open** (more storage than the cap). Nothing is deleted. It only changes a
decision for an account over 2,000 rows that is also near its cap: an average under
2.56 MiB per row on paid (5 GiB ÷ 2,000) or 51.2 KiB per row on free. The biggest
dev account has 32 edit rows and 2 share rows (10-14). It isn't #367's index swap. The fix is a per-user
stored-bytes counter kept by `save` / `remove` / `shares.create` / `shares.remove`,
plus a backfill (widen, migrate, narrow). Not urgent. `storageSweep` is safe: it
deletes only `if (apply && complete)` (`convex/storageSweep.ts:98`).

## SHIPPED v9.32 — Create AI Image reference uploads (10-18-2026)

#381 stores three indexed reference slots, protects running jobs and releases
reference ownership transactionally on terminal outcomes. Shared files survive
indexed checks; partial upload batches use guarded cleanup. #367 supplies the
indexed save-safety foundation. See [AI reference storage](10-AI-Reference-Storage.md).
Historical unrecorded orphans still need the separate sweep policy; its cron
remains disabled. Input/mask/output retention (row 203) is documented, not built. **Built 11-03-2026 (feat/ai-job-files-expire), off until Chris reads the dry run.**

## FIXED 11-25-2026 (`chore/parking-lot-1125`) — small leftovers from the 10-14 night (10-14-2026)

> **Fixed 11-25-2026:** `stillScreenPoints` moved into `e2e/annotation-benchmark-harness.ts` and is exported; smart-callout imports it. The other rows were already stale (preset arrows fixed in v9.31, the Diagnostics dialog no longer exists).

| Item | Where | Owner |
|---|---|---|
| Preset sliders ignore ←/→. Each arrow step is too small to reach the next value, so it snaps back. Shapes › Points stays at 5 after five ArrowRight presses. PageUp and the preset buttons work. Since #242 (09-26). | `app/src/components/ui/size-slider.tsx` (`posToValue` / `valueToPos`) | Felix |
| ~~No Ctrl+Y for redo; only Ctrl+Shift+Z is bound, and the shortcut sheet says so. Windows users may expect Ctrl+Y.~~ **FIXED 10-23-2026 (Night 10-23 §3): Ctrl+Y and Cmd+Y redo wherever Ctrl+Shift+Z does; inside a text field they stay the browser's. On the shortcut sheet and in 05-Keyboard-Shortcuts.md; e2e/redo-ctrl-y.spec.ts.** | `useKeyboardShortcuts.ts` (`isRedoY`) | Chris's call |
| ~~`smart-callout.spec.ts:176` ("…still does after a reload") flaked once under load: the pin landed at y 601, not 600, after a 200 px drag. 3 / 3 alone. Found 10-23-2026 during Night 10-23 §3; unrelated to Ctrl+Y~~ **FIXED 10-24-2026 (Night 10-24 §2): the drag's start was read while the Pins panel was still resizing the canvas; both ends now come from one still reading. 1/20 failed on master, 20/20 after (see the compare-leftovers entry above).** | `e2e/smart-callout.spec.ts:176`, pin drag rounding | Tara |
| `screenPoint` (e2e/annotation-benchmark-harness.ts) reads the canvas box once per call, so any spec that opens a tool panel and then reads a drag's start and end separately can carry the panel's resize into the drag, as smart-callout did (1 in 20). smart-callout now has a local `stillScreenPoints`; moving it into the harness for every drag spec is its own change. Found 10-24-2026, Night 10-24 §2 | `e2e/annotation-benchmark-harness.ts` | Tara |
| Compare above the default sensitivity still shows JPEG ghosts on bold saturated text: the blue-nav q82 pair reads 0 changes up to 60, then 2 at 70 and 7 at 80. Expected (the chroma limit scales with the tolerance), noted so a high-sensitivity report is not read as C13 coming back. Found 10-24-2026 | `src/image_diff.rs` | Silas |
| Diagnostics › Resources cuts off the Op Log, Document and Persisted values with "…" at the default dialog width | Diagnostics dialog | Lacey |
| ~~`select-refine-mask.spec.ts:75` looks for the engine once instead of retrying, so it fails under load~~ **FIXED 10-23-2026: the engine lookup polls (`expect.poll`, landed in 27cfe4df), and the spec now uses the shared `E2E_CPU_THROTTLE` switch instead of its own `IH_CPU_THROTTLE` copy. 80/80 at 4× CPU (`--repeat-each 20`, all four tests 20/20). The old one-shot lookup fails a 1.5 s slow boot that the poll waits out.** | `e2e/` | Tara |
| ~~`SubscriptionButton.test.tsx` hits its 5 s timeout in the full vitest run under load; it passes alone~~ **FIXED 10-23-2026: there was no slow await. Both tests are synchronous, and vitest 5 fails a sync test after the fact once it runs past 5 s. The first test was the slowest of all 2,049 (927 to 1,050 ms in the full run) because sonner injects a 97-rule stylesheet on import, and every role query after a DOM change ran jsdom's `getComputedStyle` through it. sonner is now mocked (nothing asserts a toast). Full suite 5/5 green, with that test at 634 to 833 ms. It is still the slowest test: Radix's scroll-lock stylesheet and accessible-name computation are most of what is left.** | `app/src/` | Tara |
| ~~IN REVIEW on `feat/adjustments-oplog-20261017`~~ **MERGED 10-19-2026 (#382, `cd1af16f`):** record all seven Adjustments settings with exact session resets. [ADR-091](adr/091-adjustments-record-absolute-sessions-in-oplog-v14.md) explains why cumulative `TonalStack` cannot represent them; label stays "Adjustments". | engine, after #368 | Silas |
| Captured 10-17 from production master d486fd4: real v13 TonalStack frame, base PNG, annotations and browser hash; included in the Adjustments branch with a compatibility test | `tests/fixtures/oplog/capture-harness.mjs` | Silas |
| ~~`docs/adr/INDEX.md`: #367 (089) and #368 (090) both append a row, so whichever merges second needs a one-line fix~~ **Done:** INDEX.md has one row each for 089 and 090 (checked 11-18-2026) | — | at merge |
| ~~`github/codeql-action` 4.38.3 (#359) was left out of #370. It edits a workflow file, and this machine's gh token has no `workflow` scope. Merge #359 as-is.~~ **MERGED 10-14-2026 (#359, `4beea4dd`).** | — | Chris |

## OPEN — work left in worktrees after the 10-13 cleanup (10-13-2026)

18 worktrees under `~/ai-repo` were removed on 10-13. The ones below were kept
because they hold work that isn't on master, and a remote has a copy of none of
it. Decide each one, then delete the worktree.

| Worktree | Branch | What's only here | Decide |
|---|---|---|---|
| `save-cache` | `perf/undo-snapshot-png-cache` | **Uncommitted** engine change: `Snapshot.png_cache` (a `OnceCell`) so an autosave stops re-encoding the whole undo history as PNG. Measured on 10-05: 1.5 s per step on a 12 MP photo, 4–5 s after eight Pins. `src/history.rs` +31/−24, `src/lib.rs` +1. Its base is old (#301); it must be rebased past #356, which also changes `Snapshot`. | Finish it as its own engine PR (rust-wasm-loop), or drop it |
| `night-1007` | `backup/ui-overlap-317-20261010` | Local backup of closed #317 (7 commits): resize stores the typed size, docked gallery tiles, pen hit-test on ink. 8 files still differ from master. | Check whether master got each fix some other way; then delete |
| `night-1007-net` | `backup/ui-overlap-319-20261010` | Local backup of closed #319 (5 commits): every e2e spec runs in CI, CSS-warnings gate. 4 files still differ from master. | Same check as above |
| `tonight-20261010` | `qc/tonight-20261010` | One local merge of #317 + #319, made for QC on 10-10. It contains no new work. | Delete once the two backups above are settled |

Open-PR worktrees (#316, #318, #348, #354, #355, #356) can go as soon as each PR is merged.

Also in the main checkout's root, untracked and not committed (repo is public):

| File | What it is | Decide |
|---|---|---|
| `zzzz-space-bunny-plan.md` | 10-02 handoff note for #289 (PageSpeed budget), 13 KB | Keep with #289 or trash |
| `edit-v97-boot.png` | 10-01 screenshot of the editor booting, 60 KB | Trash |

State on 10-13, after the cleanup and before the morning merges:

| Check | Result |
|---|---|
| Master on GitHub and Codeberg | `97304ccd` (v9.28), in sync |
| Live editor engine (sentinel) | Pass, 892,897 B |
| Marketing site | Up |
| Master CI | Red only on the weekly scheduled run (cargo audit + gitleaks, both parked) |

This entry rode in on a docs-only branch (#357), not a master commit, because
the git-routine gate treats every master commit as a release (README,
Change-summary and Trail must be staged).

## FIXED 10-14-2026 (#368, `a5553654`) — the tonal Presets op is still not recorded in the op log (10-13-2026)

#368 records a preset as `Op::TonalStack` at index 23 and bumps the format to **v13**,
not v12. v12 had already deployed with #356, so it can't take an append (ADR-090).

§4 of the 10-13 op-log night plan was skipped. #356 had already added one new op
variant (`SameGesture`, index 22) and bumped the format to v12. Tonal ops now start at index 23 (ADR-070,
as amended by #356). To avoid a second format bump, the Presets op should land in
the same release as #356.

## FIXED 10-14-2026 (#370, `929f21ee`) — the weekly scheduled gitleaks scan is red on a test fixture (10-13-2026)

**Checked 11-18-2026:** `.gitleaksignore` is on master, and the secret scan passed on the 11-16-2026 scheduled CI run.

#301 had already fixed the fixture; the finding lives in pushed commit `3564c39b`.
#370 adds a `.gitleaksignore` that skips that one fingerprint. A full-history
`workflow_dispatch` scan on #370 found 0 leaks (run 38530818024). It hasn't been run
locally, because gitleaks isn't installed (`sudo apt install gitleaks`).

Master's Monday scheduled CI run is red on two jobs. `cargo audit` is the known one
(parked 09-14, further down). The other is `Secret scan (gitleaks)`, red on the
last three scheduled runs (09-28, 10-05, 10-12): the scheduled scan walks history,
and `generic-api-key` matches the made-up Convex user id in
`app/src/lib/storageOrphans.test.ts:34` (added in v9.16, `3564c39b`). It isn't a
secret. Push and PR runs are green, so only the weekly run shows it. Fix with a
narrow allowlist entry for that one test path in `.gitleaks.toml`, plus the sk_
control matrix the file's header asks for. Don't widen the rule.

## FIXED 10-27-2026 (fix/tier-pending) — a signed-in user is "loggedIn" until the tier query lands (10-11-2026)

`useRealTier()` now returns `undefined` while `users.me` has not answered, and
the mode watcher (moved out of AppShell to `app/session/useUserMode.ts`) sets a
`tierPending` flag in useUIStore for that stretch, capped at 10 s. The mode is
still `loggedIn` meanwhile, so what each tier is ALLOWED is unchanged; the gates
just stop announcing it. GalleryCount shows a `line` skeleton the width of the
widest max (300 ms grace, no shift for a paid answer), the OCR upgrade note and
lock wait, an AI press says "Checking your plan", the layer button never says
"Layer limit reached", and a gallery add or duplicate that the lower cap would
trim waits for the answer (`decideGalleryCap`). Red-first in
`useUserMode.pending.test.tsx` (users.me 2 s late: "3 photos · 24 max" at
100 ms before, never after). Demo mode pinned in vitest and e2e.


Found surveying skeleton gaps for UI Night 16. `useRealTier()`
(`app/src/hooks/useStoreUser.ts`) returns `null` while `users.me` is in flight,
and `userModeForTier(null)` maps that to `loggedIn` (`app/AppShell.tsx`, the
mode watcher). So a paid user briefly sees the logged-in gallery limit (24
instead of 100) in "N photos · N max", and every other tier gate reads the
lower tier for the same beat. Not a UI-night fix: the honest version is a
"tier pending" user mode that the gates and the count can each read, which
touches AppShell and gating semantics. Once that exists, GalleryCount can
show a `Skeleton variant="line"` the width of a `TinyNumberBox` for the max.

## FIXED 10-23-2026 — `select-refine-mask` is load-sensitive too (10-07-2026)

All four tests 20/20 at 4× CPU (`E2E_CPU_THROTTLE=4 --repeat-each 20`), including "a Refine
slider previews on a copy". The engine lookup polls instead of reading once. See the 10-14 row.


Seen on #319's first full-directory CI run: "Add mask → Reveal selection" timed out waiting for the
Add mask button after `location.hash = "#/tool/layers"` (shard 2/2; passed on the run before).
Locally at 4× CPU (`E2E_CPU_THROTTLE=4`), 10 repeats: Add mask 10/10, but "a Refine slider
previews on a copy" failed 1/10. The spec was already in the old CI list, and nothing tonight
touched it. Same treatment as G1/fast-drags: find the clock it waits on and make it wait on state.

## FIXED 10-13-2026 (#356) — Enter in the first frame after a shape appears is dropped (10-07-2026)

The listener is now a `useLayoutEffect`, so it is bound before the pending
shape paints. Not "bind once at mount", the other candidate below: capture
listeners fire in registration order, and ShapeActionsOverlay's mid-drag
Escape (drop the connector, keep the edit) only works because it registers
after this one and stops it. `fast-drags-are-not-dropped` 20/20 at 4x CPU.


Found making `fast-drags-are-not-dropped` wait on state instead of a clock (Night 10-07 PR 3).
`useDrawingTools` binds its Enter/Escape/Delete listener in a `useEffect` keyed on `editState`. A
`useEffect` runs AFTER the paint, so for about a frame the drawn shape is visibly pending in the
overlay and Enter does nothing. Measured: 2 of 20 runs at 4× CPU pressed Enter inside that window
and the 30th shape never committed. A person is unlikely to hit it (Enter within ~16 ms of release),
a script or a fast keyboard user can. Candidate fix: bind the listener once, reading `editStateRef`
(it already does), or `useLayoutEffect`. Not done: no product change in a test-stability PR.

## FIXED in v9.27 (10-11-2026, UI Night 9) — gallery leftovers (10-06-2026)

Found while building the gallery skeleton region (`ui/night8-gallery-skeleton`).
All three are on master as well — checked against a master build — so none is
in that diff.

UI Nights 9–15 (10-09-2026) reproduced and addressed these on the review stack;
see [the run report](archive/UI_NIGHTS_09_15.md). They shipped in v9.27: Night 9 is `f648e0f9`, and `Thumb.tsx` uses the named `group/tile`.

| What | Where | Notes |
| --- | --- | --- |
| The docked vertical gallery's tiles OVERLAP with 12 photos at 1000×800 | `GalleryBar` vertical grid | Rows measure ~61 px for ~87 px tiles, so each row covers the one above. Same picture on a master build. |
| Hovering the gallery BAR shows every tile's Remove and Select buttons | `Thumb` uses `group-hover:`, and the bar's own wrapper is also `.group` (for its close button) | Tailwind's `group-hover` matches ANY `.group` ancestor. Needs a named group (`group/tile`). |
| `gallery-loading-state` G1 observation | `e2e/gallery-loading-state.spec.ts` | Addressed in draft #339: tile-scoped MutationObserver samples and readiness waits. This branch retains that version instead of #319's older driver polling. |

## FIXED 10-05-2026 — five main-suite e2e specs were red on master (10-05-2026)

Fixed on `fix/e2e-red-on-master`, and all five now run in CI. One was a real
regression: v9.14 (#297) filtered the Download dialog's plugin formats to the
layered ids, so a non-layered plugin format (the `.ihl` fixture) had no tile.
The other four were tests left behind by UI changes (the phone grid measured
the inert desktop layer, Refine became mode radios, #283 moved the Stabilizer
out of Advanced).


Found running the full main suite (104 tests) for v9.16. All five fail the same
way on master `c13e8622`, so they predate v9.16. The main suite is not in CI,
which is how they went unnoticed.

| Spec | Failure |
| --- | --- |
| `phone-grid-thumbs.spec.ts:67` | `.grid.grid-cols-3` matches 2 elements (strict mode) |
| `phone-grid-thumbs.spec.ts:108` | "the grid announces once" — 2 busy regions, expected 1 |
| `plugins.spec.ts:66` | click times out after the format appears in Download |
| `select-refine-mask.spec.ts:124` | Refine preview changes fewer pixels than the threshold (92,778 vs > 94,380) |
| `ui-night3-panels.spec.ts:110` | Eraser stabilizer summary element not found |

## OPEN — two tables whose files the app never deletes (09-25-2026)

Found while surveying file-owning tables for the test-account wipe
(`feat/retention-phase0`). Not fixed there; the wipe handles both for the test
account only.

| Table | What happens | Effect |
| --- | --- | --- |
| `images` | `images.remove` deletes the ROW and never `storageId`'s file | Any file an `images` row owned becomes an orphan on Remove. The table looks unused by the editor today (`aiJobs.ts` calls it "the unused `images` table"), so this may be zero bytes; measure before fixing. |
| `ai_jobs` | ~~Nothing ever deletes a job, so its input, mask and output frames stay forever~~ **IN PR 11-03-2026 (feat/ai-job-files-expire): `aiJobFiles.expire` deletes a finished job's files after 7 days and keeps the row; dry run by default, cron commented out until Chris reads a dry run. ADR-101.** | Every AI run keeps up to 3 files. A retention rule for jobs is owed (Phase 1). |

## OPEN — storage leaks the orphan sweep will mop up but does not fix (09-24-2026)

Found on `fix/orphan-storage-and-quota`, which adds the server-side sweep
(`convex/storageSweep.ts`, dry run by default, NOT scheduled) and the storage
quota. These are the holes that feed the sweep, left out of that diff:

| What | Where | Effect |
| --- | --- | --- |
| ~~The archive POST is raced against an 8 s `withTimeout` that rejects but never aborts the `fetch`~~ **FIXED 10-07-2026 (Night 10-07 PR 2): `lib/withTimeout` aborts the upload's `AbortController`; edit, AI and share uploads all use it. ⚠️ STILL OPEN, the other half: a size-scaled timeout. 108 of the 167 orphans were archives over 30 MiB, which cannot upload in 8 s on most links. They used to land as orphans; now they are cancelled. Either way a big photo never backs up. Chris's call.** | `app/src/hooks/useEditPersistence.ts` ~528 | The upload lands after the client gave up. `uploadedStorageId` is only set after `resp.json()`, so no discard runs, and the hash is never recorded, so the next save re-uploads the same bytes. Fits the data: 108 of 167 orphans are over 30 MiB (3 of 34 committed archives are); 82 orphans are byte-identical repeats. Fix: an `AbortController` on the upload, or a size-scaled timeout, or both. |
| `ai.dispatch` refusals strand the frames already uploaded | `convex/ai.ts` / `app/src/hooks/useAIJob.ts` ~119 | Tier or daily/monthly cap refusal in `startJob` happens after the input (and mask) PNGs landed. None measured yet (0 png orphans), but every refused AI click would make one. |
| The Replicate webhook stores the output, then commits it | `convex/http.ts` ~220 | If `completeJob` throws, or a duplicate webhook overwrites `outputStorageId`, the earlier output is orphaned. |
| `ai_jobs` rows and their frames are never deleted — **frames: IN PR 11-03-2026 (feat/ai-job-files-expire), 7 days after the job finishes; rows stay as usage history** | `convex/aiJobs.ts`, `convex/aiJobFiles.ts` | Grows forever; excluded from the storage quota on purpose because the user has no way to free it. |
| CI's Convex "typecheck" is vacuous | `.github/workflows/*.yml` `convex` job | `convex codegen` prints "No `tsc` binary found, so skipping typecheck" — `typescript` is an app-level dep, the root has none. Local stand-in: `pnpm -C app exec tsc --noEmit -p ../convex/tsconfig.json` (11 known `process` false positives). |
| Eight tables exist on brave-ant-608 that `schema.ts` does not declare | `authAccounts`, `authRateLimits`, `authRefreshTokens`, `authSessions`, `authVerificationCodes`, `authVerifiers`, `userProfiles`, `session_edits` | All empty and unwritten by any function; the sweep walks declared tables only. Harmless while empty. |

## FIXED 10-26-2026 (docs/parking-lot-tidy-1026) — three stale backend descriptions left after the dead-table removal (09-24-2026)

Found while deleting `projects`/`images`/`layers`/`annotations`/`history`
(branch `chore/delete-dead-backend`). Left out of that diff on purpose:

| What | Where | Effect |
| --- | --- | --- |
| "`crons.ts` — scheduled cleanup" | `convex/README.md` Functions list | `crons.ts` registers NO jobs. The line describes cleanup that does not exist (see the orphaned-storage finding). |
| Tables list lacks `sync_docs` and `share_views` | `convex/README.md` Tables section | README lists 7 of the 9 tables in `convex/schema.ts`. |
| Comment names a "Convex `images` row" as the future upload target | `app/src/components/StoragePane.tsx:6` | That table no longer exists. The pipeline it describes was never built; reword when it is designed. |

## FIXED 09-30-2026 — fast photo switching showed one photo while another was selected

Fixed on `fix/photo-switch-load-token`. Two causes, both needed (30 runs each of
e2e photo-switch-state §0.2 / §0.5 / §0.7):

| Build | Failures | Engine panics |
| --- | --- | --- |
| master | ~4 of 6 per test | yes |
| TypeScript fix only | 6 of 24 | yes |
| engine fix only | 11 of 30 | 0 |
| **both** | **0 of 30** | **0** |

1. **Engine panic.** Rebuilding a saved photo empties the layer stack
   (`begin_layer_restore`) across many worker messages; a UI poll landing in
   that window indexed `self.layers[self.active]` and panicked, poisoning the
   instance (black canvas, hung loads). 13 read-only getters now go through
   `active_layer()` and answer empty.
2. **Loads and saves interleaved.** Loads now run one at a time and skip when
   stale; the ownership marker moves inside the load; archive saves run in the
   same queue. The trace showed photo A's archive written with photo B's
   pixels — the marker still said A after B's load had finished.

Still open from the same work: stale engine handles reject with "engine
document replaced" as an UNHANDLED rejection (console noise, ~140 per 30 runs).

## OPEN — the retired Netlify site is still linked to the GitHub repo (09-27-2026)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: `features/hostMove/`, `lib/legacyHost.ts`, its test and the `<MovedNotice />` mount are removed. Still open: unlinking the repo in the Netlify UI and the env vars there (a person with the dashboard).

Netlify was retired on 09-27-2026 (see docs/12-Deploying.md, "Retiring Netlify").
Everything landed except one step: the site is still connected to
`chrislanejones/rust-wasm-photo-tool` on `master`.

| Field | Value |
|---|---|
| `build_settings.stop_builds` | `true` — no builds run, so **no PR checks** |
| `build_settings.cmd` | `""` — #56 closed |
| `build_settings.repo_url` | **still `https://github.com/chrislanejones/rust-wasm-photo-tool`** |
| Published deploy | the 301 to `edit.imagehorse.app` |

**Cosmetic while builds are stopped**, which is why it did not block the
retirement. It matters only if someone re-enables builds without noticing what
they are re-enabling.

The API will not clear it. Both of these return the site JSON with the link
untouched — no error, no change:

```
netlify api updateSite --data '{"site_id":"<id>","body":{"repo":null}}'
netlify api updateSite --data '{"site_id":"<id>","body":{"build_settings":{"repo_url":null,"provider":null,"repo_path":null}}}'
```

**Fix by hand:** Netlify UI → Project configuration → Build & deploy →
Continuous deployment → unlink the repository.

**Do NOT delete the site.** It serves the 301 that `app/src/lib/legacyHost.ts`
and the `MovedNotice` toast promised users. Deleting it frees
`rust-wasm-photo-tool.netlify.app` for anyone to claim and 404s every old link.

Two follow-ups that were deliberately left out of that session's diff:

- **`app/src/features/hostMove/` and `app/src/lib/legacyHost.ts` are now dead
  code.** Nothing serves the app on the legacy host any more, so `isLegacyHost`
  can never return true in production and the toast can never render. Removing
  them is a real deletion with its own tests (`legacyHost.test.ts`) and an
  `App.tsx` mount — a separate session.
- **The three env vars still on the Netlify site** — `REPLICATE_API_TOKEN`,
  `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_CONVEX_URL`. The first is a real secret
  sitting on a host nothing builds from. Confirm it is set on Vercel, then
  delete it there; rotating it is the safer call.

## FIXED 10-27-2026 (fix/batch-crop-full-res) — Batch › Crop (#267): two review findings (09-29-2026)

Both rows below are fixed; `e2e/batch-crop-full-res.spec.ts` was red on master for each, green after.

- **Row 1:** the engine exports `history_node()` (also on `capture_ui_state`): the identity of the live
  history state, carried through undo/redo, new for every new edit. `activeCrop` records the state the
  crop made and the state it was applied to, each with the document revision (a load or restore
  rebuilds history). Re-apply rewinds only when the live state IS the crop's, checks it landed on the
  pre-crop state, and puts the steps back if not. Otherwise it crops what is on screen. The preview
  frame uses the same test. Crop → undo → paint → re-apply now keeps the stroke and adds one Crop.
- **Row 2:** the non-active pass decodes the stored original at full resolution and reads out only the
  crop region (`decodeRegion`), one photo at a time, then writes the new original and sets
  `origWidth`/`origHeight` to it. Two 4000×3000 photos at 1:1 Keep come out 3000×3000 (were 1536×1536).
- **Still open, not part of either row:** see "Batch › Crop leftovers after the full-res fix (10-27-2026)".

CodeRabbit flagged both on #267; neither was fixed in the preview-frame work.

| # | Problem | Where |
| --- | --- | --- |
| 1 | **Re-apply knows the last crop only by undo COUNT.** Undo the crop, make one new edit, and the count matches again, so re-apply rewinds the new edit instead of the crop. Needs an op identity (op-log generation) rather than a count. | `CropBatchPanel.tsx` active pass, `activeCrop` in `useBatchCropStore` |
| 2 | **"Keep" width is not full resolution for non-active photos.** They are cropped from `makeWorkingCopy`, which caps at 2048px, so a 6000px photo comes out at most 2048 wide. `origWidth`/`origHeight` also still describe the pre-crop upload. | `CropBatchPanel.tsx` first pass |

## OPEN — Batch › Crop leftovers after the full-res fix (10-27-2026)

Found doing fix/batch-crop-full-res; not in its scope.

| # | Problem | Where |
| --- | --- | --- |
| 1 | **The open photo is still cropped at working resolution.** It lives in the engine as the ≤2048 working copy (every load goes through `makeWorkingCopy`), so 1:1 Keep on an open 4000×3000 photo gives 1536×1536 while the other photos now give 3000×3000. Fixing it means a full-resolution engine document or cropping the stored original beside the undo step; both are design calls. | `CropBatchPanel.tsx` active pass |
| 2 | **Re-apply's crop identity does not survive a photo switch.** Switching away and back rebuilds the engine history, so the recorded state can never match and re-apply crops what is on screen. The old count check happened to rewind correctly there (and wrongly after crop → undo → edit). Carrying identity across a reload would need it persisted with the edit, which is a storage change. | `activeCrop` in `useBatchCropStore` |
| 3 | `cropRgba` (`lib/batchCrop.ts`) has no caller left outside its own test. | `lib/batchCrop.ts` |

## OPEN — photos saved before v9.3 still have the Canvas frame baked in (09-28-2026)

v9.3 (#260) stops NEW saves from writing the Canvas border into a stored
original. It does not touch originals already written that way, and a
"Photo only" ZIP copies a stored original as it is — so a photo resized or
compressed on an older build keeps shipping its frame. Seen for real: three
ZIPs Chris downloaded at 5:19–5:30 pm on 09-28 (pre-v9.3), five JPEGs, each
with a near-white frame measured per side:

| Side lines | Frame line | Photo line |
| --- | --- | --- |
| mean brightness | **249–254** | 16–187 |
| spread along the line | **≤ 4.7** | 10–76 |

2–3px per side, sometimes only left/right. Cropping exactly those lines fixed
all five (re-measured 0 on every side).

**Options.** (a) Tell affected users to remove and re-add those photos from
their files — safe, manual. (b) A one-time repair that detects the frame with
the rule above and crops it from `originalKey`. That rewrites user data in
IndexedDB, so it goes through the `dexie-migration` skill with fixtures, and it
must be conservative: a photo whose real edge is a flat white line (a white
background, a scan) would pass the same test. `uploadKey`, where present, is
the untouched upload and gives the true aspect ratio to check against.

## FIXED in v9.20 (#322) — Resize's width field sizes the artboard, not the photo: ask for 800, get 790 (09-28-2026)

> The current `useResizeCompress` session hook already maps photo sizes through
> `lib/resizeTarget.documentSizeForPhoto`. Draft #317 keeps browser regressions
> for 256→200 and 1600→800; its older AppShell handlers and duplicate utility
> are omitted when rebasing onto the UI Nights stack.

Found user-testing v9.3 (#259/#260), and the same on master, so not a regression.
The width field shows the PHOTO's width (1600 for a 1600×1200 upload), but Apply
Resize scales the whole artboard — photo plus the 10px Canvas border each side —
to the number typed. Measured, 1600×1200 JPEG, width set to 800:

| Build | Stored photo |
| --- | --- |
| master (pre-#260) | 796×596, with a 3px white frame baked in |
| v9.3 | **790×590**, photo only |

A 256px PNG set to 200 stores 186×186. So the number a person types is not the
size they get, and the gap grows with the border. The fix is to scale by
typed ÷ photo width (not ÷ artboard width) — a one-line change in the resize
path, but it changes the output of every resize, so it wants its own PR and a
look at the Canvas Size panel, which may lean on the current behavior.

## FIXED 2026-10-02 — Auto Compress made an already-small JPEG heavier

Fixed on `fix/pagespeed-truth-and-panel-honesty`. A q60 JPEG of 32,950 B through
"Compress Image" came back at **36,621 B** (+11%) and stored `encodeQuality: 75`.

Three causes, all in the same twenty lines of `useAutoCompress.ts`:

1. **No floor.** The budget loop was `while blob.size > targetBytes` — it
   optimised for a CEILING and had no branch for "under budget but bigger than
   what you gave me". 36,621 is well under the 200 KB target, so the loop never
   ran a single pass and the first encode at q75 was taken unconditionally.
   Apply Resize already had this guard from #259; this is the same rule in the
   file that lacked it, and both numbers were already in scope.
2. **The wrong target.** 200 KB flat is not what the web cares about —
   Lighthouse measures bytes PER PIXEL. See the model fix below.
3. **`q = 0.7` on the dimension step**, so a photo that tripped the loop came
   back encoded at a HIGHER quality than the slider asked for. Which also made
   any size comparison unpredictable if the guard landed first.

The kept-original path reports the ORIGINAL's dimensions and a null quality
rather than the discarded encode's, because `autoCompressedPatch` writes those
onto the PhotoEntry and every later panel reads them as "the file on disk".

Still open from the same work: the signed badge does show a negative number, so
the growth was visible — but as `-11%` on a thumbnail, three seconds after a run
reported success.

## FIXED 10-05-2026 (#289 via #297, v9.14) — the PageSpeed model was not Lighthouse's model

> **FIXED 2026-10-02** on `fix/pagespeed-truth-and-panel-honesty`. Resolved
> while fixing the Auto Compress guard above, which is why the two were one
> session: the guard needs a correct target to be worth having.

`web_perf_metrics` scored **absolute bytes** against a fabricated log-normal
curve (`GOOD = 100 KB`, `MEDIAN = 500 KB`) and penalised anything wider than
1920 px. Lighthouse measures neither. From `ImageDelivery.js` in
`@paulirish/trace_engine` (backing the current `image-delivery-insight`, which
replaced `modern-image-formats`, `uses-optimized-images` and
`uses-responsive-images`):

```js
const TARGET_BYTES_PER_PIXEL_AVIF = 2 * 1 / 12;   // 0.1667 bytes/px
const bytesPerPixel = imageBytes / imageFilePixels;
if (bytesPerPixel > TARGET_BYTES_PER_PIXEL_AVIF) { /* flagged */ }
```

So the rule is **bytes ≤ pixels / 6**, and there is no 0–100 image score
anywhere in it. 1920 px is not in it either: "properly size images" is now a
comparison against DISPLAYED size corrected for DPR, which the panel
structurally cannot know.

The two models disagreed in BOTH directions, which is what made the old one
actively misleading rather than merely imprecise:

| Image | Bytes | B/px | Real verdict | Old score |
|---|---|---|---|---|
| 1600×1200 JPEG q60 | 32,950 | 0.017 | passes, 10× margin | ~90 |
| 6000×4000 JPEG | 10,000,000 | 0.417 | **fails** | ~50 |

Shipped: the score is now the budget USED as a percentage (`≤100` passes, above
says by how much), `lighthouse_score`/`erf`/`erfc` are deleted, Auto Compress
iterates toward `pixels / 6`, and the flat 200 KB is gone from the whole path.

**Still open, and it is the interesting half:** the label says "budget used",
not "Lighthouse score", because no such score exists. Chris may still want the
0–100 shape with the real rule feeding it — a product call, not a bug.

⚠️ **A consequence worth knowing before anyone proposes "just resize it
smaller":** halving the pixels halves the file AND halves the budget, so the
ratio does not move (pinned by `a_downscale_alone_does_not_improve_the_ratio`).
What fixes a dense photo is a lower quality or a next-gen format. The panel
taught the opposite for years.

## FIXED 10-06-2026 (#305, v9.18) — 116 · The oval is the piece of this still to build (09-30-2026)

Triangle, star points and rotation are built on #187 and renumbered to **op-log v9** (ADR-059, ADR-070). What is left here is the oval.

| | |
|---|---|
| **What** | A triangle, a star with a chosen number of points, an **oval**, and a rotation handle on every shape |
| **Built on #187** | Triangle (kind 10), star points 3 to 12, rotation on all six shapes, `OP_FORMAT_VERSION` 9 with `ShapeRotation` 19 and `ShapeStarPoints` 20 appended after `TextFont` 18 |
| **Not built** | The **oval**. Circle is a true circle (`drawPreview.ts` clamps to `Math.min(w, h)`; the engine's `draw_shape` kind 1 matches), so there is no free ellipse today and an oval is a new engine shape kind. It takes kind 11 on the #187 branch, after the triangle, so it cannot collide with it |
| **Decided** | Chris, 09-28: build the oval on the #187 branch, alongside the triangle |
| **Star point cap** | The Points slider stops at **12**. Chris asked for "as many points as you want"; a higher cap or a free number field is a one-line engine clamp plus the slider, still to decide |
| **Also stale** | `/in-the-works` still lists this under "Being built now" |

## OPEN — UI Night 3 leftovers: what the three tool panels surfaced outside themselves (09-25-2026)

Night 3 normalized Paint, Eraser and Crop and stopped at three. These are the
things it measured and did not touch, because each one reaches past those
panels or changes a color. Counts are JSX elements by TypeScript AST, not grep
lines.

| Item | Where | Why it waits |
|---|---|---|
| **Light-theme lit tiles fail AA text contrast: 2.24:1.** `ToolButton`'s active state is `text-theme-primary` on `bg-theme-primary/20`; on the light panel that is `#c98f3f` on its own 20% tint. Dark is 8.05:1. Every SELECT tile in the app (Crop's "Free", Stabilizer "Off", Shapes…) | ui/tool-button.tsx `activeCls` | A color change on every tile in both panels and dialogs, which Night 3's stop conditions forbid. The same `--accent` shortfall styles.css already calls "NOT fixed here". Night 5 (color), or a token decision |
| ~~**20 bare `<kbd>` in 6 files still ride the legacy element rule** (3px radius)~~ **DONE 10-06-2026 (UI Night 8): every one moved to `ui/kbd`, ReviewPanel's 2 too, and the `kbd {}` rule is deleted.**: ShortcutModal ×3, StatusBar ×1, ToolGrid ×1, LayerSettings ×6, PerspectiveSettings ×1, SelectSettings ×8 | those files; styles.css `kbd {}` | Mechanical move to `ui/kbd`, 1px radius change each. Delete the CSS rule with the last one |
| **`ToolButtonGroup`'s own `label` prop is a second spelling of `ControlRow`'s label slot**, 12 call sites in 7 files (RulersGridsPane, BatchSettings ×2, LayerSettings, ShapeSettings, TextSettings ×4, CreateAIImagePanel, NewActions ×2) | ui/tool-button-group.tsx | Same look (text-2xs muted, 8px gap), so moving them is pixel-safe; but it is 7 files outside tonight's three. Then the prop can go |
| **`FieldLabel` is `ControlRow` without the control**, info on the right instead of beside the label; 5 uses in 3 files | ui/field-label.tsx | Folding it changes where the lightbulb sits. A look decision |
| ~~**The color picker dialog's saved-palette swatches are still silent**~~ **ALREADY FIXED (found 10-13-2026, UI Night 20): a named radio group via `useRadioGroup`.** — `Swatch` takes a `radio` prop now, and only `ColorSwatchGrid` passes it | ColorPickerDialog.tsx:277 | Same fix as the grid; the dialog is not a tool panel |
| **`aria-valuetext` on sliders could not be verified by probe.** It is in the DOM (`aria-valuetext="20"` on a track at 75), but Chromium 153's CDP `valuetext` ignores `aria-valuetext` even on a pure `role="slider"` div (control case: reports `""`), so the probe cannot see it either way | ui/size-slider.tsx | One real screen-reader pass (NVDA or VoiceOver) settles it |
| **Paint's `erase` mode is still an orphan** (no tile, ORPHAN O-1) and was left on the old grammar on purpose | PaintSettings.tsx `case "erase"` | Reviving or deleting it is a product call, not a layout one |
| **Stroke Stabilizer now sits in a collapsed Advanced section** in Paint, Blur and both Eraser modes. Its closed summary says the level ("Stabilizer: Med"), so ON is never hidden | StabilizerRow.tsx `AdvancedStabilizer` | Chris to confirm this is where it belongs. If not, `defaultOpen` on `AdvancedSection` is the one-word revert |

## FIXED — every app build warns `Unexpected token Delim('*')` from a class in a COMMENT (09-24-2026)

> **The three comments were reworded before 10-07 (master builds clean). Night 10-07 PR 3 keeps it at zero:**
> `scripts/css-build-warnings.sh` fails CI's `web` job on any "warning while optimizing generated CSS";
> proven red by re-adding the class to a comment.

Found during the Select morning run (live tolerance). `pnpm run build` prints
"Found 1 warning while optimizing generated CSS" for `.z-\[var\(--z-\*\)\]
{ z-index: var(--z-*); }`. Tailwind scans text, and three comments spell the
rule out literally: `app/src/styles.css:42`, `app/src/lib/styles.ts:251`,
`app/src/components/ui/panel-close-button.tsx:38`. The generated rule is
invalid and applies to nothing, so it is noise, not a bug — but it is the one
warning in an otherwise clean build, and a real CSS warning would hide behind it.

**Fix:** reword the three comments (e.g. "`z-[var(--z-…)]`" or "a `--z-*`
token in a `z-[var(…)]` class") so no complete class string appears, then
confirm the build prints no CSS warning. Same shape as the guardrails
comment-counted-as-code trap in CLAUDE.md.
## FIXED 11-25-2026 (`chore/parking-lot-1125`) — two loose ends from the v8.96 three.js graphics (09-24-2026)

> **Fixed 11-25-2026:** `CubeLetters.tsx`'s dynamic import has a `.catch` that falls back to the static letters. The "three 0.165" comment was already gone.

Found while ADR-067 was drafted, left out of the release on purpose:

| What | Where | Effect |
| --- | --- | --- |
| The cubes' dynamic `import()` has no `.catch` | `marketing/src/components/CubeLetters.tsx` | If the chunk fails to load, the label says "Starting…" forever instead of "No GPU context". Fix: catch and set the `none` backend. |
| A comment names three 0.165's `Color.setStyle` | `marketing/src/posts/engine-in-a-worker.figures.tsx:35` | three is 0.170 now. Check whether 0.170 parses `oklch()`; update or drop the comment. |

Also owed: one look at the WEBGPU cubes in a real Chrome on a real GPU. Headless
Chromium draws WebGPU canvases blank white even for a bare three.js control, so
only the WebGL 2 path is verified.

## RESOLVED — second blog post duplicates the WebGL scene runtime verbatim (09-22-2026)

> **Done 09-28-2026, on `feat/blog-entropy-post`**, when the third post — "We
> spent a month taking the file apart" — arrived as exactly the trigger below:
> a third copy. `SceneKit`/`stream`/`fade`/`orbit`/`createScene` are one module
> (`marketing/src/posts/scene/kit.ts`), the React frame is one
> (`scene/figure.tsx`, bound per post with `sceneFigure(() => import(...))`),
> the `.scene` CSS is one (`scene/scene.css`), and the three.js subset is one
> (`scene/three.ts`). Each post keeps only its builders. The three copies had
> drifted by comments, one optional `stream()` size and a `lookY` default —
> nothing a reader could see. Proven so: 28 reduced-motion stills of all three
> posts, header and every figure, at 1200 and 320 px, 0 pixels different from
> the pre-refactor build. Scene code across the three posts 48,477 B → 35,992 B.

Found while building `offline-by-construction.scenes.ts` (the "hotel Wi-Fi"
post). It needed the same `SceneKit` class, `stream()`/`fade()` helpers, and
the whole `createScene()` render loop that `engine-in-a-worker.scenes.ts`
already has — ~350 lines, copied rather than shared, matching that file's own
stated convention (each post's scene runtime is self-contained so its chunk
loads only on that page). Same story for the `.scene`/`.scene__*` CSS block in
`offline-by-construction.figures.css`, copied byte-for-byte from
`engine-in-a-worker.figures.css`.

**Left alone deliberately.** With one prior post there was no established
sharing pattern to follow, and extracting one now would mean editing the
already-shipped post's files inside a session whose target was the new post —
exactly what hard rule 4 says not to do.

**Do it when** a third post needs a WebGL scene. Two identical copies is the
established (if regrettable) convention here; a third copy is the signal to
lift `SceneKit`/`stream`/`fade`/`createScene` into one shared module both
posts' `figures.tsx` import, and the `.scene`/`.scene__*` CSS into one file
both posts' bodies import instead of duplicating.

## FIXED 09-25-2026 (#230, UI Night 2; `mode` required since #286) — `ToggleButtonGroup` never says which button is on to a screen reader (09-22-2026)

Found while adding the Sync switch on `feat/sync-settings-pane`. The group's
buttons carry no `aria-pressed`, so a screen reader hears "Sync on, button" and
"Sync off, button" with nothing to say which one is lit. The lit state is
visual only (the filled pill). Same for every caller of the component: the
Security pane's online-features switch, EXIF keep/strip, Appearance's theme and
motion, General's reopen-last-session.

Measured in the browser: `aria-pressed` is `null` on both Sync buttons, lit or
not. `ToolButtonOption.active` already solved this for `ToolButtonGroup`
(ADR-056: emit `aria-pressed` only for tiles that opt in), so the fix is
probably the same one-line pattern here. It touches every pane, so it wants its
own PR and a screen-reader check, not a ride-along.

## CLOSED 10-27-2026 — NOT REPRODUCED: Alt+E export sometimes produces no download; `pasted-export-name.spec.ts` flakes on master too (09-22-2026)

Night 10-27 (`fix/alt-e-download-revoke`) measured it first, on the unchanged
v9.39 tree (`0b627bb9`), production build, chromium, one worker:

| Run | Throttle | Before (immediate revoke) | After (revoke 40 s later) |
|---|---|---|---|
| Raw flow: paste → canvas → 1 s → Alt+E | 1× CPU | 0 misses of 30 | 0 misses of 30 |
| Raw flow | 4× CPU | 0 misses of 30 | 0 misses of 30 |
| `pasted-export-name.spec.ts --repeat-each 20` | 1× CPU | 60 of 60 passed | 60 of 60 passed |

The "Failed to load Clerk" page error that every 09-22 miss coincided with did
not occur in any run today (0 page errors in 120 raw-flow runs), so whatever
caused the miss went with the harness condition, not with a code change. The
revoke was NOT shown to be the cause and this is not marked FIXED. Every
download in the app now revokes its object URL 40 s after the click
(`lib/revokeObjectUrlLater.ts`, FileSaver.js's delay) as a defensive change for
engines the harness never runs. Reopen if a miss comes back, and record the page
errors of the run that missed.

Original note (09-22-2026, kept for the reasoning):

Measured while verifying `refactor/ssot-ui-cleanup`. Alternating runs of the spec
against the master build and the branch build, same machine and hour:

| Build | Spec runs | Tests failed | Replays of the raw flow (paste → 1 s → Alt+E) |
|---|---|---|---|
| master `6b59460e` | 4 | **1 of 12** | 1 miss of 10 |
| branch | 4 | **1 of 12** | 1 miss of 10; cold starts 8/8 on both |

The failing test is whichever one hits it: `waitForEvent("download")` times out
after Alt+E. Every miss in the replays coincided with the harness's "Failed to
load Clerk" page error, but some runs had that error and still downloaded.

Unverified suspect: `useCanvasActions.handleExport` calls `a.click()` and then
`URL.revokeObjectURL(url)` on the very next line. Chrome starts a download
asynchronously, so revoking synchronously can race it. The usual fix is to
revoke on a later tick (`setTimeout(() => URL.revokeObjectURL(url), 0)` or
after a short delay). Reproduce the miss rate first, then change one line and
re-measure. Isolate the fix before explaining it.

## CLOSED 10-06-2026 — NOT REPRODUCED: the Stamp panel's preset highlight does not survive a sub-mode switch

UI Night 8 reproduced it first, as asked, in the production build: pick
[APPROVED], switch Create › Clone Stamp, back to Create › Stamps — nothing is
lit. The same through Create › Emoji. The header switch remounts the panel, so
the local highlight goes with it. Pinned by `e2e/ui-night8-finish.spec.ts`
("§4 Stamp"), which reads the lit tile's solid border. The dead
`onModeChange`/`showModeRow` surface below is still dead; deleting it is a
separate cleanup.

Original note (09-22-2026, kept for the reasoning):

Found while deleting dead code on `refactor/ssot-ui-cleanup`, NOT reproduced.
`StampSettings`' `handleModeChange` clears the highlighted preset
(`setSelectedStampId(null)`) because "sub-mode teardown clears the armed stamp
(useStampTeardown), so the panel's own selection highlight must not survive the
switch either". But it only runs from `ToolModeToggle`'s `onModeChange`, which
fires only from the in-panel icon row behind `showModeRow` — and nothing has
passed `showModeRow` since the row moved to `SubtoolRow` (the new-ui-toolbar arc). The panel is
not keyed on the mode, so nothing remounts it either. Expected symptom: pick a
red stamp, switch Stamps › Clone › Stamps in the header, and the tile is still
lit while clicks no longer place it.

Paint and Shapes route through the same dead prop; their handlers only mirror
state the store already holds, so they are harmless. Reproduce first; the fix
is probably an effect on `activeMode` in StampSettings, after which the whole
`onModeChange`/`showModeRow`/`columns`/`disabled` surface of ToolModeToggle can
be deleted (the shim note there asks for exactly that).

## OPEN — app SSOT leftovers that change pixels or need a call (09-22-2026)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the stale `#6366f1` and `#b6764e` fallbacks in `styles.css` (both tokens are always defined) and "colour-utility" in the inert-class audit and `docs/06.2-UI-Inventory.md`. Still open: everything here that changes pixels or an API.

From the fallow + style/UI survey on `refactor/ssot-ui-cleanup`. That branch did
the pixel-identical consolidations (see its three commits); these either change
how something looks or need a decision:

| Item | Where | Why it waits |
|---|---|---|
| ~~`--primary` = `--accent` and `--ring` = `--border-active` in both themes~~ | styles.css | **DECIDED 09-22-2026 (Chris): keep them separate.** An accent picker may need them to differ |
| `--focus-ring` = `--text-primary` in both themes | styles.css | "neutral ink" focus may be meant to track text, or not |
| Modal surfaces use `rounded-2xl` (4) and `rounded-xl` (3) | AppShell, ResumeContent, UploadDialog, MobileShell vs ShareViewer, SubscriptionButton, dialog.tsx | Picking one changes the other three/four |
| ~~Plain inputs with NO focus ring (`inputCls`)~~ | BatchSettings:788, AIRenamePanel:213, SuperUserPane:110/119 | **MEASURED FALSE 09-24-2026 (UI Night 2).** They have the house ring: keyboard focus on Batch › Rename paints `outline: dashed 2px` in `--focus-ring`, from the unlayered global `input:focus-visible` rule in styles.css, and no scoped rule removes it (only `input[type=range]` opts out). AI Rename's `inputCls` is the same string byte for byte. Pinned by `e2e/ui-night2-controls.spec.ts`. Adopting FIELD_NUMERIC is now purely a look decision (Night 5), not an a11y fix |
| ~~Two hand-built modals: own Escape handler, no focus trap~~ **ALREADY FIXED (found 10-13-2026, UI Night 20): UploadDialog is on `ui/dialog` (Night 5) and the restore confirm is `ConfirmDialog`.** | UploadDialog.tsx:58, SubscriptionButton restore confirm | Moving to ui/dialog is an a11y fix with a visible radius/header change |
| ToggleButtonGroup: 9 of 11 callers are single-select and compute `active` by hand; `icon` is required, so GeneralPane passes placeholder icons with `noIcons` | GeneralPane, SecurityPane, AppearancePane, LayersCanvasPane, SuperUserPane | Needs a `value`/`onChange` mode + optional icon — API change |
| ~~**Only 2 of 43 segmented-control call sites expose selection state; 38 are silent and should not be**~~ **RESOLVED 09-24-2026 (UI Night 2):** 36 SELECT sites are named radio groups, 4 TOGGLE sites carry `aria-pressed` (2 already did; TopBar and ReviewPanel are new), 3 ACTION rows stay silent, see docs/06.1-UI-Consistency.md §7. The `value`/`onChange` API row above still stands. (3 more are action rows, where silence is right). `ToggleButtonGroup` emits no `aria-pressed`/`aria-checked` ever (14 sites); `ToolButtonGroup` emits it only for tiles carrying their own `active` — deliberately, so a plain action is never announced "not pressed" — which leaves its SELECT mode silent (24 of its 29 sites). `ToolModeToggle` passes `value=`, so it inherits the silence. The tree holds 12 real `aria-pressed` attributes. Measured 09-23-2026 | ui/toggle-button-group.tsx, ui/tool-button-group.tsx:108; Sync switch (v8.85) and privacy switch (v8.89) both on the first | WCAG 2.1 AA, not tidiness. Coupled to the `value`/`onChange` API change above; upstream of both sits "should the settings pairs be `ui/switch` at all?". `radio-cards` and `segmented-tabs` already do it right and are the two least-used primitives. See docs/06.2-UI-Inventory.md Findings 1–2 |
| **RATCHETED 09-29-2026 (UI Night 7): `ui-raw-button` baseline 37 in 28 files** (grew 34 → 37 in Night 6: `GalleryThumbMark` ×2, `StatusBar` ×1). Paying it down is still open. Original row: **Raw `<button>` baseline for Night 7's ratchet: 35 outside `components/ui/`, in 27 files** (**34 in 26 after Night 3**: `SizeSlider:97`'s preset buttons moved into `ui/preset-row`) (JSX elements counted by AST, not grep lines; was 37 in 27 files before Night 2 converted GalleryBar's two strip-scroll arrows to `Button size="tiny"`, the only two that matched a variant with zero visual change). Measured 09-24-2026 | app/src | **The primitives cannot absorb the rest without new `Button` variants**, and Night 2 added none (a variant is a design decision, not a one-off prop). By what each one needs: **ghost** small text action, 6 (DiagnosticLogOverlay:90, FeatureFlagsPanel:65, ResourceMonitor:198, PerspectiveActionBar:135, TextSettings:449, BatchSettings:656) · **link**, 2 (OnlineFeaturesOffNotice:17, TransformCropSettings:306) · **accent CTA**, 1 (ResumeContent:54) · **brand CTA on raw palette colors**, 3 (SubscriptionButton:414 `bg-zinc-800`, :428 and TextSettings:424 `bg-purple-600`; R4 violations guardrails cannot see, it counts hex) · **secondary large** (text-sm / font-medium / text-secondary), 3 (ResumeContent:61, DevTestsPane:22, StoragePane:103) · **small ghost icon**, 3 (ImageMetaPanel:66/121, CreateAIImagePanel:242) · **pill toggle** with a solid-primary on state, 3 (DimensionFields:71, NewActions:478, BatchSettings:819) · **small bordered**, 1 (ResourceMonitor:129). Bespoke and correctly not a `Button`, 13: swatch "+" circles (ColorPickerDialog:293, ColorSwatchGrid:72), SizeSlider:97 presets, info triggers that want `ui/info-tooltip` (AIUsagePane:111, GalleryCount:47), canvas/thumbnail overlays (DuplicatePadOverlay:112, GridThumbnails:130, MobileShell:67, GalleryBar:268/278), the Settings category rail (SubscriptionButton:296), HistogramView:271, StampSettings:189 |
| ~~**Two more silent exclusive choices, outside Night 1's 43**~~ **DONE 10-13-2026 (UI Night 20): HistogramView is a named radio group; the Settings rail was already `SegmentedTabs`.**: HistogramView's RGB / Luma pair (raw buttons, inline styles, `mode === m`, no state exposed) and the Settings category rail (the current tab has no `aria-current` or `aria-selected`). Found 09-24-2026 during the raw-button census | features/canvas/HistogramView.tsx:271, components/SubscriptionButton.tsx:296 | HistogramView is a canvas panel (Night 3). The rail is a tab list or a nav with `aria-current`, a decision about the Settings dialog's structure |
| **`ToggleButtonGroup`'s pill buttons compute `outline: dashed 3px`, offset 0, on keyboard focus**, where the global `button:focus-visible` rule says 2px, offset 2px. Same before and after Night 2 (measured on both builds); no matched stylesheet rule sets 3px, so it comes from somewhere the CSS-rule inspector does not show (framer-motion `motion.button` is the suspect) | ui/toggle-button-group.tsx | Harmless (still visible, still the focus color) but it is two focus-ring geometries in one app. Find the source before Night 5 touches focus |
| **FROZEN 09-29-2026 (UI Night 7): `ui-radius` baseline 52** (26 bare `rounded`, 15 `rounded-xl`, 6 `rounded-2xl`, 2 `rounded-[inherit]`, 3 directional) — it can no longer grow; the sweep itself still changes pixels and stays parked. Original row: **`rounded` (60 uses) and `rounded-xl` (18) resolve to Tailwind defaults, not house tokens** — and `rounded` duplicates `rounded-sm`'s 4px by a different route. 78 of 221 radius uses bypass `--radius*` with nothing noticing | app/src, everywhere | A sweep changes pixels in 75 files. Wider than the `rounded-2xl`/`rounded-xl` modal row above, which it subsumes. See docs/06.1-UI-Consistency.md §2 |
| **`scripts/inert-class-audit.mjs` prints "colour-utility candidates"** — British spelling in tool output, against the house rule. Found 09-23-2026 while writing docs/06.2-UI-Inventory.md, which quotes that line verbatim | scripts/inert-class-audit.mjs | One word. Deferred off the Night 1 docs branch because it is a script change, not a docs one — and fixing it desyncs the verbatim quote in UI_INVENTORY §1, so the two move together |
| ~~**Three of the six `raw-colors` file exclusions in `guardrails.sh` hide zero violations**~~ **RESOLVED 09-29-2026 (UI Night 7):** dropped, count still 22. (CanvasArea, PenOverlay, colors.ts). All three files exist; the arithmetic closes (22 + 7 + 2 + 1 = 32 measured with no exclusions) | scripts/guardrails.sh:90-93 | Two-line deletion that does not move the count, but it is the blocking CI gate and a docs branch should not touch it. Also: `rust-panics` is at 46 vs baseline 47, `librs-lines` 4763 vs 4808 — two free tightenings. See docs/06.3-UI-Exceptions.md |
| Rail `ToolButton` and `SubtoolButton` are near-copies | features/tools/ToolButton.tsx, SubtoolRow.tsx | One `level` prop; the rail is core, wants eyes |
| RadioCards and Switch are single-use | AppShell:2954, NewActions:698 | Folding either in drops a visual (checkbox square / track) |
| GalleryCount hand-builds InfoTooltip's lightbulb button | GalleryCount.tsx:45 | Needs side + content-class + aria props on InfoTooltip for one caller |
| The rename form (Start # / Pad / preview) is copied | AIRenamePanel:280 vs BatchSettings:845 | Its own component; the two copies have drifted slightly |
| Label/value row x3, progress bar x4 | ImageMetaPanel, SuperUserPane, StoragePane / ResourceMonitor, AIUsagePane, ResizeSettings | New primitives, small visual unification |
| PenOverlay hardcodes `#fcdfc2` (the DARK accent) — wrong in light theme; `#5af` vs Lasso `#4d9bff` are two selection blues | PenOverlay:694, LassoOverlay | Visible fix; needs a selection-color token |
| The orange "grid selection" color is written 4x with no token; a `bg-black/40` scrim skips DIALOG_OVERLAY | AppShell:2684/3269/3359, GridThumbnails:128/146, CanvasArea | Token + scrim change |
| ~8 uppercase mono labels with 3 different trackings | various | `.label-caps` was the fix once and is deleted now (unused); a new one restyles them |
| 16 inline numeric `zIndex` values off the z ladder (guardrails only counts classes) | CanvasArea 40-52, overlays 20-29 | Mapping to `var(--z-*)` may reorder stacking |
| Stale `var()` fallbacks that no longer match the tokens | `var(--accent, #6366f1)` x4, `var(--color-theme-accent, #b6764e)` x3 | Harmless today, misleading |
| `--shadow-sm/md/lg` in `:root` share Tailwind's theme namespace, apparently unread | styles.css:28-30 | Could not prove them dead overnight |
| Duplicate exports in the Dexie layer | originalsAdapter vs originalsStore (`getOriginal`, `deleteOriginal`), db.ts vs adapter (`putOriginal`) | IndexedDB — dexie-migration skill territory |

## OPEN — ~14 KB of the wasm is ttf-parser variable-font code (09-22-2026)

Twiggy on a name-keeping build of master `6b59460e` (same code, `wasm-opt -O -g`):
ttf_parser is 87,213 B, and the variable-font half of it — `gvar` outlines,
`parse_variation_data`, `ItemVariationStore` — is roughly 14 KB. `ab_glyph = "0.2"`
pulls it in through its default `variable-fonts` feature. If every face the
engine loads is static (no `fvar` table), `ab_glyph = { version = "0.2",
default-features = false, features = ["std"] }` should drop it. Check the fonts
first, then the rust-wasm-loop gates and a text pixel diff. The same run found
only 240 B of genuinely unreachable wasm, so this is the one real lead.

## OPEN — the home page's mobile LCP is bimodal: a ~2 s element render delay in some runs (09-21-2026)

Observation from the speed work on `feat/marketing-speed-contact`. No cause
found. Lighthouse 12, mobile preset, `/`, three sets of runs:

| Build | Runs | Runs with element render delay ≥ 1.2 s | Their LCP | The other runs' LCP |
|---|---|---|---|---|
| Baseline (master) | 6 | **5** | 5.5–6.7 s (all six) | — |
| Speed branch | 5 | **2** | 4.9 s and 5.3 s | 2.1–2.3 s (render delay 29–64 ms) |
| Live imagehorse.app | 3 | **1** | 6.8 s | 3.2–3.3 s |

The delay is the last LCP phase: the image has finished loading and the paint
waits. The branch made the fast mode the common one (3 of 5) and made the slow
mode faster than the baseline's normal, but did not remove it.

Not tested, and only a guess at where to look: the image and the entry script
are requested together, so whichever finishes first may decide whether hydration
runs before the hero paints. One cheap experiment is to start hydration after
the first `requestAnimationFrame` and compare a dozen runs each way. It defers
interactivity by a frame or two, which is why it was not folded into the speed
PR unasked.

## OPEN — marketing design-audit leftovers (09-21-2026)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: ⌘K has an About entry. Still open: the style choices.

From the token/consistency audit run on `feat/marketing-speed-contact`. That
branch fixed the safe items (one tier filter, one `.coda`, one "latest" pill,
radius/type/motion tokens, focus-ring radius, the mobile sheet's CTA, Pricing's
phone header, two dead selectors). These change how something looks, or need
a decision, so they wait:

| Item | Where | Why it waits |
|---|---|---|
| "Selected" is drawn three ways: inset bar (`.seg`), accent border (Trail month tiles), border + tint + ring (home tool tiles) | styles.css `.seg[aria-pressed]`, `.month`, `.buttonset__btn` | Picking one changes two of the three |
| The small uppercase label is written ~10 times with 0.08 / 0.1 / 0.12em tracking and mono or Geist | `.spec thead th`, `.stack__label`, `.cmdk__group`, `.foot-stmt__head`, … | One `.label` class + `--tracking-label` token; visible where the tracking differs |
| Text links are styled 7 ways (underline vs bottom border, 3px / 0.14em / 0.2em offsets) | `.person__links a`, `.foot-stmt__links a`, `.notfound__links a`, `.postcard__title a`, … | One link style is a visible change |
| Features and Trail Log end with no closing block (`.close` or `.coda`) | pages/Features.tsx, pages/Trail.tsx | Needs copy |
| Blog shows date then version; Trail shows version then date, in the same meta column | `.postcard__meta`, `.release__meta` | Pick an order |
| Top-level `.tbl` and stack `.node` cards use `--radius-sm`, other top-level cards `--radius-md` | styles.css | Visible |
| `theme-color` is `#1b1210`; `--color-paper` is `#0d0504` (converted, verified) | marketing/index.html | May be deliberate: it tints the phone's address bar to match the hero's glow |
| WebGPU cubes and the Canvas 2D fallback paint different oranges: the shader's "linear sRGB" accent is the sRGB value, not the linear one | components/CubeLetters.tsx WGSL `fs` | Changes the effect's color; the 2D path also hardcodes three oklch values |
| Mobile sheet sits at `--space-md + 60px`; the pill measures 62px | `.nav-sheet` inset | A 2px move, wants a `--nav-height` token |
| Inline code is 0.9em, 0.95em or 0.85em depending on the block | `.mono`, `.tbl__key`, `.tbl__idx`, `code` | One `--text-code` token |
| The ⌘K palette's "Pages" group has no About entry | components/CommandPalette.tsx `ITEMS` | Hand-written list; Contact was added, About never was |
## OPEN — a ratchet that IMPROVED and was never locked in is silent drift (09-20-2026)

Found while lowering `rust-panics` 47 → 46 and `librs-lines` 4808 → 4732. Both
counts came down in ONE commit, #131 (`2d188420`, "fonts arrive at runtime"),
and ADR-058 records the lowering as part of that change — but the commit
touches **zero lines of `scripts/guardrails.sh`**. The branch carried the new
baselines; the merge did not. Measured in a clean clone:

| Commit | `rust-panics` | `src/lib.rs` |
| --- | --- | --- |
| `6a3de6be` (before #131) | 47 | 4808 |
| `2d188420` (#131) | **46** | **4732** |
| `5bd73cce` (v8.80) | 46 | 4732 |

For three releases the script printed `IMPROVED … lower the baseline` on every
run and nothing acted on it, so 46 panics and 76 lines of `lib.rs` could have
come back for free. **`IMPROVED` is an advisory line inside a blocking job** —
the one output here that asks for work and cannot enforce it, which is the
shape this script exists to argue against.

Worth considering, NOT decided: make `IMPROVED` fail on a **pull request** that
edits the counted files, so a lowering has to land with the change that earned
it. Two reasons it is not obvious. Two branches can legitimately be below the
baseline at once (the 4798 → 4808 note in the script is exactly that case), and
a PR that merely merges master would go red through no fault of its own. Cheaper
first step: make the release checklist read the last run's `IMPROVED` lines.

Related but separate: this is the same family as the op-log version collision —
two branches moving one counter independently, where only the merge order
decides which value survives.

## FIXED 10-07-2026 (Night 10-07 PR 3) — the guardrails table in docs/11-CI.md has drifted from the script (09-20-2026)

> **Deleted, not regenerated:** docs/11-CI.md now points at `./scripts/guardrails.sh`, which prints every
> check with its baseline. A second copy of the numbers is what drifted.

Noticed while checking whether any doc repeated the false "runs in CI" skip
message. It does not — the three matched-pair checks are not documented at all
— but the table that IS there is stale on almost every row:

| Row | docs/11-CI.md says | `scripts/guardrails.sh` actually has |
| --- | --- | --- |
| Raw colors | 26 | 22 |
| Off-scale type | 9 | 8 |
| Rust panics / unsafe | 67 | 46 |
| a11y `role="button"` | 5 | 4 |
| How many checks | "six" / "only one of the six" | eleven — 8 counted + 3 matched pairs |

Nothing here is wrong in a way that breaks a build; a reader just learns the
wrong numbers, and the three co-change checks are invisible to anyone who has
not read the script. Left out of this session's diff on purpose (hard rule 4) —
and docs are Dara's, not a CI change. The right fix is probably to stop
hand-copying baselines into prose at all and have the doc point at the script,
since a number duplicated in two files drifts by default.

## CLOSED 10-07-2026 — NOT REPRODUCED as a stuck value: "Photo:" in the status bar read the DOCUMENT size after Resume editing (2026-09-18)

> **Night 10-07 (#317):** 4/4 runs (6000×4000 PNG → 2048×1365, reload → Resume, with and without
> an edit) settle on `Photo: 2048×1365` within 750 ms. One run showed `2068×1385` for under 750 ms
> first: the documented "fall back to the document until the engine answers" flash, not a stuck
> value. The 09-27 `usePhotoBounds` revision fix (a photo LOAD now re-asks) is the likely closer.

Seen once, while smoke-testing the undo readout (feat/statusbar-quiet), not
investigated. Production build, demo mode, a 6000×4000 PNG (the demo downscale
made it 2048×1365 inside a 2068×1385 artboard):

| Moment | Status bar showed |
|---|---|
| Right after import | `Photo: 2048×1365` (the photo — correct, #81) |
| After reload → **Resume editing** | `Photo: 2068×1385` (the document) |

2068×1385 is the photo plus 2 × the 10 px padding, which is exactly what #81
fixed. Observation only; no cause guessed. First check whether it corrects
itself after the next edit.

## FIXED 11-25-2026 (`chore/parking-lot-1125`) — a trailing-slash URL hydrates with the 404 head (09-18-2026)

> **Fixed 11-25-2026:** `useHead()` strips one trailing slash before both lookups, so `/pricing/` gets the pricing head, not the 404 one.

Found while checking the worker post's header banner (branch
`feat/blog-worker-topper`) against a local static server that redirects
directories to a trailing slash.

`useHead()` in `marketing/src/useHead.ts` matches the path exactly.
`routeFor("/pricing/")` misses, and `postOnPath("/blog/engine-in-a-worker/")`
rejects the slug because it contains a `/`. So the hook falls through to
`applyNotFoundHead()` while React Router still renders the real page.

| What the reader sees | What the live `<head>` says after hydration |
|---|---|
| the full post, correct h1 | `robots: noindex, follow`, and no canonical, `og:url`, `og:title`, `og:type` or `og:image` |

**Production is masked, not safe.** `marketing/vercel.json` sets
`trailingSlash: false`, so Vercel 308-redirects the slash away before the page
loads. Any other host, and any preview that serves directory indexes, shows
the mismatch. The prerendered HTML is correct either way, so crawlers that do
not run JS never see it. A fix would be to strip one trailing slash before the
lookups in `useHead()`.

## FIXED 11-25-2026 (`chore/parking-lot-1125`) — ADR-057's blast radius no longer holds: the worker post fetches three.js on arrival (09-18-2026)

> **Fixed 11-25-2026:** ADR-057 has a dated amendment saying the worker post's `Topper` banner fetches the chunk on arrival, after load plus idle.

For Dara. `feat/blog-worker-topper` puts FIG 1's scene behind the post's
headline as a header banner. A banner is in the viewport at load, so the post
now requests `engine-in-a-worker.three-*.js` (118.6 KB gzipped on this build)
on every visit. It waits for the load event plus an idle callback, and it is
still the only page that asks for the chunk. But ADR-057 says *"The post itself
does not request it until a figure nears the viewport"*, and its Consequences
weigh the cost as paid only by readers who scroll to a figure. Both are now
false for this post. The chunk boundary is unchanged: no new `from "three"`
import, and the same 19-class re-export module.

## CLOSED 11-25-2026 — STALE: the worker post's header design and the live post disagree on four facts (09-18-2026)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The post's title and date were settled: "Moving a Rust engine into a Web Worker", published 2026-09-18, and the date format was decided 09-22 (`marketing/src/data/posts.ts:170`).

Chris's calls. Found while building the header banner from his design file
("The engine left the main thread (4).html"). The banner went in with the
**live** values and did not copy the design's.

| Fact | Live (`marketing/src/data/posts.ts`) | Design | Note |
|---|---|---|---|
| Headline | "We moved the engine off the main thread. The pixels stayed put." | "The engine left the main thread. The pixels stayed put." | The post file's header comment, figures.css, figures.tsx and ADR-057 all use the design's wording. The h1 and the new share card both use the live one. |
| Date | `published: "2026-08-13"`, which is v8.32's ship date | "16 Sep 2026" | The post went up with #159 on 09-16. `datePublished` in the BlogPosting graph says August. |
| Reading time | not shown | "~12 minutes" | Left out. It needs a count derived from the body, not a typed number that goes stale on the next edit. |
| Date format | "13 August 2026" (`fmtPostDate`; Trail Log's `fmtDate` matches) | "16 Sep 2026" | Neither is MM-DD-YYYY, the global rule for dates a person reads. That is site-wide, not a banner question. |

## FIXED 11-25-2026 (`chore/parking-lot-1125`) — `marketing/` has no lint gate (09-18-2026)

> **Fixed 11-25-2026:** `pnpm lint` now covers `marketing/src`, with a block in `eslint.config.mjs` (browser globals, the underscore convention, the two classic hook rules). It found one unused type import (`entropy.scenes.ts`, removed) and adds one `exhaustive-deps` warning.

`pnpm lint` is `eslint app/src eslint.config.mjs`, so nothing lints the
marketing site. Pointing the root config at it works for the `.ts`/`.tsx`
files, which come out clean. The scripts do not: `marketing/scripts/*.mjs` get
`no-undef` for `console`, `process`, `URL` and `document`, because the root
config only declares globals for `app/src`. That is 9 errors in
`gen-og-images.mjs` at HEAD. With those globals declared it lints clean. A
`marketing/**` block with node and browser globals would make this gate real.

- **Scripts half FIXED 10-27-2026 (chore/lint-marketing-scripts):**
  `marketing/scripts/*.mjs` are in `pnpm lint` now, with Node globals, and
  `gen-og-images.mjs` lints clean (19 errors at HEAD: the `console`/`process`/
  `URL`/`Buffer` ones are Node globals; `document` and `requestAnimationFrame`
  sit inside `page.evaluate` bodies, which run in Chromium, so those two names
  alone are declared for that one file). **Still open:** `marketing/src`
  (`.ts`/`.tsx`) is not in the lint command.

## CLOSED 10-07-2026 — NOT REPRODUCED: a commit click can leave a stray rectangle behind (2026-09-18)

> **Night 10-07 (#317):** the exact repro below is now e2e/shape-commit-no-stray, and it is green
> 12/12 on master `20418196` (keyboard and track-click restyle, 1× and 4× CPU, `mouse.click`).
> #304 rebuilt the press handling on `PressQueue`, which targets the race hypothesized below;
> likely the reason, not isolated. The spec stays as the guard.

**Pre-existing — reproduced on a master-based production build**, found while
smoke-testing shape rotation. Not caused by feat/shapes-triangle-rotate.

Repro (Shapes tool, 256×256 image, Playwright `mouse.click` = no pause between
down and up):

| Step | Action |
|---|---|
| 1 | Draw a star, click empty canvas to commit |
| 2 | Draw a rectangle, click empty canvas (252,252) to commit |
| 3 | Click the star's tip (190,21) to reselect it; change a style control |
| 4 | Click empty canvas (252,252) to commit |
| Result | An extra rectangle **(252,252)→(190,21)**: step 2's commit point to step 3's click point |

Hypothesis, NOT confirmed: `onMouseDown` in useDrawingTools is async and
awaits `commitEdit` plus two engine hit-tests before it sets `isDrawing`, so a
fast click's mouse-up can arrive first and return early, leaving `isDrawing`
stuck; the next mouse move then extends a rubber band from the stale start. A
simpler three-click sequence did NOT reproduce, so isolate before fixing.

## FIXED 10-13-2026 (#356, ADR-088) — one gesture can record several ops, and op-log undo rewinds only one (2026-09-18)

**Fixed by op-log v12.** `oplog_record` writes `Op::SameGesture` in front of
the second and every later op of a gesture, and each snapshot remembers the
op-log cursor it was taken at. Undo seeks back one GESTURE; after a reload
(no snapshots) the markers alone find where it began. A one-op gesture writes
no marker, so it is byte-identical to v11, and an old log with no markers
still undoes one op per press. `one_undo_removes_a_seven_point_star` is
un-ignored and passes, with twins for corner radii, rotation + sloppiness, a
duplicate, a reload and a no-op gesture; `e2e/oplog-undo-shapes.spec.ts`
drives it through the real UI. The original entry follows.


**Pre-existing since v7 (sloppiness), widened by v9.** Reproduced at engine
level by `ops_engine_parity::one_undo_removes_a_seven_point_star`, which is
`#[ignore]`d and fails when run with `--ignored`.

`try_oplog_undo` pops ONE snapshot and seeks the log back ONE op — the
"one recorded op ↔ one snapshot" lockstep. But a shape ADDED with a
non-default skipped field records `ShapeAdd` **plus** a side op, under the
single "Add Shape" snapshot:

| Added with | Ops recorded for one snapshot |
|---|---|
| sloppiness > 0 (v7) | ShapeAdd + ShapeSloppiness |
| a 7-point star (v9) | ShapeAdd + ShapeStarPoints |
| a rotation (v9) | ShapeAdd + ShapeRotation |
| a duplicate of any of those | the same, under "Duplicate Shape" |

First undo: the log rewinds only the side op; in memory the ShapeAdd still
carries the value, so **the press changes nothing on screen**, and every later
undo lands one gesture late. (A five-point star costs nothing: the engine
stores 5 as 0, the skipped default, so no side op is emitted.)

Narrowed on the branch, not fixed: the sync used to emit a redundant
`ShapeEdit` beside every sloppiness-only change (two ops for one gesture);
all four skipped fields are neutralized now, so a side-field-only change is
exactly one op.

**Masked in the running app until 10-11-2026** by "in the running app, undo of
ANY recorded edit breaks the op log" (below): a broken log falls back to
snapshot undo, which is correct. That entry is fixed, so this one is now LIVE
in the app: the first Ctrl+Z after adding a sloppy, rotated or 7-point-star
shape changes nothing on screen. `cargo test --features tiles -- --ignored
one_undo_removes_a_seven_point_star` still fails the same way (re-run
10-11-2026; see the entry's fix options — format-level, ADR material, not
touched by that fix).

Fix options, both format-level (ADR material): give the log gesture
boundaries (a group marker per snapshot, and undo seeks to the group start),
or record a shape's skipped fields in ONE appended op on add
(`ShapeAddStyled`) instead of ShapeAdd + N side ops.

## FIXED 10-07-2026 (#317) — pen polylines hit-test as their whole bbox since #172 (2026-09-18)

> **Fixed in #317:** an UNFILLED polyline joins the edges branch (`matches!(kind, 6 | 8..=40)`
> under `fill_kind == 0`), which is what the TS port already did. #60 hash updated in the same
> commit with the reason. tests/polyline_hit_test.rs: the (150,30) probe misses, ink hits.

`shape_annotation_at`'s docstring says polylines hit by "distance to the
stroke", and before #172 they did: `if kind 2|4 {…} else if kind 6 {…}`. The
#172 restructure moved the `kind == 6` arm INSIDE the first branch, whose
condition (`kind 2 || kind 4 || (unfilled && kind 8|9)`) never admits a 6 —
so the arm is dead, and a polyline falls through to the padded-bbox rule.

Probed on the shapes branch (same code as master here): an L-shaped pen stroke
(20,20)→(20,180)→(180,180), clicked at (150, 30) — about 100 px from any ink —
**hits**. So a drag started inside a large freehand loop reselects the loop,
the exact problem the ring rule was written to stop.

Fix is one clause (`|| s.kind == 6` in that condition), but it changes hit
behavior and the #60 drift guard hashes this body, so it belongs with the TS
port (`app/src/lib/annotationHitTest.ts`, which may mirror the dead arm too),
not slipped into a rotation change. Left untouched on the shapes branch.

## OPEN — a rotated FILLED shape is resampled on every composite (2026-09-18)

By contract, a rotated rect with any fill (and a rotated gradient circle)
renders through the perspective warp route with an identity quad plus the
rotation: a shape-sized tile is rendered, then bilinear-resampled into the
canvas, on every `recomposite()`. Outlines instead turn their points and cost
nothing extra. Measured, native release, core-pinned:

| 700×500 rect on 1600×1200 | ms / recomposite |
|---|---|
| outline, unrotated | 22.3 |
| outline, rotated 30° | 23.1 |
| solid fill, unrotated | 37.7 |
| **solid fill, rotated 30°** | **87.3** |
| gradient fill, rotated 30° | 97.6 |

About 3× the cost of the fill itself, scaling with shape AREA. Perspective-
warped shapes already pay the same (ADR-053 accepted it); rotation will be
far more common. The resampled stroke is also slightly softer than the crisp
rotated stroke of an unfilled rect.

Proposed follow-up: fill solid and gradient directly — iterate the rotated
bbox, inverse-rotate each pixel center into the shape's frame, reuse the
existing inside test and gradient projection — and draw the stroke through
the rotated-outline route. Should land close to the unrotated fill cost.
Keep the warp only for pixelate. `benches/shapes.rs`
(`shape_rotated_filled_rect_recomposite_1`) is the before/after.

## OPEN — two approximations a rotated shape accepts (2026-09-18)

1. **Non-uniform scale.** A rotated shape is stored as its unrotated box +
   an angle. Crop, Move Layer, the canvas-size offsets and `shift_annotations`
   only translate, and rotation about the center is translation-invariant, so
   those are exact. But a NON-uniform resample (`resize_with_filter` with
   different x/y factors) scales x0..y1 per axis and keeps the angle — the
   honest result would be a parallelogram, which the model cannot hold. The
   shape comes back a rect, correctly placed and sized along its own axes,
   at the same angle.
2. **Rotated pixelate fill.** Goes through the warp route, which averages the
   UNROTATED canvas region under the tile before turning it — the limitation
   ADR-053 accepted for perspective. The rotated tile still covers its whole
   area, so nothing underneath is revealed; the cells are just computed in the
   shape's frame and then rotated.

## OPEN — `testReplicate` deploys to prod by default, and calls itself temporary (2026-09-17)

Noticed while wiring the Convex deploy into CI (step 0.5, PR #165). Not a bug,
a decision nobody has made.

`convex/testReplicate.ts` opens with *"TEMPORARY diagnostics … Safe to delete."*
Every export in it is `internalAction` / `internalMutation` / `internalQuery`,
so **no client can reach it** and this is not an exposure. But `convex deploy`
pushes everything in `convex/`, so once CI deploys, a module that describes
itself as temporary is live in production permanently.

It also holds `devFixUser`, which mutates the first row of `users`. Internal,
so only reachable from the dashboard — still not something to carry in prod
without meaning to.

Three options, none urgent: delete it, move it behind a dev-only path, or
decide it stays and drop the "safe to delete" line so the next reader does not
have to re-ask. `scripts/convex-deploy-check.mjs` lists it as expected today,
so whichever way it goes, that list changes with it.

## CLOSED 11-25-2026 — STALE: marketing sells "4× upscale" and the editor has no surface for it (2026-09-16)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. Neither `Pricing.tsx` nor `seo.ts` says "4×" or "upscale" any more.

Found by the records audit while retiring the Quick Adjust grid for the Presets
tile (#88), and **caused by that retirement** — flagged rather than fixed,
because marketing copy is Margot's lane and the call is Chris's.

| Where | Line | Claim |
|---|---|---|
| `marketing/src/pages/Pricing.tsx` | 66, 144 | "4× upscale" listed as a Pro feature |
| `marketing/src/seo.ts` | 97, 221 | same, in the SEO copy |

Until this session the editor had a **grayed 4x Upscale tile** sitting in the
Quick Adjust grid's empty fifth cell, captioned "isn't connected yet — it needs
a model". Selling it on the Pricing page was a stretch, but the app at least
said "not yet" out loud. Retiring the grid removed that tile, and it existed
nowhere else — so the editor now has no 4× upscale affordance at all, grayed or
otherwise, while the Pricing page still lists it as something Pro buys.

Three ways out, in rough order of honesty: build it; drop the claim from
Pricing + SEO; or re-home the grayed tile somewhere (Enhance › Presets has no
natural slot for it, which is part of why it went).

Related: [[project_paid_tier_gating_bug]] is the same family — a tier claim with
no wire behind it.

## OPEN — 2,351 wasm bytes are reclaimable from the tonal filters (2026-09-15)

Measured while building the Presets tile (#88), not taken in that diff.

`presets::apply_stack` calls the five `filters::adjust_*` delegators, and the
optimiser inlines all five SIMD filter bodies into it — code that already
exists behind the Adjustments sliders. Cost, measured on the pinned build:

| build | wasm bytes | SIMD opcodes |
|---|---|---|
| master (Levels, `b19a45a9`) | 829,481 | 5563 |
| with Presets | 832,962 | 5765 |
| **+ `#[inline(never)]` on the 5 delegators** | **830,611** | **5563** |

So the attribute reclaims **2,351 B** and returns the SIMD opcode count to
*exactly* the baseline — no duplicated SIMD code at all. Two dead ends already
ruled out: `#[inline(never)]` on `apply_stack` itself produces a byte-identical
build (it stops the wrong inlining), and wrapping the calls in `#[inline(never)]`
helpers inside `presets.rs` makes it *worse* (833,200 B / 5781) because the real
filter is then inlined into the wrapper anyway.

**Why it was parked rather than taken.** It edits five shared functions that the
six Adjustments sliders also call, and `filters` is named as a hot path by the
`rust-wasm-loop` skill, so the change needs a bench. The only bench harness here
is criterion on the host, where `cfg(target_feature = "simd128")` is false — it
would measure the scalar mirror while the change affects the wasm SIMD build.
Greening a hot-path edit on a bench that cannot execute the path in question is
the vacuous-check pattern (`docs/vacuous-checks.md`), so the honest order is:
get a wasm-level bench first, then take the 2,351 B.

The overhead in question is one function call per WHOLE-BUFFER pass, so the
expected cost is nil — but "expected" is the word doing the work, which is
exactly why it wants a measurement.

## RESOLVED — ⚠️ UNDO IS NOT DURABLE: a reload silently puts the undone edit back (2026-09-16)

> **Fixed by PR #161 (`2e6c5f32`), merged 2026-09-16.** The dirty rule could
> not tell *edited back to where it was saved* from *never edited*: undoing to
> zero made `undoCount === 0`, the session read as clean, and no write was
> asked for. It now compares against the undo count at the last successful
> write, captured before the await. `app/src/lib/dirtyRule.test.ts` pins it in
> 11 cases and 3 go red against the old rule. Kept here because the entry below
> — the op-log breakage — is still open and reads as its sibling.

**Was live on production. Found while auditing persistence for sync (step 0,
`docs/sync-audit.md`), not caused by it.** This is the entry below made worse:
that one says "undo still shows the right pixels, so nothing is lost", which is
true within a session and **false across a reload**.

Measured on `edit.imagehorse.app`, twice (Vivid, then Warm), 1385x2068 sample:

| Step | Screen | Archive on disk |
| --- | --- | --- |
| Apply preset | `8ed2e567` | `5b389c67` written ✅ |
| **Ctrl+Z** | **`77686a30`** undo visibly worked | `5b389c67` **unchanged** |
| Wait 35 s | `77686a30` | `5b389c67` still unchanged |
| **Reload → Resume editing** | **`8ed2e567`** | — |

The user pressed undo, watched it work, reloaded, and got the change back.

**No save fires at all** — this is not a stale capture. `window.__ihSaveGuard()`
across a clean run: baseline `allowedKnown` 1 → preset applied **2** → after
Ctrl+Z + 8 s still **2**. `refused` stayed **0**, so the ownership guard is not
declining it; the autosave never asks. End state: screen `77686a30`, archive
`b6cb4374` — two different documents.

**Ruled out.** `dirtyRef` (`useImageSession.ts:191`) is
`undoCount > 0 || hasBeenModified || layerRevision > 0`, and `hasBeenModified`
stays true after an undo — its own comment at line 264 says it "cannot
re-trigger once true" — so the early return at line 256 is NOT the cause.
`autosaveDelayMs` returns 300 ms or 2500 ms, so a 35-second silence is not a
timer. `stamp.state.undoCount` IS in the effect's dependency list and DOES
change on undo.

**Next step:** instrument the four lines between that effect firing and
`savePhotoEdit` being called — do not reason about them further. Then an e2e
that edits, undoes, reloads and asserts the restored canvas hash equals the
post-undo one.

**Why no gate catches it:** `saveOwnership.test.ts` drives `savePhotoEdit`
directly and the Rust tests drive the engine directly. Nothing exercises
edit → undo → reload. Vacuous-checks family 3.

⚠️ **This blocks cross-device sync.** A sync engine replicates the ARCHIVE, so
on this evidence it would copy the un-undone document to the second device and
hand it back to the first on the next pull — two devices disagreeing with the
user instead of one. Fix and cover with a test before any sync code is written.

## CLOSED 11-25-2026 — STALE: two shape edits still route undo to the snapshot path on purpose (10-13-2026)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. Since op log v12 one op-log undo takes the box and its arrows back together (`src/annotations.rs`, `tests/annotation_group.rs`).

`move_shape_annotation` and `reroute_connector` (src/annotations.rs) record
several ops under one snapshot (a box move plus every re-routed connector),
so they deliberately send undo down the snapshot path, which marks the op log
broken for the rest of the session. Since op-log v12 (ADR-088) one undo can
take a multi-op gesture back, so both could stay on the op-log path. Not done
in #356: each needs its own red test (a box with two connectors, moved,
then one Ctrl+Z) before the workaround comes out.

## FIXED 10-11-2026 — in the running app, undo of ANY recorded edit breaks the op log (2026-09-15)

> **Fixed on `ccr-f9643a38-5maj0q` (10-11-2026).** The bisect below was run
> and the flush path is innocent: run A replayed against the BUILT engine with
> `blitLiveEngine`, `onOplogFlush` (and the save it schedules), the
> diagnostics sampler and the whole `flushToCanvas` added one at a time stays
> healthy every time — `app/src/lib/oplogFlushPath.test.ts`, kept as the
> record. Every one of those calls is a read plus `recomposite()`, and
> `oplog_engine_in_sync` recomposites before it hashes anyway, so there was
> nothing for them to desync.
>
> **What broke it:** the engine's replay switch `oplog_use_for_undo` defaults
> to OFF (it is the runtime verification switch; the app owns it), and the only
> push — `set_oplog_undo(isOplogUndoEnabled())` inside `syncOplog` — ran from
> `useDiagnosticsSampler`, i.e. ONLY while the Diagnostics window is open. In
> an ordinary session the switch never reached the engine, `undo()` took the
> snapshot path, and `restore_snapshot` marks a non-empty log broken. That is
> row C exactly (cursor stays 1, status "broken"), and it is why runs A and B
> replayed: they were taken at the console with Diagnostics open, which had
> pushed the switch. "Breaks BETWEEN the edit and the undo" was the wrong
> reading — it broke AT the undo, on the wrong path.
>
> **Fix:** `withOplogUndo` (`lib/tilesFlush.ts`) pushes the switch at every
> `createLiveEngine` site in `useEngineCore`, chained beside `withHistoryForks`
> — the same shape as the history-forks switch, and like `ih_tiles_flush` it
> takes effect on the next load. No engine change, no format change, nothing
> persisted changes. Pinned by `e2e/oplog-undo-through-ui.spec.ts`: a brush
> stroke and a Levels apply through the real UI, Ctrl+Z, `oplog_is_broken()`
> false and the cursor 1 → 0 (red on master, green with the push; 10× at 4× CPU
> each). The engine-call ratchet moved 191 → 192 for the awaited push.
>
> **Now unmasked:** "one gesture can record several ops" (above) — see the
> note added there.

Found while testing the Levels tile, and **not caused by it**. Undo still shows
the right pixels, so nothing is lost — but it always takes the snapshot path,
so the undo depth the op log exists to protect (ADR-052: ~10 steps on a 12 MP
photo, ~5 on 24 MP) is never actually delivered.

| Run (fresh Canvas + Photo document, production build) | After undo |
|---|---|
| A — paint stroke via engine calls, `t.undo()` | ✅ replays: cursor 1 → 0, log healthy |
| B — Levels preview → apply via engine calls, `t.undo()` | ✅ replays: cursor 1 → 0, log healthy |
| C — **paint stroke through the real UI**, Ctrl+Z | ❌ cursor stays 1, `oplog_status` = "broken — snapshot undo has taken over" |
| Levels through the real UI, Ctrl+Z **or** a direct `t.undo()` | ❌ same as C |

So the break happens BETWEEN the edit and the undo, and only when the app's
own flush path runs: `flushToCanvas` → `onOplogFlush` (persistence writer) and
`blitLiveEngine`. `try_oplog_undo` refuses and `oplog_engine_in_sync()` fails,
although the log's base (keyframe 0) is still the untouched photo and one
correct op is recorded. Ruled out: tiles flush (returns early on a 2-layer
document), `calculate_histogram` (read-only), the PageUp and Ctrl+Z key
handlers (a focused range slider returns early; undo is a bare `t.undo()`),
`restoreOplog` (only on photo open).

**Why every gate is green:** the Rust parity tests and the op-log undo tests
drive the engine directly and never run the app's flush or persistence path —
vacuous-checks family 3, "the observation was never taken".

**Next step:** replay run A with `blitLiveEngine` and `onOplogFlush` added one
at a time to find the call that desyncs the log, then an e2e that paints and
undoes through the UI and asserts `oplog_is_broken() === false`.

## FIXED 2026-10-02 — mobile Download saved a file with no extension

Found 2026-09-15, fixed 2026-10-02 on `fix/pagespeed-truth-and-panel-honesty`.
`MobileShell.tsx` downloaded the stored ORIGINAL as `a.download = photo.name`,
and gallery names are stored with the extension stripped
(`useImageSession.ts:491`) — so a pasted image saved as `pasted` and `beach.jpg`
as `beach`, with no extension at all. The extension now comes from the bytes
via `extFromMime(stored.mimeType)`, the same helper the desktop export paths
already used, which is why those were unaffected.

⚠️ It sat open 17 days because it is invisible to every gate: no CI job runs on
a phone, and `a.download` is a single line no test touched. Worth remembering as
the shape of bug this repo's gates cannot see — the same class as the op-log
undo bug below, which survived because the parity tests never ran the app's own
flush path.

Not yet observed on a real phone either way. It is read from the code and the
helper's own tests.

## RESOLVED — `history_max_bytes` is exported and nothing calls it (2026-09-12)

> **RESOLVED 2026-09-18 — it was a missing wire, and it is wired.** The
> status bar's "Undo NN%" readout (`lib/undoDepth.ts`, fed by
> `session/useUndoDepth.ts`) divides this budget by one whole-image copy to
> estimate undo depth, which is the job the export's doc comment described.
> It replaced the once-per-photo toast. One correction to the numbers the
> estimate was first sketched with: a default document is Canvas + Photo, and
> `Snapshot::bytes` counts both, so a 24 MP photo gets ~2 steps, not ~5.

Found by `scripts/dead-exports-audit.mjs` running locally with `pkg/` built. It
is a plain `#[wasm_bindgen]` export in `src/settings.rs:62`, not feature-gated,
and its own doc comment says JS is meant to read it: "JS estimates the depth
from the live document size and this number; hardcoding 512 MB there would be a
second copy of a value that already lives here" (ADR-052). There is no caller in
`app/`.

⚠️ **Do not delete it on the strength of "zero references."** That is the
`useRealTier` shape — a zero-reference export that was a MISSING WIRE, not dead
code. Run the pickaxe first (`git log --all -G "history_max_bytes"`) to tell
"never connected" from "lost", and read ADR-052 for what the undo-depth
estimate was supposed to do.

## OPEN — the `guardrails` CI job never builds wasm (2026-09-12)

So the dead-exports engine half counts **0** in CI and cannot fail there; it is
vacuous check #15 in `docs/vacuous-checks.md`. Fixing it is a one-line job
change (build wasm before the script), but it turns CI **red** on the export
above the moment it lands — so the two are one decision, not two. Sequence:
resolve `history_max_bytes`, then make the gate able to see it.
**First half done 2026-09-18** — `history_max_bytes` now has a caller, so this
one-line job change no longer turns CI red on it. Re-run the audit to check
nothing else surfaced before flipping it.

## CLOSED — scheduled `cargo audit` was red with no vulnerability (2026-09-14, closed 2026-12-29)

> **12-29-2026:** fixed: the job runs `cargo audit` itself and files no issues. Still open: the warnings, now 16. Nine are "unsound" advisories for `heapless` 0.7.17, which comes in through `postcard`.

> **11-25-2026:** still red on the 11-02, 11-09, 11-16 and 11-23 scheduled runs, and the cause is not the audit: it finds no vulnerabilities (11 warnings). The step fails when it tries to open a GitHub issue, because the job has no `issues: write` permission (`.github/workflows/ci.yml`). Fix: grant that permission or stop the action filing issues. Either way it's a workflow edit, and the agent's token can't push those.

Every **scheduled** run of `ci.yml` in the last eight weeks concluded `failure`,
and it was never a vulnerability. Read from the 2026-09-14 run's log:

| | |
|---|---|
| Vulnerabilities | **0** — "No vulnerabilities were found" |
| Warnings | 2 unmaintained (`atomic-polyfill` RUSTSEC-2023-0089, `spin`), 1 yanked (`ttf-parser`) |
| What fails | `rustsec/audit-check@v2` then tries to open a GitHub issue: `Resource not accessible by integration` |
| Why | the `cargo-audit` job grants `contents: read` and `checks: write` — no `issues: write` |

Push and PR runs of the same job pass, so a red is only ever visible on the
cron — which is also the run nobody opens. Two ways out, one decision: grant
`issues: write` (this repo has **zero** issues on purpose, so weekly auto-issues
may be unwanted), or stop the action from filing issues and read the warnings
from the check-run. Separately, the three warnings deserve a look on their own.

## OPEN — should cut-to-layer produce a FULL-CANVAS layer? (2026-09-06)

Split out of the closed #72 below, which proved the engine is correctly scoped
and left this behind. It is a design decision and has never been made.

`selection_to_new_layer` clones the ENTIRE source layer and clears outside the
selection (`selection.rs:605`), so the new layer is a full-canvas buffer sitting
above the source. Paint on it and the stroke composites over everything beneath,
which is what made three sessions believe paint was landing on every layer.

| Option | Consequence |
|---|---|
| **Keep full-canvas** (today) | simple, and every stroke on the new layer covers what is below — reads as "it hit everything" |
| **Crop to the selection bounds** | the layer is the size of what you cut; needs an offset per layer, which the engine has no concept of |
| **Keep full-canvas, make it legible** | no engine change — the Layers panel could show that the layer spans the canvas |

⚠️ **Not a bug. Do not re-open the pixel hunt** — the engine writes to exactly
one layer per stroke, proven three independent ways (per-layer PNG hashes on
08-28, the code, and a live drive on 09-03).

**Still owed: one two-minute human check.** Paint after a cut, toggle the new
layer off, confirm the stroke goes with it. Every check so far used
`select_all()`, because the worker proxy exposes no rect or wand select.

## OPEN — #77: the Smart Brush reads the composite. Investigated — NOT a bug (2026-09-06)

Filed here because it was raised as a cross-layer read in the paint path and
had no entry of its own. **Investigated 2026-09-06: intentional, correct, and
safe. It should be reworded, not fixed.**

One read site, `paint.rs:300`, in `paint_begin`: the Smart Brush builds its
edge cost map from `composite_cache` once per stroke. A Sobel pass per dab
would be unusable, so once per stroke is the design.

**Reading the composite is right.** Containment should follow the edges the
user can SEE, and what the user sees is the composite. Reading only the active
layer would break the commonest case outright — painting on a new empty layer
above a photo, where the active layer has no edges at all and containment would
do nothing.

**Not a panic risk.** `sobel_magnitude` guards explicitly
(`if w < 3 || h < 3 || buf.len() < w * h * 4 { return out; }`), so an empty or
short cache yields an all-zero map: no containment, degrades to a normal brush.

**Off by default twice over** — engine `smart_brush: false`, store
`smartBrush: false`, plus `localStorage.ih_smart_edge === "1"`.

**The only real question left is a design one:** should containment see layers
ABOVE the active one? Everything else about the read is deliberate and
documented at the call site.

## CLOSED — #56: the Netlify UI held a stale copy of the build command (opened 2026-09-04, closed 2026-09-27)

Read via `netlify api getSite`. `build_settings.cmd` in the Netlify UI was the
**pre-ADR-038** command:

| | Netlify UI setting | `netlify.toml` |
|---|---|---|
| wasm features | **none passed** | `--features tiles,patchmatch` |
| Rust toolchain | `--default-toolchain stable` | `none` — the pin file decides |
| wasm-pack | unpinned `cargo install` | `--version 0.15.0 --locked` |
| install | `pnpm ci` (not a pnpm command) | `pnpm install` |
| build | `cd app && pnpm run build` | `pnpm --filter stamp-tool build` |

`netlify.toml` won every build, so production was always correct and this sat
here as a loaded gun rather than a live fire. It would fire if `netlify.toml`
were renamed, moved under a `base` subdirectory Netlify could not see, or edited
in the UI — and the failure mode is the **v7.36–v7.45 featureless-wasm bug**,
which shipped for ten releases without anyone noticing.

**The gun was loaded.** Retiring Netlify proved it, by accident. A
`netlify deploy` run from a directory containing no `netlify.toml` resolved the
build command from the UI — the log says `commandOrigin: ui` — and ran it. The
override was the only thing that had ever stood between this setting and a
featureless production build, and the first moment the override was absent, the
stale command took over.

**Closed 2026-09-27** by clearing it as part of the retirement:

```
netlify api updateSite --data '{"site_id":"<id>","body":{"build_settings":{"cmd":"","stop_builds":true}}}'
```

⚠️ Note the `body` wrapper. Without it the CLI accepts the call, returns the
site JSON and changes **nothing** — a silent no-op that reads as success. The
version written above in the original entry was the one that does nothing.

Same shape as the `wasm-pack: latest` drift that cost a night: two sources of
truth for one build, and the invisible one is the one that rots. The lasting
lesson is narrower than "clear the UI setting" — it is that an override hiding a
bad default is not a fix, and you find out which one you actually had on the day
the override goes away.

## CLOSED 11-25-2026 — STALE: #63 is NOT display-only: the per-layer annotation state does not exist (2026-09-04)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `get_layers()` emits `textCount` and `shapeCount` (`src/layer.rs`).

#63 has been scoped for months as "display-only, from state the rows already
receive, no new store subscriptions." **That premise is false**, checked before
writing any code.

The Review panel's only annotation state is `reselectObjects`
(`AppShell.tsx:1666`), built from `textTool.annotations` and
`drawingTools.shapes`. Both trace to engine getters that are **active-layer
only** — `annotations.rs:1840`:

```rust
pub fn get_text_annotations(&self) -> String {
    annotations_to_json(&self.layers[self.active].text_annotations)
}
```

So the panel holds the ACTIVE layer's annotations and nothing else. A per-layer
badge has no state to render, and `get_layers()` (`layer.rs:848`) carries
`{id,name,kind,visible,opacity,active,hasMask,overlay}` — no counts.

| Option | What it costs | Verdict |
|---|---|---|
| **A.** Add `textCount`/`shapeCount` to `get_layers()` | two integers in one format string at `layer.rs:852` — **but it is Rust**, so wasm rebuild, size band (ADR-037), toolchain (ADR-038), bench | **the right fix** |
| **B.** Call `get_layer_text_annotations(i)` + `get_layer_shape_annotations(i)` per layer from TS | those exist today (`layer.rs:1621`, `:1629`), but it is **2N async worker round-trips per refresh** | forbidden — this is the per-stroke re-render the fake progress bar was removed to stop |
| **C.** Derive from what the panel already has | impossible — active-layer only | dead |

**Recommendation: option A, but not on its own.** It is a small change that
rebuilds the WASM, so it should ride with the engine sitting (#71, #68, #70,
#65) that already shares one size-band check, one toolchain exposure and
one bench. Doing it alone spends a whole engine verification cycle on two
integers.

⚠️ Anyone picking up #63 as a "quick TS win" will get several hours in before
finding this. That is why it is written down rather than left to be
rediscovered.

Related: the same active-layer scoping is the crosstalk finding from
2026-08-18 — annotation getters and hit-tests are active-layer-only while the
canvas renders every visible layer.
## CLOSED 11-25-2026 — STALE: #62 is not a TS item: the shape z-order primitive does not exist (2026-09-04)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `move_shape_annotation` exists (`src/annotations.rs`).

#62 has been carried as "the biggest purely-TS item left, and the engine half
(#29) has been done since before the handoff." **Both halves of that are
wrong**, checked before writing code.

Every shape method the engine exposes:

```
draw_shape          add_shape_annotation     update_shape_annotation
remove_shape_annotation      restore_shape_annotation
set_editing_shape   get_shape_annotations    shape_annotation_at
shape_annotation_count
```

**There is no reorder of any kind** — no bring-to-front, send-to-back, or move.
`#29`'s "DONE" mark still has no code behind it, which is the same conclusion
reached on 2026-08-21. Layer z-order shipped that day (`move_layer`); SHAPE
z-order never existed. The two keep getting conflated.

> **RESOLVED in v8.67 (2026-09-05).** Shape z-order now exists:
> `move_shape_annotation(id, to)` in the engine, four items in the canvas
> right-click menu, and `Ctrl+Shift+↑`/`↓`. ADR-044 records why a reorder is
> deliberately not replayable. So `#29`'s "DONE" mark is finally true — but it
> was false for the three sessions that trusted it, and the lesson stands:
> **a "DONE" mark in this file is a claim, not evidence.** The paragraph above
> is kept unedited because it is the record of what was checked and when.

### The good news: it is a small change

Z-order **is** Vec order. `shape_annotations: Vec<ShapeAnnotation>`
(`layer.rs:86`), rendered in order at `layer.rs:217`:

```rust
for s in &layer.shape_annotations { … }
```

So the primitive is one method moving an element within a Vec — four UI actions
(front / forward / backward / back) over one engine call:

```rust
pub fn move_shape_annotation(&mut self, id: u32, to: usize) -> bool
```

### And it need NOT force an OP_FORMAT_VERSION bump

Shapes ARE recorded in the op log (`ops.rs:318`), so the obvious reading is that
a reorder needs a new `Op` variant and a 5→6 bump — which would make it #68,
with an ADR and a dexie migration.

**There is a documented precedent that avoids this.** `remove_object`
(`selection.rs:643`) snaps history like any other action but *deliberately does
not record an op-log entry*; `oplog_engine_in_sync` catches the mismatch on the
next op-log undo attempt and falls back to snapshot undo, "safely and silently
— never a wrong replay." Same pattern as `rotate_90_cw`, `resize_canvas` and
`set_artboard_border`.

A shape reorder can follow that: snap history, skip the op-log, no format
change, no migration.

### What this means for scheduling

| | |
|---|---|
| Purely TS? | **No** — needs one Rust method |
| Needs a format bump? | **No**, if it follows the `remove_object` precedent |
| Needs an ADR? | Probably yes — "reorder is deliberately not replayable" is a decision |
| Where it belongs | the engine sitting (#71, #68, #70, #65) — shares one size-band check and bench |

⚠️ **Pattern worth noticing.** This is the third backlog item in one session
whose "small TS job" scoping did not survive contact with the code — #63
(needs engine counts), #62 (needs an engine primitive), and earlier #71 (blocked
on an engine export). The backlog is systematically optimistic about what is TS
and what is Rust. Check the engine surface before estimating.

## CLOSED 11-25-2026 — STALE: #71: the emptiness scan is cheap, and it must not go in `get_layers()` (2026-09-04)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `layer_is_empty` exists (`src/layer.rs`).

The 08-31 correction was right that #71 is blocked on an engine export rather
than a product decision. What it left open is the design question it ended on:

> Perf is the real design question, not the extraction. Proving a layer *is*
> empty has no early exit — every pixel must be checked, ~12M on a 4000×3000
> document […] Needs memoization with a real invalidation signal, or a dirty
> flag on the `Layer` struct.

**Measured. That worry is aimed at the wrong case, and the cache it asks for is
not needed.**

| Buffer, 4000×3000 RGBA (45 MB) | today's inlined `bbox` scan | per-pixel + early exit | u64 word scan + early exit |
|---|---|---|---|
| **Photo layer** (opaque at pixel 0) | 11.277 ms | **0.000 ms** | **0.000 ms** |
| **Empty layer** (the "no early exit" case) | 6.983 ms | 3.441 ms | **1.817 ms** |
| One opaque pixel, at the LAST pixel | — | 3.961 ms | **1.576 ms** |

Every row asserted against the expected answer before timing.
`cargo build --release`, native x86-64, `black_box` on both sides.
⚠️ **Native, not wasm** — the wasm figure is unmeasured and will be slower.
The conclusions below survive a large multiplier; the numbers themselves should
not be quoted as wasm costs.

Three things fall out of that:

1. **The common case is free.** A layer with a photo on it exits at the first
   pixel. The scan only runs to completion on a layer that is empty — which is
   the answer #71 wants, and it costs under 2 ms.
2. **Today's predicate is the slowest of the three** because it computes a
   bounding box it does not need for a yes/no answer, and therefore cannot exit
   early. A pure `layer_is_empty` should NOT be extracted from
   `begin_layer_resize_preview` by refactoring — it is a different algorithm.
   Leave the bbox scan alone; it needs the box.
3. **No dirty flag, no cache, no invalidation signal.** All three were proposed
   against a cost that is not there. `buf` is a `pub` field, so a cache on
   `Layer` could be silently invalidated by any direct write — that is a real
   staleness hazard bought for nothing.

### But it must NOT be a field on `get_layers()`

This is the part that matters for scheduling, and it is where #71 and #63 part
company despite looking like the same change.

`get_layers()` is not a panel-open call. It is inside `capture_state`
(`capture.rs:147`) and `capture_ui_state`, which is what `readUiSnapshot` and
therefore `syncState` read — and `syncState` has **199 call sites**, including
the per-stroke paths (`usePaintTool`, `useDrawingTools`, `useCloneStamp`). An
alpha scan there is paid on every stroke, per layer, forever.

| | #63 (`textCount` / `shapeCount`) | #71 (emptiness) |
|---|---|---|
| Cost per call | `Vec::len()` — free | a scan |
| Safe inside `get_layers()`? | **yes** | **no** |
| Shape | two more fields in the format string, `layer.rs:852` | a separate pure query |

So: **#63 goes in `get_layers()`, #71 does not.** They were about to be
scheduled as one change because both read "add a field to the layer JSON".

### The shape #71 actually wants

```rust
pub fn layer_is_empty(&self, index: usize) -> bool
```

Pure `&self`, early-exit word scan, no `paste_preview` side effect — which is
exactly what made `begin_layer_resize_preview` unusable as a probe.

The consumer is **one layer, not N**: the Color Overlay block in
`LayerSettings.tsx:336` is gated on `activeLayer` and edits only that layer. So
this is a single query, re-asked when the document changes (`activeLayerId` +
`undoCount`) rather than held in React state — which keeps it clear of the
"which photos have edits" derived-state failure the v7.81 batch-export data loss
came from.

Still needs: the ADR for the new API surface, the size band (ADR-037), the
toolchain pins (ADR-038), and a wasm-side timing to replace the native numbers
above. It does **not** touch ADR-041's "tints, never fills".

## CLOSED 11-25-2026 — STALE: the engine sitting: what it contains and what it does NOT (2026-09-04)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. #63, #71 and #62 all landed; #70's remaps are in `.cargo/config.toml`; the deploy sentinel's tier-2 sha check supersedes #65's size band.

Five backlog items now all end with "ride the engine sitting", which is only
useful if the sitting has a shape. It does, and two of the items have quietly
changed status.

| Item | What it needs in the crate | Size | Blocked on |
|---|---|---|---|
| **#70** remap path prefix | `.cargo/config.toml` only | done | in review, rides the next release |
| **#65** narrow the sentinel band | nothing — CI config | — | **#70 deploying**, then a measured spread |
| **#63** per-layer annotation counts | 2 fields in `get_layers()`, `layer.rs:852` | ~2 lines | nothing |
| **#71** empty-layer signal | `layer_is_empty(&self, i) -> bool` | ~15 lines | ADR for the new API surface |
| **#62** shape z-order | `move_shape_annotation(&mut self, id, to)` | ~15 lines + 4 UI actions | ADR ("reorder is deliberately not replayable") |

**#68 may not exist as separate work.** It was carried as "shape z-order, with
the `OP_FORMAT_VERSION` 5→6 bump and a dexie migration". The `remove_object`
precedent found while scoping #62 (`selection.rs:643` — snap history, skip the
op-log, let `oplog_engine_in_sync` fall back to snapshot undo) removes the
reason for the bump. If that precedent is accepted for reorder, #62 lands and
**#68 closes with no code**. If it is rejected, #68 is the real item and #62 is
its UI half. That is one ADR decision, and it should be taken before either is
scheduled.

### Why they are batched

One wasm rebuild, one size-band check (ADR-037), one toolchain exposure
(ADR-038), one bench. Doing #63 alone spends a full engine verification cycle
on two integers.

### Why #71 and #63 are NOT the same change

Both read as "add a field to the layer JSON" and were about to be scheduled as
one. `get_layers()` is on the `syncState` path — **199 call sites**, per-stroke
paths included — so a `Vec::len()` is free there and an alpha scan is not. #63
is a field; #71 is a separate pure query. See the #71 entry above.

### The pattern, now four for four

#71, #63 and #62 were each carried as small TS jobs and each turned out to need
the crate. #65 was carried as ready and needs a deploy first. **The backlog is
systematically optimistic about where work lives.** Check the engine surface
before estimating — grep the exported method list, not the issue title.

## OPEN — no Content-Security-Policy on either site (2026-09-03)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: ADR-048 has a dated amendment (`frame-ancestors` only reports inside a report-only CSP, `X-Frame-Options: DENY` does the work, and the headers live in the two `vercel.json` files). Still open: flipping the CSP to enforcing.

**Update 2026-09-14 — measured on the live responses, not the config.** The
headers shipped in v8.70 (ADR-048) and are on all three origins. What is still
open:

| Item | State |
|---|---|
| `nosniff`, `Referrer-Policy`, `Permissions-Policy` | ✅ live and enforcing on `edit.imagehorse.app` and `imagehorse.app`. The Netlify origin was retired 2026-09-27 and now only 301s |
| Clickjacking | ❌ **never enforced.** `frame-ancestors 'none'` sits inside the *report-only* CSP, so all three origins rendered in a cross-origin iframe (headless Chromium, with a must-block and a must-load control). `X-Frame-Options: DENY` added on `fix/x-frame-options-deny` |
| CSP enforcing flip | ❌ still report-only — ADR-048's follow-up |
| `app/src/lib/cspInlineHash.test.ts` | ✅ **fixed on `fix/csp-hash-reads-vercel-json`** (2026-09-15). It read `netlify.toml` only, and went **2/2 green with `vercel.json`'s hash broken**. Now reads the hash out of each CSP header's `script-src` rather than anywhere in the file. ⚠️ Down to ONE config since `netlify.toml` was deleted 2026-09-27, so the "a config nobody added" trap is closer, not further away |
| ADR-048 | ⚠️ still says `frame-ancestors` is enforcing, and that the app's headers live in `netlify.toml` with marketing's in the root `vercel.json`. Both false since #135, and `netlify.toml` no longer exists at all since 2026-09-27. Amendment owed |

The table below is the state before v8.70, kept for history.

Found by the night-0902 security pass. Live responses from **both** the app and
the marketing site carry exactly one security header:

| Header | App | Marketing |
|---|---|---|
| `strict-transport-security` | ✅ present | ✅ present |
| `content-security-policy` | **absent** | **absent** |
| `x-frame-options` | **absent** | **absent** |
| `x-content-type-options` | **absent** | **absent** |
| `referrer-policy` | **absent** | **absent** |
| `permissions-policy` | **absent** | **absent** |

There was no `[[headers]]` block in `netlify.toml` and none in `vercel.json`, so
this was absence rather than misconfiguration. (Both have since gained one in
#135, and `netlify.toml` was deleted with the host on 2026-09-27 — this entry is
kept as the record of the audit, not as a current reading.)

**Not a midnight patch.** A CSP for this app has to allow things most templates
forbid: `'wasm-unsafe-eval'` for the engine, `blob:` and `worker-src` for the
engine and codec workers, plus the Clerk and Convex origins. Getting it wrong
breaks image loading or auth in ways that only show up in production. It wants
an ADR-sized think and a deploy-preview check, not a guess.

Everything else in that pass came back clean: **0 secret patterns** in the
shipped bundle across 9 checks, `.env*` gitignored and untracked, no
`dangerouslySetInnerHTML`, no `target="_blank"` without `noopener`, and the 12
npm advisories are all **devDependencies** that never reach a user.

## CLOSED at the engine level — #72 "paint lands on every layer" (2026-09-03)

Three sessions could not reproduce this. It is now driven and measured, and the
engine is **correctly scoped**.

Reached the engine through the React fiber tree (`stampToolRef`) on the running
app and ran the sequence directly, hashing every layer's PNG before and after:

| Step | Result |
|---|---|
| Start | 2 layers, active **id 1 (Photo)** |
| `select_all()` + `selection_to_new_layer(true)` | 3 layers, active **id 3** |
| Engine vs Layers panel | **agree** — no sync bug |
| `paint_down` → 10 × `paint_move` → `paint_up` | — |
| **Layers changed by the stroke** | **exactly one — the active layer** |

```
idx0 Canvas   644f4b5b4160e3d3 -> 644f4b5b4160e3d3   unchanged
idx1 Photo    644f4b5b4160e3d3 -> 644f4b5b4160e3d3   unchanged
idx2 Layer 3  8d184920ad379c8d -> c15e7e57e1dfc805   CHANGED (active)
```

Three independent confirmations now agree: the 08-28 per-layer hashing, the
code (`paint.rs:459` writes `&mut self.layers[active].buf.data`, and
`layer.rs:803` moves `self.active` on insert), and this live drive.

**So what was seen is compositing, not routing.** `selection_to_new_layer`
clones the ENTIRE source layer and clears outside the selection
(`selection.rs:605`), so the new layer is a **full-canvas buffer above the
source** — a stroke on it composites over every layer below and reads as "it
hit everything".

⚠️ **Caveat:** driven with `select_all()`, not a magic-wand partial selection —
the worker proxy exposes no rect/wand select. A partial selection still yields
a full-canvas layer on top, so the conclusion holds, but the one-action human
check is still worth doing: paint after a cut, toggle the new layer off, and
confirm the stroke goes with it.

**What remains is a UX question, not a bug**: should cut-to-layer produce a
full-canvas layer? That question is now filed as its own OPEN item below
(2026-09-06) rather than living inside a closed bug, where nobody looking for
open work would find it.

### Two probe traps, so the next person does not lose the time

- `begin_stroke` / `continue_stroke` / `end_stroke` is the **clone stamp**, not
  the paint brush. Used for a paint test it reports "no layer changed" and
  looks like a clean pass.
- The brush is
  `paint_down(x, y, size, color: &str, opacity, hardness, stab: &str)`. A wrong
  signature throws **`memory access out of bounds`** from the worker, not a
  type error — it looks like an engine crash and is a caller mistake.
- The engine handle from the fiber tree is an **async proxy**: every method
  returns a Promise. Forgetting `await` yields `{}` and an empty method list,
  which reads as "the engine is missing".

## OPEN — the layer rows want listbox semantics, and cannot have them cheaply (2026-09-01)

Found by the #10 pass, which fixed what a leaf could fix and stopped there.
`ReviewPanel.tsx` renders each layer as `<li role="button" tabIndex={0}>`.
#10 added `aria-current` so the active layer is announced at all — before, it
was a CSS class and nothing else.

The richer answer is `role="listbox"` on the container and `role="option"` on
the rows, which is what `aria-selected` actually requires. Two things block it,
and neither is a leaf:

| Blocker | Why it stops here |
|---|---|
| Roving tabindex + arrow-key navigation | a listbox that does not answer arrow keys is worse than no listbox — it promises a keyboard model it does not have |
| `role="option"` forbids interactive descendants | **each row carries six buttons** — visibility, rename, up, down, merge, duplicate, delete |

The second is the harder one: it is not extra work, it is a different row
design. Every row button would have to move out of the row — probably into the
Layers tool panel, where v8.38 already moved the mask controls for the same
reason. That is a UI decision, not an accessibility patch.

Until then `role="group"` is on the container, honestly: the rows are buttons,
so the implicit `list` role was claiming `listitem` children it never had.

## CLOSED 11-25-2026 — STALE: this repo cannot test a component, so no panel a11y is pinned (2026-09-01)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `@testing-library/react` is an app dev dependency and component and hook tests exist.

`@testing-library/*` is **not a dependency** and there are zero component tests
in `app/src` — every one of the 53 test files is a pure-module test. So the
#10/#64 attributes just shipped with no assertion behind them, and the same
was true of #78 in August, which was filed as a coverage gap for exactly this
reason and has not moved since.

Adding React Testing Library is a new dependency and an ADR trigger, so it
cannot ride along on an accessibility fix. It is worth a sitting of its own:
the layer panel, the tool panels and the master bar are all now carrying
a11y attributes that nothing can regress-test, and the count only grows.

Playwright can reach these — the `imagehorse-qc` spec already drives the real
DOM — so the cheaper path may be an e2e assertion rather than a unit harness.
Either way it is a decision, not a chore.

## CLOSED 11-25-2026 — STALE: the marketing architecture page promises a service worker that does not ship (2026-09-01)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `Architecture.tsx` now says the service worker ships dark, and describes the engine worker and codec worker.

Found by the v8.62 docs catch-up, which was scoped to flag marketing drift and
not touch it — public copy is a human call. Four findings on
`marketing/src/pages/Architecture.tsx`:

| Line | Says | Reality at v8.61 |
|---|---|---|
| 134-135 (**visible copy**) | "a service worker that precaches the shell and the WASM binary" | never on in a shipped build — `__IH_SW_MODE__` defaults `"off"` |
| 83 (source comment) | "There is no service worker in a shipped build" | **correct** — and it sits 50 lines above the copy that contradicts it |
| 113 | "Codec worker — encode · thumbnail · OffscreenCanvas" | the **engine worker** owns the OffscreenCanvas, not the codec worker |
| 115 | "rayon worker pool — planned, gated on COOP/COEP" | measured and **rejected** (8-31× slower), preserved as tag `negative-result/rayon-wavefront` |
| — | no mention of the engine worker anywhere | it has been the default engine since v8.32 |

The first row is the one that matters: a visitor reads a shipped feature that
does not exist, and somebody already left a comment on the same page warning
about exactly this failure mode. The last row is the bigger omission — the
page describes the architecture and is missing its largest structural fact.

## FIXED 11-25-2026 (`chore/parking-lot-1125`) — 13 broken in-page anchors in docs/archive/Refactor-Playbook.md (2026-09-01)

> **Fixed 11-25-2026:** The 12 broken TOC links in `docs/archive/Refactor-Playbook.md` now match the suffixed slugs; all 15 resolve.

Its table of contents links `#0-the-one-rule`, `#2-color--theme-tokens` and
eleven more, but the headings carry `[generic]` / `[IH conventions]` suffixes
that GitHub folds into the slug — so every TOC link lands nowhere. Pre-existing,
and the file is archived (`docs/archive/README.md`: "Nothing in here is a
reference"), so the v8.62 link sweep left it alone. Fix is mechanical: either
strip the suffixes from the headings or write the anchors to match them.

The sweep itself is clean — 181 relative links across 80 tracked `.md` files,
0 broken. This is anchors only, in one archived file.

## FIXED 11-09-2026 (night/1109-text-one-step) — a fresh text commit with the shadow ON is still two undo steps (2026-08-28)

v12's gestures (ADR-088) made the "real fix" below unnecessary: a snapshot can
now cover several ops. `commitText` joins every setter into the add's step
(`lib/commitSteps`): face, box, align, shadow, outline. A fresh text with the
shadow on, an outline and Center is one "Add Text" and one Ctrl+Z, in the
session and after a reload by the op log or the archive
(`e2e/text-commit-one-step.spec.ts`, red before: Add Text + Text Shadow + Text
Stroke). `e2e/archive/release-1102.spec.ts` still expects the old two steps; it
is an ignored one-off sweep.


Found by the shapes user-testing session, via the QC text spec going red the
moment Ctrl+Z stopped being double-bound. Measured with `history_labels()` on
the production build:

| Commit | Before | After this session |
|---|---|---|
| fresh text, shadow **off** (the default) | `Add Text` + phantom `Text Shadow` = **2** | **1** |
| fresh text, shadow **on** | `Add Text` + `Text Shadow` = **2** | still **2** |

The off case was a comparison bug (`set_text_shadow` compared dormant color /
alpha / offset while the shadow was invisible on both sides) and is fixed in
the engine. The on case is structural: `commitText` is `add_text_annotation`
followed by three setters, each of which is its own snap, and the op log's
undo steps back ONE op per snapshot ("one op ↔ one snapshot" lockstep in
`try_oplog_undo`). Folding the snaps into one is not enough — the ops would
still be two, and the second op-log undo would pop a snapshot belonging to an
earlier action.

The real fix is an engine-side compound: `add_text_annotation` taking the
shadow (and box) params, OR a `begin/end_compound` that also defers the
`oplog_sync_annotations` diff so ONE `TextAdd` op carries the whole thing.
Either changes the recorded op stream, so it is a `tiles` replay-parity
change, not a quick one. Filed, not built.

## PARTLY RESOLVED 12-16-2026 — Color Overlay does not survive a reload (2026-08-28)

**The reload row is fixed for both, in one change, as asked below:** the
autosave carries each layer's mask and Color Overlay, live and in every undo
step (capture v4, the archive's MASK section, `lib/layerStyles.ts`; ADR-041's
amendment), and a photo switch keeps them too. It is not a Dexie migration:
the edit record is the raw `image-horse-edits` store, where optional fields
need no version (the `font_id` precedent). **The `.ora` row: RESOLVED 12-16-2026**,
with export drawing a layer's mask and overlay into its `src` and keeping both
editable in `imagehorse:` attributes (docs/07-OpenRaster.md, amendment).


The Layers → Color Overlay style shipped session-lived, exactly like the layer
MASK it sits under: `push_restored_layer` sets both `mask: None` and
`overlay: None`, because the layer archive carries pixels + annotations only.
Undo/redo DO reverse it (the style rides on `Layer`'s `Clone` into every
snapshot) — it is only the reload boundary that drops it.

| Boundary | Mask | Color Overlay |
|---|---|---|
| undo / redo | survives | **survives** |
| merge down / flatten | baked | **baked** |
| PNG/JPEG export + thumbnail | honoured | **honoured** |
| **OpenRaster (.ora) per-layer export** | **lost** (kept since 12-16-2026) | **lost** (kept since 12-16-2026) |
| reload | **lost** (kept since 12-16-2026) | **lost** (kept since 12-16-2026) |

The `.ora` row is the same root cause as the reload row: `get_layer_png(i)`
returns `layer.buf` — raw pixels — while the flat composite paths all route
through `render_layer`, which applies mask then overlay. Verified in code
2026-08-28, not inferred. It is pre-existing behavior for masks; Color Overlay
simply inherits it.

Not fixed here: persisting either one is an IndexedDB schema change, so it goes
through the `dexie-migration` skill, and it should carry BOTH in one migration
rather than adding a second half-persisted style. Filed, not built.

## RESOLVED 09-26-2026 (#247) — three `max-lines` pins are now stale by 5, 9 and 32 lines (2026-08-28)

**Checked 11-18-2026:** #247 turned the pins into errors at measured sizes, and all three files now sit at or under their caps in `eslint.config.mjs`: AppShell 3,112 of 3,112, the contract test 1,027 of 1,027, `useDrawingTools` 947 of 954.

Color Overlay pushed two pinned files past their 2026-08-27 baselines:

| File | Pin | Now | Over by | Why |
|---|---|---|---|---|
| `app/src/app/AppShell.tsx` | 3806 | 3811 | **+5** | the `layerOverlay={{…}}` prop block at the composition root |
| `…/engineAsyncMigration.contract.test.ts` | 1015 | 1024 | **+9** | that gate REQUIRES a documented comment when its count moves (122 → 125) |
| `app/src/hooks/useDrawingTools.ts` | 1173 | 1205 | **+32** | the shapes key handler grew Delete/Backspace and the pending-aware Ctrl+Z (same day, second session) — it is the hook that owns the pending edit, so this is where they go |

Both are `warn`, and the lint gate is errors-only, so nothing is blocked. **Do
NOT raise either pin** — that is the one move the ratchet exists to prevent.
They come back under on their own when AppShell's next extraction lands and the
pin is lowered in that commit.

For contrast, the Rust twin went the right way in this session:
`src/lib.rs` 5213 → **5183** (`Layer::from_snapshot_pixels` collapsed the two
hand-built snapshot layers), and `scripts/guardrails.sh` was lowered to match.

## CLOSED before it was filed — `oplog_v3_resume` `required-features` (2026-08-17)

Found independently on the perspective branch and on master, the same day.
`tests/oplog_v3_resume.rs` had no `[[test]]` block, so `cargo clippy
--all-targets` (no features — what the pre-push hook runs) tried to compile it
featureless, where `stamp_tool::ops` does not exist.

| Command | Before the fix |
|---|---|
| `cargo test --features tiles,patchmatch` | passed |
| `cargo clippy --all-targets` (= the hook) | **failed to compile** |

**Already fixed in v8.41 (`261f661`) — the push hook caught it there first.**
Recorded only because the two fixes were byte-identical in the block and
differed only in comment, and the perspective branch took master's. Nothing
outstanding.

## CLOSED 11-25-2026 — STALE: the sub-mode axis has a THIRD hand-written copy (2026-08-17)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `activateSubTool.ts` delegates to `selectModeOf`; no third copy is left in `routeState.ts`.

Found while wiring Perspective's routing. `routeState.ts`'s `modeOfActiveTool`
is a `switch` mapping each ToolType to the store field holding its sub-mode —
which `toolModes.ts`'s `MODE_ACCESS` already knows, exactly and reactively.

A tool missing from that switch does not fail loudly: it returns `undefined`,
and `subToolForToolMode` then falls back to the group's FIRST live sub-tool. So
`#/edit/perspective` silently lit Distort, and the hash round-trip rewrote
itself. Caught by `hash -> state -> hash is identity for every live sub-tool`,
which is the only reason it did not ship.

Derive it from `MODE_ACCESS` instead. Not done here: it touches every tool's
routing and this session was scoped to one tool.

## CLOSED 11-25-2026 — STALE: Perspective does not warp SHAPE annotations (2026-08-17)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `set_shape_perspective` exists, with `tests/shape_perspective.rs` (circles too).

Named in ADR-034, deliberately not built. Text warps non-destructively; shapes
do not. A homography maps straight lines to straight lines, so a rect's four
mapped corners are exact and lines/arrows/polylines/pen paths are just their
control points — but a circle becomes a conic needing polygon approximation,
and the shape render path has no tile cache to warp the way text does.

## ✅ FIXED 2026-09-20 (ADR-060) — a dragged text box does not survive a reload (2026-08-14, PRE-EXISTING)

Found while smoke-testing v8.41's box height; **it is v8.40's bug, not v8.41's,
and that is measured rather than assumed.**

| Build | before reload | after reload |
|---|---|---|
| master, v8.40 code, untouched | `wrap_width` **340** | **0** |
| v8.41 (this work) | `wrap_width` 178, `box_height` 365 | **0 / 0** |

The control build is what makes this reportable: master was stashed to, rebuilt,
served on its own port, and driven through the same steps. v8.40's headline
feature — drag the box, the words rearrange — is undone by a refresh.

**Where it is NOT.** The engine and the codec both carry the box correctly:
`tests/oplog_v3_resume.rs` drives the real `oplog_restore` entry point and gets
`wrap_width` and `box_height` back, including from bytes written by a v3 writer.
So the loss is above the engine, in which resume path actually runs.

**The likely mechanism, unconfirmed.** `useImageSession` prefers
`restoreFromOplog` and falls through to the archive path (`loadFromSaved` →
`restoreLayerStack` → `restore_text_annotation`) when it returns false. That
fallback hardcodes **0** for both box axes — layer JSON has never carried them,
which is filed as ADR-024-F7. On the origin measured, `opLogs` and `keyframes`
were both EMPTY, so the archive path is the one that ran. That is consistent
with the observation but does not prove it is the only way to get here; the next
session should instrument which branch fires before fixing either.

⚠️ Note the trap this nearly set: driving the v8.41 build against a
master-written database looked like a migration fixture and was not one — with
no op log in that origin, only the archive path was exercised. **An absent
fixture reads exactly like a passing one.**

### Closed 2026-09-20 — and the "likely mechanism" above was only half of it

ADR-060. The unconfirmed guess was right about the archive path and **wrong that
it was the only loss**. There were two, either of which loses the box on its own:

| # | Where | What it did |
|---|---|---|
| a | `Op::TextEdit` apply (src/ops.rs) | REPLACED the annotation. `wrap_width`, `box_height`, `perspective` and `font_id` are `#[serde(skip)]`, so the payload cannot carry them and they decoded as defaults. Replaying a captured PRODUCTION log: cursor 3 = serif/299, cursor 4 (`TextEdit`) = `""`/0. `Op::ShapeEdit` had the same latent defect. |
| b | `stripLiveAnnotations` + `restore_text_annotation` | The archive stripper was an allowlist without the three axes on it, so they had never reached disk at all — and the restore signature had nowhere to put them if they had. |

So "fix the archive path" alone would still have lost the box on any origin that
DID have an op log, and the merge alone would still have lost it on any origin
that did not. Both halves shipped together.

**No op-log version was taken** — the wire layout is unchanged, so `v9` stays
free for #187, and every v7/v8 log already on disk replays better with no
migration step. Measured on the v7 fixture: `wrap_width` 0 → 338.

Fixed by: `TextParams::carry_skipped_from` / `ShapeParams::carry_skipped_from`,
`stripLiveAnnotations` becoming a denylist, and three new arguments on
`restore_text_annotation`. Pinned by `tests/oplog_v8_text_settings_replay.rs`,
`tests/oplog_v7_v8_fixture_resume.rs` and
`app/src/lib/textBoxSurvivesReload.test.ts`.

### Still open, carried out of the same session

- **A box drag before the first save stops the op log from EVER being
  persisted.** Observed 2026-09-20, three runs: with the drag, no manifest row
  and no chunk row for the whole session; the identical run without it persisted
  `TextAdd + TextFont` within the debounce. One variable, contrast measured,
  mechanism NOT isolated. It no longer loses the box (the archive path carries it
  now), but it costs cross-reload undo depth, so it is worth chasing.
- **The text corner quad is carried and restored now, but nothing exercises a
  warped text through a real reload** — `perspective` rides the same three new
  arguments on faith from a unit test, not from a browser.

## The v8.34 brush fix was never applied to the other brushes (2026-08-14) — clone stamp AND blur NOW FIXED

Diagnosed during the shapes/text-box session ("all of the brushes are still too
slow on the live website"); the clone stamp and then blur/pixelate/redact were
fixed the same day at Chris's request.

v8.34 fixed the paint brush by changing the INPUT pipeline, not the engine: at
most one engine call in flight, newest-position-wins on the unsent ones, and one
flush per animation frame. That took a 1.4 s stroke from **17.0 s** of banked
ink lag to **0.26 s**. The cause it removed was structural, not specific to
paint — the pre-worker engine BLOCKED the main thread, so the browser coalesced
pointer events down to the engine's service rate for free; a worker yields
instead, so a real mouse's 120–420 Hz now reaches the port unthrottled and the
FIFO fills with obsolete cursor positions.

| Tool | In-flight gate | Newest-wins | Flush per rAF | State |
|---|---|---|---|---|
| Paint / eraser / mask (`usePaintTool`) | yes | yes | yes | **fixed v8.34**, migrated onto `lib/strokeCoalescer.ts` 2026-08-17 |
| Clone stamp (`useCloneStamp`) | yes | yes | yes | **✅ FIXED v8.41** via `lib/strokeCoalescer.ts` |
| Blur / pixelate / redact (`AppShell.blurMove`) | yes | yes | yes | **✅ FIXED v8.41** via `lib/strokeCoalescer.ts` |

**The shared scheduler now EXISTS**: `app/src/lib/strokeCoalescer.ts`, the
v8.34 trio extracted as a plain testable factory (`strokeCoalescer.test.ts`
pins one-in-flight, newest-wins, one-flush-per-rAF, the hidden-tab rAF-gate
reset, and recovery from a rejected/timed-out port call). The clone stamp is
its first consumer.

**Clone stamp fix, measured** (production builds, served on fresh ports, 600
`dispatchEvent` mousemoves spin-paced at 420 Hz over a 1,426 ms stroke, drain =
time for a call posted at mouseup to clear the port FIFO):

| Brush | Before drain | After drain |
|---|---|---|
| 200 px | **10,754 ms** | **142 ms** |
| 20 px (default) | 165 ms | — (bounded by construction) |

**Blur fix, measured** (same probe, default 32 px size — the panel's max is
128, so the before-number scales up from here):

| Metric | Before | After |
|---|---|---|
| Drain after a 1,426 ms stroke | **2,509 ms** | **492 ms** |
| Scaling | linear with stroke length | **constant** stroke-end cost |

The queue only grows when per-move cost × event rate exceeds 100% duty — clone
at the default 20 px costs ~0.27 ms/move and kept up, at 200 px ~20 ms/move and
banked ~11 s; blur at its default 32 px already costs ~6.6 ms/move (275% duty),
which is why it lagged at EVERY size. Blur's after-residual (~0.5 s) is one
in-flight move + the stroke-end flush/sync — bounded, not accumulating. The old
handler also flushed per changed move with NO rAF gate, so its before-number
includes that traffic. `blurUp` additionally gained the stroke-end direct flush
paint and clone both have (op-log publish + the hidden-tab rAF latch).
Engine-verified for both fixes: the coalesced stroke changes the composite
hash, history label lands ("Stamp 1" / "Blur"), undo removes it, redo restores
byte-exactly. Pixelate and redact share blurMove (mode picked at `effect_down`),
so all three modes are covered by the one fix.

**Paint migration — ✅ DONE (2026-08-17, post-v8.41).** `usePaintTool` now
routes through `lib/strokeCoalescer.ts`; the inline original is deleted, so
there is no second implementation left to drift. All three stroke consumers
(paint, clone stamp, blur/pixelate/redact) are on the one module.

Re-measured with the 420 Hz flood, as this entry required — 600 synthetic
mousemoves spin-paced at 420 Hz over a 1,429 ms stroke, production build,
drain = mouseup → Undo goes live:

| Build | Drain |
|---|---|
| inline original (control, stashed migration) | 21 ms |
| shared coalescer (3 runs) | 13 / 30 / 33 ms |

**Indistinguishable within run-to-run variance — read this as "no regression",
not as an improvement.** The point of the number is that it is still in the
tens of milliseconds and bounded, against paint's 17,000 ms pre-v8.34 history.
Control-tested by stashing the migration and re-measuring the same build shape,
not by comparing against a remembered figure.

**Still owed:** nothing on the brush arc.

⚠️ Probe lessons, hard-won twice now: verify against the SERVED production
bundle; drive floods with `dispatchEvent` at hardware rates (`page.mouse` paces
~25 Hz and reports everything clean); and **a hidden tab throttles `setTimeout`
to ~1/s — pace probes with spin-waits or MessageChannel yields, never timers**,
or the flood itself crawls and reads as a >30 s backlog that does not exist.

## ADR-024 — found during a12.3 gate 1 (2026-08-13, v8.28)

- **✅ CLOSED in v8.30 — the mid-session kill-switch gap, and it was worse than
  this entry said.** The entry (written v8.28) recorded that flipping
  `ih_engine_worker=0` mid-session made "the blit die with `IndexSizeError`".
  Re-measured on the production build before fixing: the throw happens **inside
  render**, so React unmounted the entire tree — **`#root` empty, 0 children,
  the whole app gone**, not a blank canvas. The reverse flip (`=1` on a local
  document) posted into a null port and froze the canvas.

  Root cause was one line: `blitLiveEngine` believed the FLAG, which can change
  at any moment, about a document whose ENGINE cannot follow it. It now branches
  on `livePort` — where the engine actually lives — which cannot be stale
  because it is the thing that owns the engine. Both directions are safe, the
  three comments that overclaimed are corrected, and
  `canvasSurfaceKey.contract.test.ts` pins it (mutation-tested: restoring the
  flag branch turns both new guards red).

  **The honest behavior, now stated everywhere:** `ih_engine_worker` takes
  effect on the NEXT LOAD, like `ih_tiles_flush` / `ih_oplog_undo` /
  `ih_patchmatch`. A mid-session flip is inert — the app keeps working, the
  canvas stops updating until reload. Verified in the browser both directions.

- **ADR-024-F1 — Live mode migration, the feature that was NOT built (successor
  to the above).** Numbered 2026-08-13 so it stops living only in a `port.ts`
  comment. Making a flip take effect immediately means moving the document
  between threads: pull the composite (or working copy) and the op log out of
  the worker, construct a local `Tool`, load the pixels, restore the log, and
  swap `toolRef.current` atomically. `capture_state()` and `oplog_encoded_ops`
  already exist and do most of it. This is a genuine feature with its own
  session, and ⚠️ **if any part of it starts to look like a persisted-format
  change, it needs an ADR plus the `dexie-migration` skill** — not a night job.

- **ADR-024-F2 — the cheaper alternative, worth considering before F1: make the
  mode a per-tab CONSTANT.** Read `ih_engine_worker` once and have
  `createLiveEngine`, `canvasSurfaceKey` and the canvas helpers all use that
  snapshot. A mid-session flip then does literally nothing until reload — true
  by construction rather than by careful branching, and it retires a11.3's
  keyed remount as unnecessary. Rejected for v8.30 only because it changes what
  the existing flag-driven tests can drive (they stub `localStorage` after
  import) and reverses an a11.3 design decision, which deserves an ADR note
  rather than a one-commit night.

- **Eight contract tests anchor their source-walk on `process.cwd()`, so they
  read NOTHING when the suite is launched from the repo root.** Measured:

  | launched from | `process.cwd()` | files the walk sees |
  |---|---|---|
  | repo root (`pnpm test`) | repo root | **0** |
  | `app/` | `app` | 236 |

  `<repo>/src` is the Rust crate and contains no `.ts`, so `walk()` returns an
  empty list and every assertion over it passes vacuously — no error, no skip.
  Affected: `engineAsyncMigration`, `canvasSurfaceKey`, `canvasGeneration`,
  `engineOwnership`, `canvasIdentity`, `textMetricsCache`, `batchExportPlan`,
  `toolSurfaces`, `deletePhotoOriginals`.

  ⚠️ **This did not mask anything today** — the suite passes identically from
  either directory (525 tests), and none of these guards models the worker's
  wire format, so none of them could have caught the v8.28 defects. It is a
  latent weakness, not the cause of anything. The fix is one line per file:
  anchor on `fileURLToPath(new URL(".", import.meta.url))` the way
  `captureMarshal.contract.test.ts` now does.

## Engine

- **Layers clip to canvas bounds at commit.** Layer buffers are
  canvas-sized (`Layer::new(id, name, self.width, self.height)`), so
  `commit_paste_preview` → `paste_region` permanently discards pixels
  outside the canvas. The paste-placement flow now fit-scales oversized
  pastes *before* commit (both import paths), but once committed, any
  content scaled/moved beyond the canvas edge is unrecoverable —
  "Resize Layer" only re-seeds from the clipped buffer. True fix:
  per-layer bounds + offset in the engine (Photoshop-style), which
  touches composite, masks, history, and persistence. Big change —
  needs its own session (Silas + a roadmap entry, see
  docs/Engine-Roadmap.md).

## CLOSED 11-25-2026 — STALE: ADR-024 — a12.3 gate 1, and why it cannot be automated here

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The engine worker has been the default since v8.32, so this gate is history.

- **✅ "Loading your workspace…" is SOLVED — and it was never a bug.**
  A **backgrounded tab gets ZERO `requestAnimationFrame` callbacks**
  (measured: 0 frames in 3,856 ms with `document.hidden === true`), and
  framer-motion drives every entrance and exit off rAF. So they all freeze
  mid-flight: the splash's exit never completes and the node stays mounted,
  and the tool sidebar's entrance parks it **off-screen at `left: -44`** —
  which is why automated clicks on the tool rail silently miss.
  Instrumenting all six steps of AppShell's boot showed it completing in
  ~2 s, `setBooting(false)` included, while the splash was still on screen.
  It is not sign-in, not Convex, not gallery size, not storage; those were
  all guesses and all wrong.

- **a12.3 gate 1 therefore cannot be run from an automated hidden tab.**
  The only thing that remounts the canvas is crossing the **Batch** boundary
  (a11.1 measured this), that needs a real click on the tool rail, and the
  rail is off-screen. Three routes were tried and all failed for this one
  reason: hash routing (`#/batch` does not change `activeTool`), a direct
  click, and flipping the flag to force a11.3's keyed remount.
  **What it needs: a foregrounded window.** Everything else about gate 1 is
  ready — the rejection now REPORTS rather than returning silently, and a
  contract test requires both the guard and the report.

## CLOSED 11-25-2026 — STALE: ADR-024 — leftovers from the conversion arc

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `syncOplog` was removed on 10-14-2026 (the engine-async contract test records it).

- **`syncOplog` is nine engine reads per flush, for a diagnostics panel.**
  `flushToCanvas` calls it on every flush and `registerOplogStats` stores
  the result in a module variable that only `useDiagnostics` reads. Behind
  the worker that is nine round trips per frame — roughly 0.9 ms of a
  16.7 ms budget spent answering a question nobody is looking at unless the
  diagnostics window is open. Converted faithfully in v8.22 and deliberately
  NOT redesigned; the honest options each change behavior: one
  `capture_oplog_stats()` on the Rust side (the a3/a5 atomic-capture
  pattern), throttling to a few Hz, or only running it while the panel is
  open. **Read Stage 5's frame timeline with this in mind rather than
  blaming the architecture.** `tryTilesFlush` has the same shape at 3 reads.

## CLOSED 11-25-2026 — STALE: ADR-024 — a10 blocks a12, and the ADR said otherwise

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The worker shipped and the ADR was corrected in place.

- **a10 (the hot-path bucket) is a PREREQUISITE for turning
  `ih_engine_worker` on, and ADR-024 line 84 claimed Stage 4 was "gated on
  Stage 3.5 alone".** Found 2026-08-12 opening a12; the ADR is corrected in
  place. The migration ratchet counts value-consumed sites only, so a gate
  at its floor of 5 says nothing about category C — and **15 of its 18 sites
  consume a value synchronously.** Flip the flag today and `lasso_active()`
  returns a Promise (`!Promise` is false, the guard stops firing),
  `get_pixel_region` is indexed and yields `undefined`, and
  `if (changed)` in `usePaintTool` is true on every pointermove.
  a12.1's wiring can be built behind the flag but **cannot be verified** —
  all three a12.3 gates need the flag ON, and the cross-implementation
  matrix dies on the first lasso drag.
  **Latency is NOT the objection** — `docs/15.1-Engine-Worker-Feasibility.md`
  measured a 0.100 ms median round trip (0.6% of a frame) and says so in its
  headline. The real work is that an async per-move handler can overlap
  itself (the v8.19 `finish()` shape), plus three sites needing restructure
  rather than an await: `get_pixel_region` (indexed), `usePaintTool`'s
  ternary, and `isLogTrustworthy` (a second already-async caller, the v8.2
  finding).

## UI

- ~~**PenOverlay needs a pending state — the last step of ADR-024 Stage
  3.5.**~~ **DONE, v8.19.** The gate reached its floor of 5 and Stage 3.5
  is complete; Stage 4 is no longer gated on anything but the decision to
  flip `ih_engine_worker`. Built as designed
  (`docs/pen-overlay-async-design.md`, now marked BUILT with the three
  deviations and the gesture results). Two things worth carrying forward:
  the guards live in `features/canvas/penPath.ts` because they needed
  tests and this repo has no component-render harness; and
  `CanvasArea`'s `onPenCommit` was typed `=> void`, which would have
  swallowed the Promise **without tsc complaining** — a `void` return
  slot is not proof that nothing is consumed.

- **No-change re-edit commit pushes a redundant undo snapshot — now
  visible on the pen too.** Holding `Enter` on a selected pen path adds
  one `Edit Pen Path` step per repeat (12 presses → 1 `Add` + 11
  `Edit`). Pre-existing and the same root cause as the text-annotation
  entry further down: the commit path always snapshots instead of
  skipping when nothing changed. Cosmetic undo-depth noise, not data
  loss; measured during v8.19's browser run.

- **Three modal primitives** (`ui/dialog`, `Modal`, `SmallDialog`) —
  converging on `ui/dialog`. (Carried over from CLAUDE.md known debt;
  v7.1 did the first convergence pass.)
- **Idle "Paused to save power" dialog can stack under another open
  modal** (e.g. the import-choice dialog). Its backdrop sits above the
  lower modal's buttons while its own Continue button is aria-hidden
  behind the top modal. A human can still click Continue, but it's
  awkward and breaks a11y tooling/automation. Consider suppressing the
  idle pause while any modal is open, or always rendering it topmost.

## From the 2026-07-10→11 night run (tile-wiring + persistent-undo, ih-wire)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: `app/src/lib/dexie/USAGE.md` documents the `opLogs` / `keyframes` / `oplogManifests` tables, and the unused `--shadow-sm/md/lg` tokens are gone (0 `var()` uses in the built CSS). Still open: the product and engine rows.

- **Suppress snapshot pushes while the op log is healthy** — the actual
  memory win of op-log undo; needs dogfooding confidence first (ADR-013
  consequence).
- **Ops for pixelate/redact dabs + clone stamp** — currently unrecordable;
  one of them breaks the log for the session (by design, hash fallback).
- **Multi-layer op model** — op-log undo/persistence is single-layer only
  (user's scope call); default imports are 2-layer (canvas+photo), so the
  log only activates after Remove Canvas or for Blank Canvas docs. Decide:
  treat canvas+photo as in-scope, auto-flatten, or accept.
- **Keyframe GC** — interior keyframes accumulate on disk per photo
  (bounded by rewrite-on-branch, but ADR-006's pre-mortem is about exactly
  this). Refcount or idle sweep once tiles/branches share blobs.
- **docs/architecture.md doesn't exist** — the night spec assumed one;
  create it or point the persistence docs elsewhere.
- **Op Log diagnostics gauge lags one flush** (stats read at flush;
  paint_up records after the stroke's last flush). Cosmetic.
- **dexie/USAGE.md** — add a section for opLogs/keyframes + the
  oplogPersistence module.
- **BUG (user-reported 2026-07-11):** switching from the Stamp tool to
  Clone Stamp leaves the last stamp item still selected — stale stamp
  selection carries across the tool switch. Reproduce: pick a stamp item,
  switch to Clone Stamp, observe selection state.
- ~~FIXED in v7.17 (711f5f1)~~ **BUG (found by the real-gallery check, 2026-07-11 ~4:45am): the gallery
  manifest auto-clear is too eager.** AppShell's persist effect deletes the
  manifest whenever `photos` transitions non-empty → empty in a session
  (meant for Delete All). During the check, wasm rebuilds under the live
  dev tab (vite reloads + two 30s renderer freezes) drove that transition
  and WIPED the real gallery manifest. All 46 originals + 3 edit archives
  intact; only the gallery list was lost. Fix direction: clear only on an
  explicit user deletion (flag from Delete All / remove-last-photo), never
  inferred from a length transition. Recovery plan in ih-wire/SESSION_LOG.
- ~~FIXED in v7.17 (90d7641 — keyframes moved to the engine's byte-exact
  PNG codec; verified live incl. transparency)~~ **BUG (real-gallery check
  round 2, 2026-07-11 ~5:30am): restored base keyframe shows pixel
  corruption** (dashed white streaks) and dropped the
  pre-log strokes on an archive-restored photo — the recorded op itself
  restored and undid correctly. Prime suspect: the JS PNG round trip in
  oplogPersistence's default codecs — `createImageBitmap` was called
  WITHOUT `{ colorSpaceConversion: "none", premultiplyAlpha: "none" }`, so
  Chrome may color-convert/premultiply on decode (the Rust-side round trip
  is proven byte-exact; the JS codec layer is the untested seam). Second
  suspect: keyframe0 capture timing on loadFromSaved docs. Fix + a
  Playwright codec byte-round-trip test BEFORE any flag ships. (Protective
  action taken: that photo's oplog rows were purged; it loads from its
  clean archive.)
- ~~FIXED in v7.17 (90d7641 — history_labels synthesizes from ops)~~
  Cosmetic: history panel/status after an op-log restore.
- **Text box lingers on tool switch** (found during the v7.21 Stage-0
  fix): leaving the Text tool with an open typing box neither commits
  nor closes it — the box floats over the next tool's mode. Same
  teardown family as the v7.18 stamp fix; commit-on-deactivate in
  useTextTool is the likely shape.
- **No-change re-edit commit pushes a redundant undo snapshot** —
  re-opening a text annotation and committing without edits still adds
  an "Edit Text" history step (update_text_annotation always snaps).
  Cosmetic undo-depth noise; skip the snapshot when all fields match.
- **Text overlay WYSIWYG for background kinds (rect/bubble)** — the
  v7.21 ink-anchor mapping covers plain text only; bubble/rect text
  anchors the tile, and the overlay preview doesn't mirror the engine's
  bg padding/tail geometry. Align when the text tool gets its
  ToolModeToggle session.
- **STASHED (user, 2026-07-12 — for a future session): URL parameters
  / fragment (hash) routing.** Deep-link app context via URL params or
  hash routes — tool, sub-mode, possibly settings pane. User note:
  "maybe I should have added this before the Alt+, tool" — i.e. the
  command palette's jump-to-tool actions and any routing layer should
  share one canonical tool-addressing scheme; design them together so
  the palette's run() actions become route navigations (or vice versa).
- **Dead shadow tokens shadowing Tailwind's namespace** — `--shadow-sm`,
  `--shadow-md`, `--shadow-lg` in `:root` (styles.css) have ZERO consumers
  (grep across css/ts/tsx). They also *look* like they should drive the
  `shadow-sm/md/lg` utilities but don't (Tailwind v4 only mints utilities
  from `@theme`) — exactly the trap that left `.shadow-panel` inert for
  who knows how long. Delete them; keep `--shadow-panel`, which is real and
  now theme-scoped. Not done in the elevation pass to keep that diff to one
  target.
- **STASHED (user, 2026-07-12): Alt+, palette visual redesign** — move
  off the stock shadcn Command look: search input sized to the same
  H×W as the Settings panel's top search bar; padding similar to
  Windows 11 Start; a "top 10 most used" section (Win10-Start-style)
  above the keystroke/search results section. (The Recent group from
  v7.20 is the seed of the most-used section — needs usage counts, not
  just recency.)
- **Work the `exhaustive-deps` backlog down** — v7.42 wired a real ESLint
  flat config and fixed every error, but left 57
  `react-hooks/exhaustive-deps` warnings plus 5
  `react-refresh/only-export-components` visible on purpose. They are not
  autofixable in any safe sense: rewriting a dependency array changes when
  an effect re-runs. Work through them deliberately, a few per session, not
  in one pass.
- **Turn on the entropy/drift rules with a ratchet baseline** — `max-lines`
  and friends are the tripwire that would catch the next AppShell. Left off
  in v7.42 so the current AppShell wouldn't drown the signal on day one.
  Needs a recorded baseline to ratchet down from.
- **Decide on the React Compiler rule set** — `eslint-plugin-react-hooks` v7
  ships 17 rules in `recommended`, not the classic 2. Measured against this
  codebase: 123 problems / 66 errors (`refs` 35, `set-state-in-effect` 18,
  `purity` 10, `static-components` 2, `preserve-manual-memoization` 1).
  Genuine correctness rules; needs a session, not a flag flip.
- **`remove_object` returns `false` silently when `composite_cache` is
  cold** — real latent bug found while investigating Magic Eraser, and
  independent of fill quality. The caller can't distinguish "nothing to
  remove" from "cache wasn't warm", so a legitimate removal looks like a
  no-op. Fix when the Magic Eraser session resumes; noted in ADR-018's
  follow-up section.
- **Magic Eraser: the fair test hasn't been run yet** — the fill runs and
  lands (`removed: true`, genuine PatchMatch output), so the plumbing
  works and there is no wiring bug. But the only mask tried so far is an
  X-stroke, which covers roughly a fifth of the object and therefore
  copies the object back into its own hole — worst-case input, not a
  verdict. The untested case is a GENEROUS full-object mask: trunk, all
  fronds, plus a margin of sky. Run that before drawing any conclusion,
  and record no pyramid verdict until it has run. Worktree:
  `~/ai-repo/ih-magiceraser` (rebase onto master first — the `eraserMode`
  lift it was blocked on shipped in v7.40).

## From the Select-split session (2026-07-23, feat/selection-boolean-ops)
- Marching ants visible across ALL tools (Photoshop behavior) — currently only on the Select tool.
- Freehand lasso kind — engine polygon rasterizer exists via lasso_close; needs a drag-gesture UI.
- Sidebar height with 11 tiles at small windows — measure before tool #12 (see ADR-021 pre-mortem).
- Regression test for useEffectiveTool's unmatched-tool fallthrough (it hands drags to the clone stamp — the select case was nearly missed).
- Marquee preview overlay styling + additive/subtractive ants tint — combineHint is consumed by the cursor now, the ants tint is still Chris's design.
- Edge-definition drift: edge-aware wand walls on RAW Sobel magnitude, magnetic lasso normalizes against the image's peak (edges.rs edge_cost_map). "One definition of an edge" is currently two. Align the wand to the normalized form.

## From imagehorse-qc run 2 (2026-07-24, v7.44-46 gate)
- **`ShortcutModal` still lists 10 tools — Select (`S`) is missing.** A v7.44
  regression: `app/src/components/ShortcutModal.tsx:14-23` hard-codes the
  bare-key list and was last touched in v7.39, so the Select shortcut is
  undiscoverable in the one place users look it up. This is the 4th
  hand-maintained statement of the shortcut contract (TOOL_BY_KEY,
  toolConfig.shortcutKey, AppShell TOOL_SHORTCUT, ShortcutModal) and the only
  one no test covers — `useKeyboardShortcuts.test.ts` cross-checks the first
  two. Fix the entry AND extend the contract test to cover the modal.
- ~~**Esc does not dismiss the shortcuts modal**, and it has no `role="dialog"`,
  no `aria-modal`, and no focus trap (bespoke `motion.div`, not `ui/dialog`).
  Alt+/, the X button, and a backdrop click all close it. Pre-existing since
  v7.39. Folds naturally into the "converge on `ui/dialog`" modal-primitive
  consolidation already parked above.~~ **RESOLVED 2026-07-30 (NIGHT JOB III)** —
  rebuilt on `ui/dialog`; all five close paths and the trap verified in a
  browser against the production build. One bespoke overlay fewer.
- **Auto Compress / Resize has never been in History, and the reason is
  architectural — not an oversight.** `handleAutoCompress`
  (`AppShell.tsx:1909-1961`) never touches the canvas or the op-log: it loads
  the stored file via `getOriginal(p.originalKey)`, re-encodes it, and
  `putOriginal`s the result, repointing `originalKey`. History is the
  **per-photo canvas op-log**, so a file-level re-encode has no natural entry
  there, and Ctrl+Z (the WASM canvas undo stack) can't reach it. The code says
  so deliberately: it "intentionally does NOT set `hasBeenModified`".
  Chris's steer (2026-07-24): putting it in History is worth doing, with the
  multi-image run as the case to get right. **Note the batch worry is already
  handled structurally** — the op-log is keyed `[photoId+branch+chunkSeq]`, so
  "Compress All" writes one entry into each photo's OWN history and can never
  flood a single list; only the progress/toast is shared. The real design
  question is whether a file-level op belongs in a pixel-op log at all, or
  wants its own "file history" strip.
- **Auto Compress replaces the photo's original, so it compounds.** Because
  `putOriginal` is content-addressed and `originalKey` is repointed, the next
  run re-encodes an already-encoded file (generation loss), and A/B compare's
  "Original" stops being the true original after the first run. Measured on
  Toyota-Florida-Woods during QC: **`.webp` 87,642 B → `.jpg` 105,547 B** — a
  button called "Auto Compress" made the file 20% BIGGER and switched format,
  because it re-encodes an already-optimized WebP as JPEG at the export
  format/quality. The prior bytes survive (content-addressed dedupe means
  nothing is overwritten) but nothing references them and there is no UI to get
  back. Fix candidates: keep a pristine-original pointer separate from the
  working source, and/or skip the write when the re-encode comes out larger.
## CLOSED 11-25-2026 — STALE: From the night-repair run (2026-07-25, fix/night-repair)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `useRealTier` is wired (`useUserMode.ts`), ShortcutModal is on `ui/dialog`, and the old baselines are moot. The Dexie duplicate exports are tracked under "app SSOT leftovers".

Items 5–7 were NOT attempted — 1–4 were the stated success bar and are done.

- **Item 5 — storage-layer dedup + Auto Compress guard.** Deliberately deferred.
  It consolidates `putOriginal`/`getOriginal`/`deleteOriginal` across
  `dexie/db.ts` ↔ `originalsAdapter.ts` ↔ `originalsStore.ts` — the path that
  owns user originals, with no backup. Same reasoning the brief itself applies
  to `loadFromSaved`: this wants an awake session with persistence tests open,
  not a night slot. The compress guard (skip the write when the re-encode comes
  out ≥ source) rides along with it, since it lives in the same code path.
- **Item 6 — hookResult memoization.** Needs a before/after render count to be
  worth anything, and the claim ("CanvasArea re-renders on every AppShell
  render") is unverified. Measure first.
- **Item 7 — small-bore sweep.** Not started. Note the ShortcutModal half is
  independently confirmed: Escape genuinely does not dismiss it, and it has no
  `role="dialog"`, no `aria-modal`, no focus trap.
- **`useRealTier` is wired to nothing — likely a live billing bug.** Found in
  the fallow pass. Its own doc says that without it "tier gating only ever saw
  loggedIn and paid features stayed locked in the UI even though the server
  would have allowed them." Its sibling `useStoreUser` IS called
  (AppShell.tsx:210); this one has zero references. If that reading holds, paid
  accounts are being shown locked features. **Trace before anything else** — and
  do not let a dead-code pass delete it, which would bury the bug.
- **Guardrail baselines to pay down** (`scripts/guardrails.sh`): raw-colors 27,
  type-scale 9, z-index 4, rust-panics 67, aria-button 5. `as-any` is already a
  hard 0. Lower a baseline when you fix violations; never raise one.
- Still deferred from before: PatchMatch multi-res pyramid; edge-definition
  drift (wand walls on raw Sobel, magnetic lasso normalizes); marquee
  additive/subtractive ants tint; pristine-original pointer for Auto Compress;
  `loadFromSaved` at 111 cyclomatic.

## CLOSED 11-25-2026 — STALE: From the clonestamp-split session (2026-07-25, refactor/clonestamp-split)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `app/tsconfig.tsbuildinfo` is untracked; Step 2 has its own entry below.
- **Step 2 of the decomposition — useEngineStore.** Move the serializable
  snapshot (CloneStampState) into a zustand store with selector subscriptions;
  toolRef and callbacks stay in hooks. Then drop hookResult from CanvasArea's
  props, useMemo AppShell's textSettings literal, React.memo CanvasArea — with
  a render-count before/after (the claim to beat: "CanvasArea re-renders on
  every AppShell render"). Prereq landed: all five domain hooks return
  useMemo'd objects. Wants a session where AppShell isn't also being reshaped
  by the toolbar arc.
- The two clone groups INSIDE useEngineCore (532-564 vs 678-710 — the undo/redo
  snapshot-injection loops) and the shared decodePngToRgba↔exportImage.ts dup:
  now visible cleanly; dedup was out of scope for a verbatim split.
- **`app/tsconfig.tsbuildinfo` is tracked** — generated tsc -b cache that
  blocks worktree ff-merges whenever both sides rebuild. `git rm --cached` +
  gitignore it (needs the toolbar WIP landed first, since its copy is dirty).
- **Exec bits don't survive `git add` from a chmod'd worktree reliably** —
  deploy-sentinel.sh and guardrails.sh landed 100644 and every CI run since
  died at 'permission denied' (fixed a485f3d via `git update-index
  --chmod=+x`). When adding a script CI runs directly, verify
  `git ls-files -s` shows 100755 before pushing.

## Step 2 (useEngineStore / CanvasArea memo) — ATTEMPTED AND PARKED, 2026-07-25

Branch `refactor/engine-store` (`a8a5475`, pushed, **not merged**). Gate-green,
but measured as a net regression, so it stays off master.

**The measurement that settles it** — instrumented production build, 20
compress-quality-slider changes (AppShell/tool-store state CanvasArea never
reads):

| variant | CanvasArea renders |
| --- | --- |
| baseline (master) | **20** — the 1:1 claim CONFIRMED |
| store + narrow props + React.memo | 23 |
| same, memo removed | 23 |
| same, subscription narrowed to the 5 slices it reads | 24 |

**Why none of it helped.** A memo comparator instrumented to report which props
changed identity showed `hookResult` was **one of fifteen** unstable props. The
other fourteen are rebuilt inline in AppShell's JSX every render:

- inline arrows: `onCanvasLeave`, `onSelectionClick`, `onMarqueeCommit`,
  `onLassoMove`, `onLassoClose`, `onCropChange`, `onPenCommit`, `onPenHitTest`,
  `onPenEditStart`, `onPenEditCommit`, `onPenEditCancel`
- inline literals: `guides`, `annotations`, `drawSettings`

With any one unstable, `React.memo` blocks nothing and only costs the compare.
The store is not free either: `setSnapshot` runs imperatively from `syncState`,
outside React's batching, adding ~3 renders per 20 that the old `useState`
didn't.

**So the order in the brief is wrong.** Memoizing those 14 props is the
PREREQUISITE, not a follow-up — and it's the risky part (14 dependency arrays;
a wrong one is a stale closure, which is a real bug, not a perf nit). Do that
first, re-run the same slider measurement, and only then decide whether the
store and the memo earn their place.

Salvageable from the branch, independently correct: the module-scope hoist of
`useEffectiveTool`'s idle no-ops (three fresh closures per render), the
`useMemo`'d `textSettings` literal, and CanvasArea taking five narrow props
instead of the 62-key object.

---

## Toolbar five-group arc — leftovers (v7.51 → v7.53, 2026-07-26)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the in-app shortcut sheet lists Copy look, Paste look and a Layers group (Ctrl+M, Ctrl+J, Ctrl+Shift+J, Ctrl+Shift+] / [), and `docs/05` no longer says "not in the in-app modal yet". Still open: color history and the Ctrl+K chord.

The arc itself shipped; these three are what it didn't finish.

### 1. Marketing nav underline is "off kilter" — UNDIAGNOSED

Chris reports the primary nav's hover / current-page rule sits wrong.
**Measure it before changing anything.**

Already ruled out, so don't re-do this: `.nav-pill__glide` (a `<span>`, not a
pseudo-element) is the ONLY underline in the nav — there is no `::after` rule
fighting it anywhere in `marketing/src/styles.css`. The geometry also reads
correct on paper: `moveTo()` sets `--gx` from `a.offsetLeft` and `--gw` from
`a.offsetWidth`, and `.nav-pill__links` is `position: relative` with no border
and no padding, so `offsetLeft` and the glide's `left: 0` share an origin.

Whatever is wrong is therefore something only a live measurement will show —
sub-pixel, font-swap timing, the condensed-bar reflow, or the `bottom: -2px`
vertical. It went undiagnosed because the Playwright MCP died mid-session and
browser navigation was declined; Chris suspects his Debian Chrome needs a
reboot. Serve `marketing/` and compare the glide's box against the active
link's box directly.

### 2. ADR-023 — the five-group restructure

Supersedes ADR-021/022 in part. Should record: the group/sub-tool split, why
sub-tool identity is a store field rather than derived (six sub-tools share a
legacy tool id), why `activeSubTool` and `pickedColorHistory` are deliberately
outside `partialize`, the URL grammar change, and the cost — one extra click to
reach a sub-tool, bought for a legible five-item top row.

### 3. `Ctrl+K` then a letter — designed and approved, not built

Chris approved the design 2026-07-26. Digits `1`–`5` stay on the groups; a
chord reaches sub-tools, with the letter scoped to the ACTIVE group so it only
has to be unique among ≤13 rather than 34. `Ctrl+K` opens a hint overlay
listing the active group's sub-tools and their letters, so it's discoverable
rather than memorised. Derive the letters from the registry — a hand-written
table is the exact drift this arc spent three releases removing. `Ctrl+K` is
interceptable in Chrome (Linear, Notion and GitHub all take it), unlike
`Ctrl+T`/`N`/`W`.

### Also worth knowing

- **`imagehorse-qc` is owed.** This arc touched canvas dispatch, the cursor,
  every tool panel and the routing layer. Per the project's definition of done
  that flags a QC pass before the next release, and one was already outstanding
  from v7.44–46.
- **Color-picker history is per-session by design.** Persisting it means
  adding `pickedColorHistory` to `useToolStore`'s `partialize`, which is an
  IndexedDB schema change and therefore goes through the `dexie-migration`
  skill. Not a one-liner.
- `docs/toolbar-migration-map.md` still lists the ORPHANs. O-2 (Text
  background) and O-3 (OCR) were closed by Chris's calls during review;
  O-1 (Paint's `brushMode: "erase"`, unreachable since before this arc) is
  still open and still undeleted.

- **`Ctrl/Cmd + M` is missing from the shortcut modal.** Found while adding
  `Ctrl+\` (the shipping celebration) to it on 2026-07-27. `Ctrl/Cmd + M`
  toggles Move-layer / Layer Settings and is bound at
  `useKeyboardShortcuts.ts:246`, but no group in `ShortcutModal.tsx` lists it —
  the Edit group stops at `Alt+D`. Left out of that diff deliberately: the ask
  was for one shortcut, and this is the same class of gap the derived
  "Tool groups" list was built to end. Worth checking whether any other
  `Ctrl`-chord in `useKeyboardShortcuts` is undocumented before hand-adding a
  second row, rather than fixing them one at a time.

- **The status bar's tool hint is group-level and mislabels sub-tools.** Checked
  2026-07-27 across ten routes. The mechanism is right — slots 1–2 tool-specific,
  slot 3 cycling the generic pool every 3 minutes (`CYCLE_MS`), `Alt+/` pinned
  last — but the first slot's label names one sub-tool and then keeps saying it
  for every other sub-tool in that group: `#/enhance/resize` and
  `#/enhance/adjust` both read "1 compress", `#/create/pen` reads "3 brush",
  `#/edit/crop` reads "2 adjust". The digit is correct (it selects the group);
  only the label is wrong, so on Pen the bar tells you to press 3 for "brush".
  Fix is to derive it from `activeSubTool` instead of the group — the same
  registry-derivation that fixed `ShortcutModal`'s drift. `#/select/marquee`
  shows no tool hint at all, which is expected: Select has been keyless since
  `S` was removed, and the digit was deferred to "the next UI pass".

- **Dexie has no `blocked` / `versionchange` handler — the next schema bump can
  wedge users with a stale tab open.** Found 2026-07-27 while chasing the
  "can't change photos" report. `ImageHorseDB` (`app/src/lib/dexie/db.ts:140`)
  declares versions 1–2 and registers no `blocked` listener. When a future
  `.version(3)` ships, a user with an older tab open blocks the new tab's
  upgrade: Dexie fires `blocked`, nothing handles it, `db.open()` never settles,
  and every IndexedDB call hangs forever with no message. That includes
  `idbSave`, which `savePhotoEdit` awaits BEFORE its (now bounded) cloud block,
  which the photo switch awaits — so the whole gallery locks.
  Deliberately NOT fixed here: it lives in the Dexie layer, so it goes through
  the `dexie-migration` skill (Vivek), and it is not what caused the reported
  bug — that was the unbounded Convex hang, fixed in `useEditPersistence.ts`.
  Timing out the LOCAL save is the wrong fix (it is the only copy of the user's
  work); handling `blocked` with a "close your other tabs" prompt is the right
  one. Verified today that two tabs on the SAME version do not wedge, so this is
  latent until a version bump — which makes it something to land BEFORE the next
  Dexie migration, not after.

  **RESOLVED 2026-07-29 — guard verified and shipped, and the "prompt" half of
  this entry is superseded.** The spec above asked for a "close your other tabs"
  prompt; the implementation logs to the Diagnostics Window instead, and that is
  now the DECISION rather than a drift: `MultiTabScreen` (v7.57) already claims a
  single editing tab with a visible screen, `blocked` is a wait that clears
  itself rather than a failure, and with `versionchange` in place only a
  pre-guard tab or another browser profile can even reach it. Reasoning lives in
  `db.ts` beside the handler. Verified under fixtures in
  `app/src/lib/dexie/upgradeGuard.test.ts` (4 tests), including a control that
  proves the fixture is real: without the guard the same upgrade IS blocked and
  nothing is logged. Gotcha found doing it — **Dexie stores `.version(n)` as IDB
  version `n * 10`**, so db.ts's `.version(2)` is IDB 20 and a raw open at 3
  fails as a DOWNgrade.
  RESIDUAL GAP, accepted: if a block persists, the app still waits with only a
  Diagnostics entry the user has no reason to open. The fix is a timeout that
  raises MultiTabScreen's shape, not a new modal — its own change, not started.

## From the v7.58 night run (rings, status bar, GC audit — 2026-07-28)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the `db.ts` header no longer calls the Dexie database new and parallel. Still open: the update prompt, `--destructive` and where ink Stamps live.

- **The update prompt cannot fire in production.** `UpdatePrompt` is wired to
  both existing triggers, but both sit behind `__IH_SW_MODE__`, which ships
  "off": `swBoot.setupServiceWorker()` returns on the constant, and
  `checkBuildSkew` early-returns unless the mode is "on" (and `version.json`
  isn't emitted in default builds anyway). So the dialog is real, tested, and
  currently unreachable by users — exactly as the toast was before it. Arming it
  is a service-worker rollout decision under ADR-019 (see
  `project_sw_precache_dark`), not a UI change, so it was NOT done here. Two
  ways forward when someone decides: ship the SW ON, or run the skew check
  independently of the SW (it needs no worker — just `version.json` emitted in
  default builds and the `__IH_SW_MODE__` guard dropped from `skew.ts`). The
  second is much smaller and would make the prompt real on its own.
- **`CanvasResize`'s "Remove canvas" still uses the old red-on-red tint.** The
  three gallery delete confirms went to a white label on solid red (4.83:1);
  this one didn't, because it is an inline panel action sitting beside "Resize
  canvas" rather than a dialog confirm, and a solid red block there would shout.
  It measures the same ~3.99:1 as the old dialog buttons did, so it is a real
  (small-text) contrast item — but the fix is a design call about panel actions,
  not a find-and-replace. Same question for any other `bg-destructive/15` that
  appears later.
- **`--destructive` is 3.80:1 against white on the dark theme.** Found while
  fixing the delete button: the palette's own `--destructive` +
  `--destructive-foreground` pairing does NOT clear 4.5:1 on dark, because dark
  `--destructive` is the lighter #e55032. Worked around with a separate
  `--confirm-danger` (#dc2626, both themes) rather than changing a token the
  whole app uses. If destructive text/fills matter elsewhere, the real fix is at
  the token: darken dark-mode `--destructive`, then delete `--confirm-danger`.
  Same shape as the known `--accent` 2.67:1 shortfall on light surfaces.
- ~~**`deleteOriginal` is not refcounted**~~ **FIXED 2026-07-29** — all four
  repoint sites now go through `deleteReplacedOriginal` (lib/originalRefs.ts),
  reproduced under fixtures first. Original entry kept below for context.
- **`deleteOriginal` is not refcounted — it can delete a blob another photo is
  using.** HIGH: this is data loss, not garbage. Full write-up and the exact
  four-step repro in `docs/content-addressed-gc-audit.md` § "Not asked for, and
  more serious". Short version: originals are content-addressed and shared
  (`handleDuplicateSelected` reuses `originalKey` for zero-copy duplicates), the
  `oldKey !== entry.uploadKey` guard only knows about that photo's own baseline,
  and `originalsAdapter.deleteOriginal` deletes unconditionally where
  `db.ts:285` guards with `if (refs === 0)`. Compress a photo, duplicate it,
  compress the duplicate → the first photo's current original is deleted while
  it still points at it. NOT reproduced on a real gallery on purpose (doing so
  destroys an original); it needs a session with fixtures. Fix the eager deletes
  BEFORE adding any collector, or a sweep will be built on top of a sharp edge.
- **Auto Compress strands one original per run** (`handleAutoCompress`'s
  per-photo callback repoints `originalKey` with no `deleteOriginal`). The other
  three repoint sites do collect — see the audit doc's table. Measured pile is
  0 B only because Auto Compress has never run on the audited profile.
- **Deleting a photo strands up to two originals.** `handleRemovePhoto` deletes
  the edit archive and the gallery entry, never the content blobs. ~4.5 MB per
  photo on a 12-photo gallery.
- **`db.ts`'s header is stale for originals.** It describes `image-horse-dexie`
  as a "NEW, parallel database" that "does NOT touch the three live hand-rolled
  stores", but the audit found no `image-horse-originals` database at all and 12
  real originals in `image-horse-dexie/originals` — `USE_DEXIE_ORIGINALS` is on.
  `photos`/`workingCopies` genuinely are still empty, so only the originals half
  of that comment is wrong. Fix when next in the file (NOT now — it is mid-change
  for the upgrade guard).
- **The GC audit has no UI surface.** Deliberate: a Diagnostics Window tab is the
  right home, and `DiagnosticLogOverlay.tsx` was mid-change for the Dexie upgrade
  guard tonight. Run it from the console per the audit doc until then.
- **Clone Stamp shares a button with the ink Stamps** — Chris, 2026-07-28: "clone
  stamp should be in a different button then the ink stamps, not sure where those
  stamps should go". Both are Create sub-tools today (`create/clone-stamp` and
  `create/stamps`), so they are already separate tiles; the coupling that is left
  is the legacy `stamp` ToolType they share, which is what makes the stale-stamp-
  selection bug possible (see the 2026-07-11 entry above). Where the ink stamps
  belong is genuinely open — OPEN, deliberately not guessed. Options written up
  in the night-run summary; the move itself is a registry migration and
  `tool-module-migration` says one tool per session, and clone stamp goes last.
- **ADR possibly owed for v7.58, Chris to route.** Two of tonight's changes look
  trigger-level under the `adr` skill: (a) the focus-indicator vocabulary — focus
  is now neutral ink + dashed on `outline`, with new `--focus-ring` / `--confirm`
  / `--confirm-danger` tokens, which changes every focus ring in the app and is
  the kind of thing a second engineer would need explained; (b) the
  module-state + `useSyncExternalStore` pattern in `lib/pwa/updatePrompt.ts` for
  getting non-React module state onto the screen without a store and without a
  CustomEvent — a new pattern others will copy. ADRs are Dara's lane and this
  session was told not to spawn agents, so nothing was drafted. Not blocking:
  both are documented at their definition sites with the measurements.

## From the v7.60 night run (persistence bugs + entropy delta — 2026-07-29/30)

- **OPEN (architecture, not a 2am call): when the op log and the working copy
  disagree, which one wins?** Surfaced while fixing #21. `restoreFromOplog` runs
  FIRST in `useImageSession` and a `"restored"` result short-circuits the
  working-copy path — so the op log wins unconditionally, on the assumption that
  it is always at least as fresh. #21 broke that assumption (a dropped tail made
  the log strictly older than the working copy, and restore still preferred it),
  and #21 is now fixed — but the ORDERING is still an unconditional preference
  rather than a comparison, so any future way for the log to fall behind
  reproduces the same silent regression to an older document.
  Options, none chosen: (a) compare timestamps and take the fresher — needs a
  trustworthy "as of" on both, and the manifest's `updatedAt` is written at save
  time while the working copy's is written at a different moment; (b) keep the
  op log authoritative and make every path that can leave it behind loud instead
  of silent; (c) restore the log, then diff against the working copy and warn.
  (b) is closest to the current design's intent. This needs a decision before
  anything else changes the save ordering.

## From NIGHT JOB III (2026-07-30, `night/job-iii`)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the orphaned `.shortcut-modal`, `-header`, `-title`, `-icon`, `-close` and `-close-icon` rules are gone (the dialog is `ui/dialog`; `-body` and `-footer` stay). Still open: where coordinate rounding lives.

- **OPEN — the canvas coordinate mapping is duplicated in ~8 more places, and
  fallow does not report them.** Phase 1 extracted `useCanvasCoords` and used it
  in the three hooks fallow named (`usePaintTool`, `useMoveLayerTool`,
  `useMagicEraserTool`). The same `(clientX − rect.left) * canvas.width /
  rect.width` mapping is still written out by hand in `useColorPicker.ts`,
  `useTextTool.ts`, `useEngineCore.ts:291`, `useEmojiTool.ts:51`,
  `useDrawingTools.ts:621`, `useRedStampTool.ts:66`,
  `features/canvas/CanvasArea.tsx:1124`, and
  `app/session/useSelectionActions.ts:63`. They vary just enough (`Math.floor`,
  destructured vs `cx`/`cy`, `rect` vs `r`) to fall under fallow's clone
  threshold, which is why the tool only ever flagged three of eleven. NOT done
  here — one target per session, and the brief named the three. Each is a
  one-line swap now that the hook exists; `useEngineCore`'s `Math.floor` variant
  needs a deliberate decision about whether flooring belongs in the shared hook
  or the call site.
- **`npx tsc --noEmit` from the repo root checks nothing** — CLAUDE.md's
  "Commands" block and the Definition of Done both name it, but there is no
  `tsconfig.json` at the repo root (it lives at `app/tsconfig.json`), so tsc
  finds no inputs and prints its help banner. Same shape as the dead eslint gate
  CLAUDE.md itself warns about at length. **Not urgent**: the real typecheck IS
  enforced — `.githooks/pre-push` runs `pnpm --filter stamp-tool exec tsc -b` —
  so the repo is guarded, the documented command is just the wrong one. Fix is a
  doc edit (`pnpm -C app exec tsc --noEmit`) or a root tsconfig with references.
  Left alone: editing CLAUDE.md was not this session's target.
- **FINDING, not a leftover: `dup:1002f0a8`'s "89 lines" was ~12.** See the
  Phase 1 commit body. Recorded here because the next person to read a fallow
  line-count should know the number is the matched *window*, not the shared
  code.
- **OPEN (HIGH, and the biggest thing this session found): `ui/dialog` gives no
  focus trap, no focus restore and no `aria-modal` — for EVERY dialog in the
  app.** Measured in a browser on the production build, then reproduced on the
  untouched Diagnostics Window to prove it is not local to ShortcutModal:
  1. **The trap never engages.** `DialogContent` does
     `onOpenAutoFocus={(e) => e.preventDefault()}` and its comment says focus
     "moves into the dialog container instead". It does not — focus stays on
     whatever opened the dialog, which is OUTSIDE Radix's focus scope, so
     `FocusScope` has nothing to trap. With a dialog open, Tab walked Tools →
     Gallery, both behind the backdrop. **The comment is wrong, which is why
     nobody caught it.**
  2. **No focus restore.** Radix's modal content restores to `DialogTrigger`.
     Almost nothing in this app uses `DialogTrigger` — dialogs open from store
     flags, shortcuts and the command palette — so the restore resolves to null
     and focus lands on `<body>`. Confirmed still on body 2.1s after close with
     the origin element still mounted.
  3. **No `aria-modal`, and the background is not hidden either.** Radix signals
     modality by aria-hiding the content's siblings; `#root` measurably does NOT
     get `aria-hidden` (every other body child does). So AT can still reach the
     app behind any open dialog.
  ShortcutModal now fixes all three at its own call site (`onOpenAutoFocus`
  focuses the container, `onCloseAutoFocus` restores a captured element,
  `aria-modal="true"` set explicitly). **The fix belongs in `ui/dialog`**, where
  it would land for the delete confirms, Settings, Diagnostics, the command
  palette, the update prompt and the subscription sheet at once — but that is a
  change to every dialog in the app and wants its own session with a pass over
  each consumer. Start from ShortcutModal's three props; they are the working
  version. Also fix the misleading comment.
- **OPEN (cosmetic): six now-orphaned CSS rules.** `.shortcut-modal`,
  `-header`, `-title`, `-icon`, `-close`, `-close-icon` in `styles.css` lost
  their last consumer when the modal moved onto the primitive (the body, group,
  row, kbd and footer rules are all still live). Left in place deliberately —
  deleting CSS was not this session's target and wants a grep across the
  marketing site too.

## From the AI-Rename session (2026-07-31, batch describe + multi-drop)

- **OPEN: the `portrait` subject over-fires on warm scenes.** Kovac's
  skin-tone rule (`src/describe.rs`) fires on any warm mid-tone, so
  beige stucco, sunlit stone and wooden interiors read as skin. Against
  the 12 bundled sample photos the first pass named a white-car-on-a-
  beige-wall shot `orange-portrait`. Two guards went in (`kind == "photo"`
  and `detail != "smooth"`, threshold raised 0.14 → 0.18) and a
  regression test pins the flat-warm-wall case, but **the tightened
  thresholds were never re-measured against those 12 real photos** — the
  browser re-run was declined mid-session. Next session: re-scan the
  sample gallery, diff against the before-list below, and tune from
  evidence rather than from taste. A clustering check (is the skin
  contiguous?) beats any threshold here.

  BEFORE-LIST — 12 bundled samples + 3 synthetic, `{desc}-{n}`, measured
  against the production build at skin_frac > 0.14 with no `detail`
  guard. The three synthetic ones (13-15) are a solid red fill, a solid
  blue fill and a white card with black bars, and all three were right:

  ```
  01 sky-portrait      05 green            09 orange-portrait   13 red-graphic
  02 lime-nature       06 orange-portrait  10 orange-portrait   14 blue-graphic
  03 dark-orange       07 green-nature     11 orange            15 bright-white-screenshot
  04 orange-portrait   08 orange           12 cyan-smooth
  ```

  Suspect entries to re-check: 04 is a white car against a beige wall,
  06 is stone-and-tree — neither is a portrait. 01 genuinely has people
  in it and must KEEP its portrait tag; if a tightening kills 01 too,
  the tightening is wrong.
- **OPEN: the describer has no bench.** `describe_image` is off the
  flush path and sample-capped at ~160×160, so it is not a hot-path
  risk, but a 15-photo scan visibly froze the renderer for ~5s in the
  smoke run. The cost is `makeWorkingCopy` decoding each photo, NOT the
  Rust — the panel yields every 8 photos (`YIELD_EVERY`), which is too
  coarse when nothing in the loop awaits a cache miss. Either yield every
  photo or move the scan to the codec worker.
- **OPEN: ADR owed.** New engine module (`src/describe.rs`), a new
  wasm export, a fourth Batch sub-mode and a filename-collision rule
  are between them trigger-level. Dara has not written it. Decisions to
  record: local Rust describer chosen over a Replicate caption model
  (demo mode is sacred; the `alt` job type in `convex/ai.ts` still has
  no model registered and remains the upgrade path), and hand-rolled
  JSON over serde (serde is gated behind the `tiles` feature).
- **NOTE: `batchGroup.description` in `toolGroups.ts`** still reads
  "Stamp a logo, add text or rename every loaded photo at once" — it
  predates the fourth sub-tool. Cosmetic, left out of this diff.

## From NIGHT JOB IV (2026-08-01, `night/job-iv`)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the New dialog's paste handler ignores a paste into an input, textarea or contenteditable, so the Paste SVG box can't open a photo. Still open: the routing rows, which need a browser repro first.

- **OPEN: both failure modes of the start-screen "Paste (Ctrl+V)" button are
  silent.** `handlePasteFromClipboard`'s async fallback wraps
  `navigator.clipboard.read()` in a bare `catch {}` and then falls through to
  `if (!source) return` — so a denied permission gives the user no toast, no
  message, nothing. Worse, the promise does not always reject: with a
  backgrounded (`visibilityState === "hidden"`) window it **never settles**, and
  the function hangs forever. Found during NIGHT JOB IV while trying to verify
  that branch. The fix is a `finally`/timeout plus a real error toast, but it
  wants a decision about what to say when the browser simply refuses.
- **OPEN: `NewActions.tsx:260-276` paste handler has no text-field guard.**
  AppShell's window paste handler checks `INPUT`/`TEXTAREA`/`isContentEditable`;
  this one does not, so while the New surface is up an image paste is captured
  regardless of where focus sits. PRE-EXISTING — landed `f1cbc7e` 2026-06-26,
  193 commits before v7.61, which never touched the file. Only reachable because
  the old `Modal` primitive has no focus trap (already tracked above), since the
  New dialog contains no text inputs of its own. Low severity.
- **NOTE: Escape did not close the New dialog** in the NIGHT JOB IV run, and it
  is not exposed as `[role="dialog"]`. Consistent with the known pre-`ui/dialog`
  primitive debt; not investigated, flagged only.
- **METHOD worth reusing: real clipboard testing IS possible from WSL.** Chrome
  runs on Windows here, so `powershell.exe -Command "Set-Clipboard -Path …"`
  over a `\\wsl.localhost\<distro>\…` UNC path puts genuine CF_HDROP file lists
  on the real clipboard (no `/mnt/c` access needed), and a CDP `ctrl+v` then
  delivers a real paste event with real `File` objects. Verify with
  `Get-Clipboard -Format FileDropList`. What is NOT possible unattended: the
  async Clipboard API (`read`/`write`) — both require a VISIBLE document and
  park forever on a backgrounded window.
- **OPEN: same-group sub-tool switching by URL does not work.** From
  `#/batch/rename`, navigating to `#/batch/ai-rename` updates the hash but the
  Rename panel stays mounted; `#/batch/logo` fails identically, and logo
  predates v7.61 — so this is NOT the new sub-tool's fault. Cross-group nav
  works (`#/enhance/compress` → `#/batch/ai-rename` is fine) and a full load on
  the same hash works, so it is specific to changing sub-tool WITHIN a group in
  a booted session. Reading `activateSubTool` does not explain it: it calls
  `setModeOf` even when `activeTool` is unchanged. Measured NIGHT JOB IV.
- **OPEN (observed once): blank tool-panel body.** After the two failed URL
  navigations above, clicking the AI Rename tile lit the tile and set the status
  bar to "5 AI Rename" while the panel body rendered empty — no header, no
  button, no console error. Not reproducible from a clean reload, where tile
  switching is fine. Plausibly a consequence of the routing gap leaving the
  store mixed; recorded rather than diagnosed.
- **OPEN: `describe_image` exposes no raw ratios.** Diagnosing the `portrait`
  misfire required applying a whole diagnostic rename pass
  (`{n}-kind-{kind}-subj-{subject}-det-{detail}`) just to read the tags back.
  Returning `skin_frac` / `green_frac` / `sky_frac` / `edge` in the JSON, or
  behind a debug flag, makes the next measurement one call instead of a gallery
  rewrite.
- **SETTLED: the `portrait` tightening is near-inert — do NOT tune it further
  with thresholds.** Re-measured 2026-08-01 against the same 12 samples: exactly
  one of twelve changed (#10 `orange-portrait` → `orange-smooth`), and neither
  target (#04 white-car-on-beige, #06 stone-and-tree) moved. All 12 are
  `kind == "photo"` so that guard excludes nothing; `detail` is empty for 10 of
  12 so `detail != "smooth"` could only touch #10; the 0.14 → 0.18 raise moved
  nothing at all. #01 (real people) kept its tag, so the change is harmless, just
  ineffective. Warm stone and beige stucco genuinely occupy skin's RGB region —
  the next attempt needs spatial clustering (is the region contiguous and
  face-sized?), not another scalar.

## CLOSED 11-25-2026 — STALE: From NIGHT JOB V (2026-08-04, `night/job-v`)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `?v=` is the share parameter by design (`routes.ts`); Paste was closed by a human; the "Edit Shape" labels were deferred by Chris on 08-04-2026.

- **DONE: `feat/vector-tool` no longer exists — but it was already gone when
  this run started.** The brief asked for it to be deleted locally and on both
  remotes. It was absent from all three before anything was deleted:
  `git branch -a` had no match, and `git ls-remote --heads` returned 12 heads on
  origin and 1 on codeberg with no `feat/vector-tool` among them (checked that
  ls-remote actually worked rather than reading an empty grep as absence —
  Night Job IV's log still says "It is pushed to origin", which is now stale).
  So the housekeeping item was already satisfied; nothing was deleted tonight.
- **DONE, and nothing is at risk: the code is preserved as an annotated tag.**
  An earlier draft of this entry claimed `38275af` was a dangling object that
  would be garbage-collected. That was wrong — checked properly, it is NOT in
  `git fsck --lost-found`, because the annotated tag `abandoned/vector-tool`
  points at it, and that tag is on BOTH remotes (origin and codeberg) as well as
  locally. Same preservation pattern as `negative-result/rayon-wavefront`. The
  tag's own annotation already records the build state (241 tests passing at its
  base), the reconciliation cost (16 files / 29 hunks) and the salvage:
  `app/src/features/tools/vectorGesture.ts` + `vectorGesture.test.ts`. Recover
  with `git show abandoned/vector-tool` — no tagging or rescue needed.
  That translation layer only has a job if the Shapes-into-Text merge is ever
  revived; master still ships Shapes as its own tool (`#/create/shapes`), so
  nothing on master is currently missing it.
- **CORRECTION — the tier-mapping sketch is already implemented; do NOT port it
  as an open item.** The brief asked to move it here "so the delete loses
  nothing". The sketch lives in `38275af`'s commit message, which argued that
  Convex `free|pro|team` vs UI `demo|loggedIn|paid` had "no translation layer,
  no owner, no test", and used that as the reason to give the tool-vocabulary
  translation a name, a file and tests. The tier half of that shipped with the
  v7.50 paid-tier gating fix: `userModeForTier()` in `app/src/lib/tiers.ts` is
  the named translation, and its doc comment already states the same two-
  vocabularies problem and the deliberate `null → loggedIn` (never `paid`)
  choice. Re-filing it as OPEN would have created a stale entry for solved work.
  What is preserved here instead is the generalised lesson, which is the part
  that was actually at risk:
  > **This repo's recurring failure shape: two vocabularies for one concept with
  > nothing translating between them.** It cost paying customers free-tier caps
  > for months (Convex tier vs UI mode). Give the translation a name, a file and
  > tests rather than open-coding it into the call sites, where the copies drift.
- **OPEN (incidental, low): `?v=` on the app URL is swallowed by the share
  route.** Loading `http://localhost:4181/?v=fix1#/create/shapes` rendered the
  "Shared image / This link is no longer available." screen instead of the
  editor. Found while cache-busting a rebuild; a query param used as a cache
  buster silently becomes a share-link lookup. Harmless in normal use, but it
  makes `?v=`/`?cb=` unusable for QC cache-busting — bump the port instead.
- **NOTE for browser QC: synthetic key delivery is unreliable in a backgrounded
  window and reads as an app bug.** Two Escape presses appeared not to close the
  update prompt and several Tab presses appeared not to move focus. Both were
  the harness, not the app: installing a capture-phase `keydown` listener showed
  the key that "did nothing" had never arrived, and the press that did arrive
  closed the dialog immediately. Always confirm the event landed before
  reporting a keyboard bug. (`document.visibilityState` was `"hidden"` the whole
  run while `document.hasFocus()` was `true` — same conditions as Night Job IV.)
- **DEFERRED (Chris, 2026-08-04: "Edit shape is fine for now"): history labels
  don't say WHAT changed.** `update_shape_annotation` snaps a fixed
  `"Edit Shape"`, so a recolor, a move and a resize all write the same row.
  Recolor a square then drag it and History shows two identical `Edit Shape`
  entries with nothing to tell them apart — in the one place you'd look for
  "the step where I changed the color". Fix is to pass the label in from the
  call site (`Recolor Shape` / `Move Shape` / `Resize Shape`); small, but it
  touches the Rust crate so it needs a wasm rebuild and a size note. Same
  applies to text annotations if it's done.
- **CLOSED by a human, 2026-08-04: the start-screen "Paste (Ctrl+V)" BUTTON
  works.** Open since NIGHT JOB IV, which could not test it — the button uses
  `navigator.clipboard.read()`, which needs a visible, focused window and a
  permission prompt, so the promise simply parks forever in a backgrounded tab
  and no agent can reach it. Chris verified it by hand against the v7.64 build
  on localhost:4190 and confirmed it imports. The silent-failure risk noted
  there is unchanged and still worth a toast (a rejected read is swallowed by a
  bare `catch {}`, then `if (!source) return` exits with no user feedback), but
  the happy path is no longer unverified.

## Docs cleanup (2026-08-04)

- **RESOLVED, not OPEN: the auth doc is not radioactive — forward-only move is
  enough, filter-repo is not warranted.** The brief asked for a judgment call
  and offered to log it OPEN. Measured instead, against the shipped client
  bundle: the Convex deployment URL, the Clerk issuer and the Clerk
  publishable key are **all already in `www-dist/assets/index-*.js`** — public
  by design, readable with View Source. `sk_` secret keys: **zero**, in the
  bundle and in the doc. So `share-links-auth-mismatch.md` exposed no
  identifier that was not already public.
  What it did add is the *narrative* of how prod auth was misconfigured plus a
  credential-free recipe for enumerating which issuers a deployment trusts —
  recon value, not secrets. That is worth un-publishing going forward and not
  worth rewriting history for. **Git history still contains all four files and
  both remotes still have them**; anyone who wants them can get them. If that
  ever becomes unacceptable, `git filter-repo` + a force-push to two remotes +
  invalidating every existing clone is the actual cost, and it buys very
  little given the identifiers are in the bundle anyway.
- **OPEN: `docs/internal/` is untracked, so it has no backup.** Same fragility
  as PARKING_LOT.md and the SESSION_LOGs — it lives on this machine only. The
  security roadmap is the one that would hurt to lose. A private mirror repo,
  or an encrypted copy in the existing backup, would fix it. Not done.
- **NOTE: two internal-ish directories now exist.** `docs/.hidden/` (older
  session scratch: night-job logs, prompts, RUN_SCHEDULE) and `docs/internal/`
  (this pass). Both gitignored, overlapping in purpose. Worth consolidating to
  one; not done today to keep the diff readable.

## WebGPU Phase 0 (2026-08-04)

- **DONE: correctness proven, `maxDelta: 0`.** Five cases on Intel Xe-LPG —
  noise 64x64 r1, noise 61x37 r5 (non-square, catches w/h transposition), hard
  edges 48x48 r3, tiny 5x5 r12 (every tap clamps), noise 40x40 r30 (the
  ceiling). 0 differing channels out of 41,128. Run it with
  `localStorage.setItem("ih_webgpu","1")`, reload, then
  `await window.__ihGpuBlurSelfTest()`.
- **OPEN: the harness cannot run in CI.** No WebGPU in jsdom or on GitHub's
  runners, so `src/filters.rs` + `src/simd/blur.rs` and
  `app/src/lib/webgpu/blurReference.ts` are now a matched pair with nothing
  enforcing the match. Cheapest guard: a `guardrails` step that fails when one
  side is edited without the other. Until then this drifts silently, and the
  first symptom is an export that does not match the screen.
- **OPEN: `@webgpu/types` is not installed.** The spike ships a hand-written
  `app/src/lib/webgpu/webgpu-types.d.ts` covering only the ~15 interfaces used.
  Swap is: `pnpm --filter stamp-tool add -D @webgpu/types`, delete that file,
  add `"types": ["@webgpu/types"]` to `app/tsconfig.json` (it has no `types`
  field today, so it currently pulls in every `@types/*` package).
- **OPEN: no timing comparison yet, and the numbers so far are NOT a benchmark.**
  Every call creates and destroys its own device and pipeline, which dominates
  at these sizes. The one hint worth keeping: at radius 30 on 40x40 the GPU was
  6.0 ms against the CPU oracle's 13.2 ms, while at radius 1 on 64x64 it was
  29.8 ms against 7.5 ms — i.e. consistent with setup cost dominating and the
  kernel width being where GPU starts to win. Phase 3 (real timing) needs a
  persistent device, a warm pipeline, and realistic image sizes.
- **NOTE: the engine blurs a circular brush region; the GPU path blurs a
  rectangle.** Same two passes over a different extent — Rust applies the
  circular write-back mask *after* the blur. Any wiring into the actual Blur
  tool has to reproduce that mask, or brush strokes will come out square.

## From NIGHT JOB VI (2026-08-05, `night/job-vi`)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: `contentAudit` adds `collectExtraRoots()` to its root set, so Batch's live baselines are no longer listed as orphans. Still open: whether Start fresh should delete the old session's originals, and the one-shot cleanup.

- **DONE: audit finding #2 fixed for single delete, fixture-proven.** Phase 1
  reproduced the leak (two stranded blobs per delete, green tests as evidence),
  Phase 2 inverted the same tests over `collectDeletedPhotoOriginals`. The
  uploadKey baseline goes too — through the guard, so a shared baseline
  survives. 12 tests.
- **OPEN — the other three delete paths leak identically, and they are where
  the real pile came from.** Read-only re-measure on the 4190 QC profile:
  **19 orphaned originals / 55.3 MB, plus 22.6 MB edits + 6.1 MB keyframes
  (~84 MB total) against 1 live photo.** That pile predates tonight and was
  made by gallery REPLACEMENT, not single deletes: `handleDeleteSelected`,
  `confirmDeleteAll`, and `handleStartFresh` all drop entries without
  collecting. 2 and 3 are mechanical now the collector exists; 4 needs the
  manifest-replacement moment found. Extend collect-at-source; still no
  resident sweeper.
- **OPEN — the ~84 MB already stranded needs a ONE-SHOT cleanup, not a
  sweeper.** Collect-at-source only prevents new orphans. Run it after paths
  2–4 are fixed, ideally from the Diagnostics window with the audit's numbers
  on screen before and after.
- **OPEN — `contentAudit` cannot see the batch-baseline roots.** It counts
  logoBaselineRef/textBaselineRef keys as orphans (they are in no manifest).
  Harmless for measuring, wrong for any cleanup driven off the audit's orphan
  list — a one-shot cleanup MUST use `collectExtraRoots()` the way the delete
  path now does, or it will break re-apply while Batch is open.
- **NOTE — audit hook shipped:** `await window.__ihContentAudit()` (dev builds
  or `ih_webgpu` on) returns `{ report, markdown }`. Wired by a Fable agent,
  mirroring the GPU harness pattern.

## From the archive-corruption fix (2026-08-05, `fix/switch-corruption`)

- **DONE: Phase 1 — the ownership guard, fixture-proven both ways.** The repro
  passed against shipped code first (3 tests: one engine document written under
  any photo id, an untouched photo handed an undo stack it never earned), which
  is what made the mechanism evidence rather than inference. Inverted to 8 tests
  over `lib/engineDocument.ts`. `savePhotoEdit` returns a boolean now, and the
  Convex leg in `hooks/useEditPersistence` is gated on it — that leg re-reads
  the engine and builds its own archive, so a refused local write would
  otherwise still have uploaded the wrong pixels. Same bug one layer out, and
  only reproducible signed in.
- **OPEN — ownership is recorded on intent, not completion, in one of the four
  sites.** `loadPhotoFromEntry` calls the session's `loadImageFromPixels`, which
  voids the engine promise (`void stamp.loadImageFromPixels(...)`), so
  `setEngineDocument(entry.id)` runs when the engine has been *handed* the
  pixels, not when it has taken them. A failed load would leave the marker
  naming a photo the engine never got — which is precisely the unguarded
  behavior shipping today, so it degrades to the status quo rather than to a
  refusal. Making the engine load awaitable would let ownership follow the
  document instead of the intent. The other three sites (op-log restore,
  `loadFromSaved`, fresh import) are all recorded after a real await.
- **OPEN — two AppShell delete paths never clear ownership, deliberately.**
  `handleDeleteSelected` and `confirmDeleteAll` (AppShell.tsx ~638 and ~1075)
  null the active photo without a `setEngineDocument(null)`. Skipped on purpose:
  CLAUDE.md says do not add to AppShell, and the omission only ever produces
  `unknown → allow`, i.e. today's behavior, never a false refusal. It leaves a
  stale marker naming a deleted photo, which is harmless now (nothing is left to
  save under it) and a latent trap for any future path that saves without
  loading. Wire it when those handlers move out of AppShell.
- **NOTE — ownership must be recorded BEFORE the `isCurrent()` supersession
  bail, and the reason is counterintuitive.** The marker describes the ENGINE,
  not the UI. A superseded switch still replaced the document, so bailing first
  would leave the marker on the previous photo while the engine holds the new
  one — turning the next entirely legitimate save into a refusal. False
  refusals lose real work, which is worse than the corruption being fixed.
- **NOTE — `window.__ihSaveGuard()` ships UNGATED, unlike `__ihContentAudit`.**
  It returns `{ holding, allowedKnown, allowedUnknown, refused }`. Not behind
  the DEV/`ih_webgpu` gate because the re-measure that decides whether the guard
  works runs against a production build, and the guard's failure mode is being
  inert — allowing everything because ownership is unknown — which is invisible
  without the counts. A healthy build is allow-known-dominant with
  allow-unknown near zero (boot only). High allow-unknown means an ownership
  site is missing and the guard is decoration.
- **DONE: Phase 2 — the switch inherits the overlap guard, and stops waiting on
  the network.** `handleSelectPhoto` called `savePhotoEdit` directly, bypassing
  `savingRef` entirely — that is how one brush stroke became ten concurrent
  uploads of identical bytes. It routes through `flushEditArchive(outgoing,
  { detachCloudUpload: true })` now.
- **NOTE — `flushEditArchive` had to take an explicit photo id, and the reason
  is a trap.** `activeIdRef` is advanced to the INCOMING photo *before* the
  saveOutgoing block runs (set synchronously so gallery cycling reads right), so
  the obvious `flushEditArchive()` with no argument would have asked for the
  outgoing document under the incoming id. Phase 1's guard would then have
  refused it — a correct refusal of an incorrect request, turning a routing
  change into a silently dropped save. The guard caught the naive version of
  Phase 2 before it was written.
- **NOTE — detaching the upload is only safe because the capture is
  synchronous.** In `useEditPersistence`, everything from the engine reads down
  to `encodeArchive` is await-free, so the bytes are in hand before the switch
  continues. An upload that re-read `toolRef` after detaching would read the
  INCOMING photo's document and upload it under the outgoing key — the same
  corruption, in the cloud copy, where the local guard cannot see it. Adding any
  `await` above that line silently breaks this.
- **OPEN — Phase 2's three pins are browser-observable, not fixture-proven.**
  "Switch doesn't wait on network", "upload still lands", "a failed upload can't
  wedge the gallery" (the v7.57 bug) all need a running app. This repo has NO
  React hook-test harness — no `@testing-library`, zero `renderHook` tests, 28
  test files all plain module-level. Proving these in fixtures means adding
  `@testing-library/react`, which is a new dependency and therefore an ADR
  trigger, not a thing to slip into a corruption fix. Phase 6's re-measure owns
  them until then.
- **OPEN — three more `savePhotoEdit` call sites still bypass `savingRef`.**
  `useImageSession` handleAddFiles (~line 250) and AppShell ~659 and ~2167. The
  ownership guard makes them safe from cross-photo writes, so this is now a
  redundancy problem rather than a corruption one. The AppShell two want doing
  when those handlers move out, per "do not add to AppShell".
- **DONE: Phase 3 — redundant uploads skipped by CONTENT HASH, not undo depth,
  and the deviation is deliberate.** The brief specified "record undo depth at
  last successful sync, skip when unchanged". That signal is lossy in an
  ordinary case: paint A (depth 1) → sync → undo (depth 0) → paint B (depth 1,
  redo cleared) puts both counters back exactly where they were over completely
  different pixels, so a depth-keyed skip drops stroke B. Engine mutators are
  not the problem — `set_artboard_border` and `update_text_annotation` both call
  `snap()`, checked in lib.rs/annotations.rs — the collision is undo followed by
  a fresh edit. SHA-256 of the encoded archive makes the skip a fact rather than
  an inference.
- **NOTE — the skip is on the UPLOAD ONLY; the local IndexedDB write is never
  skipped.** That asymmetry is the safety argument. IndexedDB is the restore
  path and has no backup, so a wrongly-skipped local write loses the user's
  work, whereas a wrongly-skipped upload costs cloud freshness until the next
  real edit. Same one-directional bias as the ownership guard.
- **NOTE — `crypto.subtle` is secure-context only.** A dev server reached over a
  LAN IP has no `crypto.subtle`, where the hash would throw into the catch that
  reports "cloud save failed" and silently disable sync altogether. `archiveHash`
  returns null there and the caller uploads — shipped behavior.
- **OPEN — the sync record is session-lived and per-tab.** `lastUploadedRef` is
  a ref, so a reload re-uploads once per photo, and two tabs do not share it.
  Cheap direction to be wrong in, but it means the 28→4 number will look
  slightly worse right after a reload. Persisting it would need a store or a
  Dexie field, which is a `dexie-migration` decision.
- **OPEN — a true edit-epoch belongs in the engine.** One `self.edit_epoch += 1`
  inside `snap()` (single choke point, 21 call sites in lib.rs alone) plus a
  getter would give an exact, hash-free change signal and let the LOCAL write
  skip safely too. Rust change → `rust-wasm-loop` skill, wasm rebuild, and the
  `.d.ts` hand-sync gotcha. Not slipped into a corruption fix.

## Convex audit (2026-08-05, read-only, `fix/switch-corruption`)

Counts are from `brave-ant-608` — the deployment production actually
authenticates against. `pastel-alligator-180` (the one Convex labels prod) is
`readOnly` through the MCP tooling, so it could not be counted directly; every
one of its tables reports an inferred schema of `Never`, i.e. no document has
ever been written to it.

- **VERDICT (Phase 8) — half the schema IS dead, on both axes.** `projects`,
  `images`, `layers`, `annotations`, `history`: **0 client references** (grepped
  for `api.<name>` across app/src) and **0 rows each**. No internal
  cross-references either — the convex/ modules do not call each other. That is
  a complete server-side document model that nothing has ever used, the same
  shape as the empty Dexie `photos` table the GC audit measured. Live tables for
  contrast: users 3, photo_edits 4, shares 9, ai_jobs 8, recent_texts 12,
  subscriptions 0. **Not deleted** — dropping schema is a one-way door and
  Chris's call.
- **NUMBER (Phase 9) — 76 orphaned storage files, 3,535.51 MB (3.45 GB).** Of
  105 `_storage` files totalling 3,644.09 MB, only 29 are referenced by
  `photo_edits.storageId`, `shares.storageId`, or `ai_jobs.{input,mask,output}
  StorageId`. **97% of stored bytes are referenced by nothing.** `crons.ts` is
  empty, so nothing has ever swept them. The dead `images` table also has a
  `storageId` field but holds 0 rows, so it cannot be hiding references. This is
  a billing line, not tidiness — but measure-then-decide, and no file was
  deleted.
- **CONFIRMED (Phase 7) — the cloud copies are corrupt too, and it is 4 for 4.**
  All four `photo_edits` rows carry canvasW 1445 / canvasH 2128 — one canvas,
  four different photoKeys, one userId. At most one of those is legitimately the
  car. One of the keys is `1785902617476-9abnyjzfnrd`, the same `jzfnrd` the
  trace recorded uploading at 0s / 7s / 15.4s / 25s. The corruption reached
  Convex, which is why Phase 2 gated the cloud leg on the ownership guard rather
  than only the local write.
- **OPEN — the four bad cloud rows are still there.** Nothing was deleted or
  rewritten. Repair is a decision, not a cleanup: three of the four almost
  certainly want removing so the next login does not restore the car over three
  photos, but which one is the real car needs a human looking at it.
- **OPEN — no cron, so orphaned storage accrues forever.** Whether a sweeper is
  worth building is the same question the IndexedDB GC audit asked. The upload
  path can succeed at the file upload and fail at the `saveEdit` mutation,
  which strands a file by design.
- **DONE: Phase 4 — the debounce measures idleness again, not render quiet.**
  `flushEditArchive` is a useCallback over `[stamp, savePhotoEdit]`, and `stamp`
  is a fresh object on nearly every engine state sync, so its identity churned
  constantly — and both autosave effects listed it as a dependency. The debounce
  tore down and re-armed its 2.5s timer on RENDER churn rather than on edits,
  which is why photo jzfnrd saved at 0s / 7s / 15.4s / 25s at an identical undo
  count. Held through a ref instead; the effects now depend only on
  `activePhotoId`, `stamp.state.undoCount` and `hasBeenModified`.
- **NOTE — the pagehide/visibilitychange listeners were re-registering too.**
  Same dependency, smaller cost: both listeners were removed and re-added on
  every render that changed `stamp`. They register once for the life of the hook
  now. That path is the last-chance write before the tab closes and had no
  business being churned.
- **OPEN — Phase 4 has no fixture coverage, same reason as Phases 2 and 3.** It
  is React effect scheduling; proving it needs a hook harness this repo does not
  have. The recorder can show it: `saveMs` timings should stop landing at
  identical undo counts. Kept the instrumentation in the worktree for exactly
  that re-measure.

## CLOSED 11-25-2026 — STALE: Convex outage (2026-08-05) — free plan exceeded, deployment disabled

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `discardFailedUpload` is live (`useEditPersistence.ts`) and `convex/storageSweep.ts` replaced the uncommitted cleanup.

- **CAUSE, confirmed from the usage dashboard: File Storage 3.68 GB against a
  1 GB limit — the ONLY resource over.** Everything else is far under: function
  calls 13K/1M, database 65.86 MB/512 MB, database I/O 7.54 MB/1 GB, egress
  0 B/1 GB, search 1.56 MB/512 MB, deployments 6/40. The audit's 3,535 MB of
  orphaned storage IS the outage. Deleting the 76 orphans lands at ~109 MB,
  about 11% of the limit.
- **The deployment is disabled for READS too**, not just writes — the same
  audit query that ran at 00:38 is rejected an hour later. There is no
  programmatic path to clean up until it is re-enabled (support@convex.dev, or
  Pro). The pre-outage audit numbers are the last good reading.
- **NOT the generator: `photoEdits.save` is correct.** It deletes the superseded
  file (`ctx.storage.delete(existing.storageId)`, photoEdits.ts:33) before
  repointing, so re-saving a photo does not strand its previous archive. Checked
  rather than assumed — it was the obvious suspect and it is innocent.
- **THE GENERATOR: upload succeeds, `saveEdit` fails.** The archive is uploaded
  first and the pointer committed second, so any failure between them strands a
  file permanently. v7.57's 8s `withTimeout` on `saveEdit` guarantees one every
  time it trips — the file is already in storage, the mutation is abandoned, and
  the user sees "saved locally only". `generateUploadUrl` 3.1K vs `save` 3.1K on
  the dashboard, with the gap inside the rounding, is consistent with ~76.
- **OPEN — the targeted fix is small: delete the just-uploaded file when
  `saveEdit` fails.** Best-effort, in the existing catch, which already knows
  the storageId. Turns the timeout from an orphan generator into a clean
  abandon. Not done tonight: the deployment cannot take the change and it wants
  its own verification.
- **READY, UNCOMMITTED: `convex/cleanupOrphanedStorage.ts`** — one-shot
  internalMutation. Recomputes the reference set in the same transaction rather
  than trusting the audit's list (a stale id list is how a cleanup deletes a
  live file), scans all five storage-referencing fields including the empty
  `images` table, defaults `dryRun: true`, batches at 200, and REFUSES outright
  if the reference scan returns zero against non-empty storage — that is a
  failed scan, not a clean sweep, and proceeding would delete everything.
  Push with `pnpm exec convex dev --once`, NOT `convex deploy`.

## Phase 1a — scalar mirror (2026-08-05, `refactor/scalar-mirror`) — STOPPED

- **VERDICT: 117 → 109, not 117 → ~90. The brief's own bar was not met, so
  nothing was built.** Full reasoning in
  `docs/engine-worker-scalar-mirror-finding.md` on that branch; both measurement
  scripts are committed so the number is reproducible rather than asserted.
- **The mirror already existed and already had one publisher.** `useEngineCore`
  has exactly two `setState` calls — `INITIAL_STATE` and the one inside
  `syncState()` — and `syncState` already publishes width, height, layers and
  activeLayerId. The pre-mortem's named failure (a JS-side copy nothing owns)
  does not apply here.
- **OPEN — the real latent drift risk is `syncState`'s 71 hand-placed call
  sites across 12 files.** Nothing enforces that a mutation is followed by a
  sync; it is a discipline, not a structure. That is a live correctness question
  TODAY, independent of the worker migration, and it is far cheaper to fix than
  the migration. Best single follow-up from this run.
- **OPEN — 8 repointable sites remain available** (AppShell ×2, BatchSettings
  ×4, ExportPane ×1, useMaskActions ×1). Individually safe — none is
  mutation-adjacent — but they buy 117 → 109, which is why they were left.
- **NOTE — a worker migration's cost is dominated by PLAIN MODULES, not
  components.** 14 of the 38 scalar sites are in `exportImage`,
  `openraster/export`, `oplogPersistence`, `tilesFlush` and `editPersistence`,
  which take a tool handle and have no React state. They need async signatures
  regardless; a mirror can never serve them. The residual 117 is mostly
  buffer-returning calls (`export_png` 7, `get_shape_annotations` 6,
  `get_text_annotations` 6) where the bytes are the point.
- **CORRECTION — `loaded_photo_id` does not exist.** Cited in the brief as last
  night's precedent for "engine-owned truth, exposed, not inferred". `grep`
  finds nothing on master, on `spike/engine-worker`, or in any commit message
  across all refs. What landed is `lib/engineDocument.ts`, a JS-side marker with
  a single publisher — the opposite pattern. `oplog_generation()` exists but is
  op-log persistence state. Do not plan against the engine-side version existing.
- **DONE: syncState coverage audit — 2 real gaps found, both unfixed by choice.**
  `scripts/syncstate-audit.mjs` on `refactor/scalar-mirror`; full write-up in
  `docs/syncstate-coverage-audit.md`. 121 mutator call sites, 65 with no
  following sync, narrowed to 8 by "does it snapshot", narrowed to 2 by hand.
- **OPEN — `handleSelectAll` and `handleDeselect` (useSelectionActions.ts) push
  undo history without syncing.** `select_all` → `snap_selection("Select All")`
  (selection.rs:481); `clear_selection` → `snap_selection("Deselect")` (:507).
  `handleDeleteSelection` twenty lines below does sync — these were missed, not
  decided. Consequence: History panel under-reports a step, and `dirtyRef`
  (`state.undoCount > 0`) reads stale, so a photo whose ONLY change is a
  selection action is not marked dirty and does not autosave. Narrow — any later
  paint syncs and it catches up. **Fix is two lines**, not applied because the
  run was scoped to an audit.
- **NOTE — the audit's six false positives are the useful part.** A sync can
  live in the CALLER (openraster/export → ExportPane) or in a SHARED HELPER
  (useTransforms → commitGeometryChange), and `exportImage.ts` mutates a
  THROWAWAY instance it then frees. Any future version must resolve one hop of
  indirection before reporting; as-is it is 75% false-positive on Tier 1.
- **OPEN — nothing enforces mutation → sync, and that is the root condition.**
  The two gaps are symptoms. A structural fix (engine handle only reachable
  through a syncing wrapper, or a dev-mode assertion that `undo_count()` matches
  `state.undoCount` after each handler) retires the class. Design decision, not
  a cleanup.
- **OPEN — 57 Tier-2 sites unexamined**: non-snapshotting mutators with no
  following sync (`set_editing_shape` ×7, `load_image` ×7, `set_selection_combine`
  ×3 …). May or may not touch a published field.

## CLOSED 11-25-2026 — STALE: Orphan generator closed (2026-08-05, `fix/orphan-on-failed-pointer`)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The client calls `discardFailedUpload`, and quality-slider undo is done (`commit_export_quality`).

- **DONE: `photoEdits.discardFailedUpload` + the client catch that calls it.**
  The upload-commits-before-pointer hole is closed. The catch did NOT already
  have the `storageId` as assumed — it was a `const` inside the try; hoisted to
  a `let`.
- **NOTE — the delete is reference-checked, and that is load-bearing, not
  defensive.** The usual way into that catch is v7.57's 8s `withTimeout` around
  `save`, and a client-side timeout does not mean the mutation failed. Deleting
  unconditionally would leave a `photo_edits` row pointing at nothing — an
  archive that reads as present and decodes to nothing, strictly worse than an
  orphan. The scan is also the authorisation check: a bare storage id has no
  owner, so the only safe rule is "delete only what nobody references".
- **⚠️ DEPLOYMENT ORDER — `discardFailedUpload` is NOT on `brave-ant-608` yet.**
  Verified against `functionSpec`; `convex codegen` generated bindings but
  pushed nothing. Push the Convex function BEFORE or WITH the client
  (`pnpm exec convex dev --once`, not `convex deploy`). Shipping the client alone is
  not dangerous — the call sits inside the swallowing catch — but it collects
  nothing until the function exists.
- **OPEN — the 3.45 GB pile is already gone**, cleared during the outage, so
  there is nothing to sweep retroactively. This only prevents the next one.
- **GOTCHA — a fresh worktree has no `pkg/`** (gitignored wasm output), so
  `stamp_tool` fails to resolve, `useKeyboardShortcuts.test.ts` never runs, and
  the suite reports **344 passing instead of 369** with the failure printed
  ABOVE the summary line. `tail`-ing the output hides it completely. Symlink
  `pkg/` from the main repo the same way `.env.local` is symlinked.
- **DONE: the dot and the save now share one dirty definition.** QC found text
  edits not lighting the modified dot while brush strokes did — not a text bug.
  The dot was `undoCount > 0`; the save is `undoCount > 0 || hasBeenModified`,
  so a photo could be written to disk while the gallery showed it untouched.
  Aligned to the save condition. Slider drags now dot before Apply, which is
  correct — switching mid-drag already saves them.
- **OPEN — the quality slider has an undo that does not undo.** Apply pushes a
  "Compress" marker so History shows a step, but `snap()` captures pixels and a
  quality-only apply changes none. Undo consumes the step, restores identical
  pixels, and leaves the slider where it was. A correct fix puts the quality
  value on the engine `Snapshot` (`push_compress_marker(quality)` + restore on
  undo + a getter) — Rust work, `rust-wasm-loop` gates, wasm rebuild, `.d.ts`
  hand-sync. **Do NOT do the JS-side version** (a map from history depth to
  quality): that is the unowned-mirror pattern that caused the archive
  corruption and the syncState drift within 24 hours of each other.
- **NOTE — brightness/contrast/saturation are already correct.** They snap and
  latch to the slider's released position rather than firing per tick, so one
  drag is one undo step. `set_layer_opacity` does NOT snap — layer opacity is
  not undoable. Unexamined, lower stakes than quality.

## Snapshot parameters — Phase 1 (2026-08-05, `fix/orphan-on-failed-pointer`)

- **VERDICT: Phase 2 is unnecessary — the Snapshot already carries them.**
  `Snapshot` holds `Vec<Layer>` + active/width/height/selection, and `Layer`
  holds visible, opacity, name, mask and both annotation vecs.
  `restore_snapshot` puts all of it back (lib.rs:681-687). Nothing to add.
- **OPEN — three setters never push a step**, though the values they change are
  already captured and restored: `set_layer_opacity` (layer.rs:829),
  `set_layer_visible` (:820), `rename_layer` (:838). No struct change, no format
  change, no ADR. Opacity is slider-driven, so it also needs commit-on-release
  at the UI layer — copy `EffectsSettings`, which latches brightness/contrast/
  saturation to the released position. That UI half is the larger part.
- **OPEN — export quality needs a DECISION before any code.** It is the only
  genuine "undo that does not undo", but quality is not engine state (the codec
  worker encodes, not the engine) and putting it on the Snapshot is a persisted
  -format change → archive v6 → ADR. Three options: (1) onto the Snapshot,
  (2) **remove the "Compress" marker** so no fake step is offered, (3) leave it
  documented. Option 2 is defensible enough that defaulting to (1) would be
  building the larger thing without making the argument.
- **NOTE — the classifier is 94% false-positive on its top bucket**, worse than
  the syncState audit's 75%, for the same reason: a static scan cannot see that
  the RESTORE handles state the OPERATION never wrote. 16 of 17 hits are correct
  code. Treat `scripts/snapshot-parameter-audit.mjs` as a shortlist generator.
- **NOTE — out of scope, confirmed:** blend mode is not an engine concept (no
  field on `Layer`; the Convex `layers` column exists but that table has 0 rows
  and 0 client references), and guides live in `useGuidesStore`, never in the
  engine.
- **DONE: ADR-031 engine half — export quality on the Snapshot.** Captured by
  `make_snapshot`, APPLIED by `restore_snapshot`. `push_compress_marker(quality)`
  snaps then sets (that order matters — a step carrying the incoming value would
  "undo" to the state just requested). `set_export_quality` for the live drag
  with no history; `export_quality()` getter. +331 B (+0.043%), 761,213 →
  761,544. 7 engine tests; cargo 120 default / 203 tiles+patchmatch.
- **DONE: the UI half.** `syncState` publishes `exportQuality`; the slider and
  every export path read `stamp.state.exportQuality`. `useToolStore.quality`
  survives as the PERSISTED PREFERENCE that seeds a fresh document — bound as
  `qualityPreference` so it cannot be mistaken for the display value. Two roles,
  not two owners. The seed is skipped once `undoCount > 0` so it can never
  clobber a restored value.
- **OPEN — quality does not survive reload yet.** That is the last piece of
  ADR-031 and it is the archive v6 work: the binary cloud archive needs the
  field, and the local raw-IDB record needs a tolerant read. Until then a
  reopened photo is seeded from the preference, not from what it was saved
  with. ⚠️ When v6 lands, a RESTORED document must keep its stored value and
  the seed effect must yield to it.
- **GOTCHA — an AI worktree's `pkg/` must be its OWN directory, not a symlink to
  master's.** It was symlinked here to make `stamp_tool` resolve for vitest; a
  `build:wasm` would then have overwritten master's shipped artifact with a
  branch build — the stale-pkg trap the git-routine already warns about, from
  the other direction. Moved the symlink aside and copied the real directory
  before building.
- **NOTE — the pen tool records ONE step per committed path, and that is by
  design.** Verified in the engine: two paths give two "Add Pen Path" steps,
  editing one gives "Edit Pen Path", and undo removes a path on both the
  snapshot and op-log paths. Chris confirmed whole-path undo is good enough.
- **OPEN — per-anchor undo while DRAWING a pen path** (Illustrator-style: Ctrl+Z
  removes the last anchor rather than the whole curve). Not a bug — in-progress
  anchors live in the JS overlay and never reach the engine until commit, so
  there is nothing to undo. Would need either a JS-side anchor history or the
  in-progress path moving into Rust. The latter is a genuine language-tier
  candidate (felix-mender's lane), not a quick fix.
- **NOTE — ADR-031 took THREE tries, and the pattern is worth keeping.** The
  engine change was right first time; both bugs were at the seam. (1) The
  op-log undo path returns before `restore_snapshot`, so quality was dropped in
  exactly the config production ships — invisible to unit tests because a bare
  tool has no started log. (2) The live drag wrote to the engine, so the
  snapshot captured the value being APPLIED rather than the one being replaced.
  204 engine tests and 369 vitest caught neither; a human clicking Ctrl+Z caught
  both.
- **DONE: Ctrl+Z steps back one pen anchor while drawing** (capture-phase
  listener in PenOverlay — the global shortcut binds keydown on `window` in the
  bubble phase and AppShell mounts first, so bubble-phase interception is
  impossible). **DONE: the quality slider commits on release** via
  `commit_export_quality`, so quality is undoable without pressing Apply.
- **DECIDED (Chris, 2026-08-06): per-anchor steps do NOT go in the History
  panel.** `snap()` clones the whole layer stack, so a step per anchor is a full
  document snapshot per anchor: ~7.8 MB each at 1198×814/2 layers, ~96 MB each
  at 4000×3000. Against `DEFAULT_MAX_HISTORY_BYTES` = 512 MB, **six anchors on a
  normal photo would exhaust the budget and start evicting the user's real edit
  history** — a worse bug than the one it fixes. Ctrl+Z already steps per anchor;
  History keeps one entry per committed path.
- **OPEN (only if per-anchor history is ever wanted) — a lightweight history
  entry type** storing the annotation delta rather than the layer stack. That is
  a change to the Snapshot/History model and needs an ADR; it is the only
  version of this that scales.

## From NIGHT JOB VII (2026-08-06, `night/trail-generator`) — ABORTED, premises false

- **⚠️ THE FINDING, and it outranks the night's work: two consecutive briefs
  were built on work that does not exist.** The brief opened with an "already
  verified — do not redo" list: `?nosw=1` / `?nosw=clear` living in
  `swRegistration.ts`, "confirmed in the live bundle"; a cache deny-list for
  sw.js / version.json / WASM "confirmed against production bytes"; "24 tests
  pinning it"; the update path "dark until v7.69". None of it exists. The recap
  that preceded it likewise asserted ADR-032, "the SW is armed and verified",
  and trail squares stopping at 2026-08-04. These are not hazy recollections —
  they carry filenames, test counts, and claimed sourcing. Something upstream is
  recording planned work as shipped, and each brief then treats the last one as
  settled. Until that source is found, every "already verified" list has to be
  re-checked, which is precisely what such a list exists to prevent.
- **NOTE — how the absence was established, since the next brief will probably
  assert it again.** Seven independent checks, not one grep: `find -iname
  "*swregistration*"` across `/home/clj/repo` + `/home/clj/ai-repo` → 0;
  `git log --all --diff-filter=A -- '*swRegistration*'` → never added on any
  branch; `git grep nosw $(git rev-list --all)` → 0 in every commit in history;
  `grep -ril "servicework"` (the broad concept search) → the same four files and
  no new one; `status --porcelain` on all four worktrees → clean; all three
  stashes by name and by content → 0 (stashes are NOT covered by `rev-list
  --all`, and that was the one real hole); the served production bundle
  `index-imCnxPyf.js` → **0** `serviceWorker`, **0** `nosw`. Claim is bounded to
  those two trees — a checkout elsewhere would change it.
- **NOTE — the real SW facts, for whoever picks this up.** `app/src/lib/pwa/`
  holds exactly five files: `skew.ts`, `skewVerdict.ts`, `skewVerdict.test.ts`,
  `swBoot.ts`, `updatePrompt.ts`. Control is BUILD-TIME only: `VITE_ENABLE_SW`
  → `SW_MODE` (`off`/`on`/`kill`) → `__IH_SW_MODE__` via vite `define`
  (`app/vite.config.ts:52`). There is no `URLSearchParams`, no
  `location.search`, no runtime bypass anywhere in the pwa directory. A stranded
  user CANNOT self-rescue by URL. `VITE_ENABLE_SW` appears in no deploy config
  (`netlify.toml` then, `vercel.json` now) and no `package.json` script, so
  production ships `off` and the
  registration code is constant-folded out — matching the v7.41 "shipped dark"
  record. `/sw.js` returns `content-type: text/html`, i.e. the SPA fallback, not
  a worker (verify by content-type, never by HTTP 200).
- **BLOCKED — Phase 1 (observe the update dialog firing in production).**
  Impossible as written and it cannot even fail informatively. Its own fallback
  — "report whether the SW saw the update at all, `registration.waiting` vs
  `installing`" — presumes a registration object; there is none, because the
  registration code never reaches the bundle. Nothing to observe, and no client
  with a warm cache to observe it on. Also required a production deploy, which
  is not an unattended action.
- **BLOCKED — Phase 2 (demo mode offline).** Nothing precaches, so nothing can
  serve offline. The test would confirm only that the app fails offline, which
  is already known from the bundle contents.
- **OPEN — Phase 3, but not as briefed.** Documenting `?nosw=1` would publish a
  recovery path that fails on the exact day it is reached for. What IS worth
  doing: the real recovery procedure is the `VITE_ENABLE_SW=kill` eviction, and
  it is already written thoroughly — including the why of kill-not-unset — at
  `app/vite.config.ts:42-51`. The gap is PLACEMENT, not absence: an incident
  procedure lives in a build-config comment where nobody looks mid-incident.
  Mirror it into README or a support doc. Low urgency while the SW is dark,
  because there is nothing installed in anyone's browser to evict; it becomes
  urgent the moment `on` ships.
- **DONE — Phase 4, the trail generator (`cbb16e7`, unpushed).**
  `gen-trail-data.mjs` ran `git log` with no ref, so it read whatever HEAD
  happened to be and the squares depended on which working tree it ran in: from
  a feature worktree it counted unmerged commits as shipped; from the main tree
  mid-release it missed the commits being released. Both silent. Now resolved
  against `master` (falling back to `main`, then `HEAD` for a detached clone) so
  every worktree agrees, plus a warning naming how many commits it is not
  counting. Caught the residual case on the way in: commits.ts had been
  generated before the v7.68 release commit landed, so 2026-08-06 read 5 instead
  of 6 — **344 → 345 commits**. Same class as Change-summary #15 (2026-07-27),
  which the ordering fix addressed and the worktree workflow reintroduced.
  Gates: `node --check` pass; re-run with 1 unmerged commit warns and leaves
  output byte-identical.
- **OPEN — Phase 5, offline-aware UI.** `navigator.onLine` + the existing toast
  infrastructure: a quiet offline indicator and "will sync when you're back"
  instead of a silent failure, pairing with the shipped `ih_upload_retry` work.
  Genuinely real and independent of the SW — worth doing on its own merits, since
  network failures happen without a service worker. NOT done here because it
  changes visual output, which the project's own overnight rules exclude as
  unverifiable headless. Note the brief's framing ("the app can load offline
  now") is false; the value is honest handling of network loss, not offline
  operation.
- **OPEN — Resize Layer conditional visibility: STOPPED at Phase 1, premise is
  false.** The brief ("hide the tile until a second layer exists") rests on
  "Resize Layer refuses on single-layer documents". It does not. Measured twice
  against the shipped wasm on 4241: a 1-layer document
  (`layer_count` 1, kinds `["content"]`) returns `has_paste_preview() === true`
  after `begin_layer_resize_preview()`. The Rust refuses on exactly one
  condition — `self.active >= self.layers.len()` (`src/layer.rs:983`), an
  invalid active index, not a layer count. Building the gate would HIDE A
  WORKING TOOL from the documents where it works, and would not touch the
  actual complaint. The predicate itself is cleanly derivable if it is ever
  wanted — `stamp.state.layers` is a full mirrored `LayerInfo[]` with
  `kind: "canvas" | "content"` (ADR-016) plus `activeLayerId`, published
  synchronously by `useEngineCore` syncState, so both "total" and "content
  count" are available with no new boundary crossing and nothing to invent
  JS-side. Note the brief's claim that these come from the Phase 1a scalar
  mirror is also wrong — `refactor/scalar-mirror` is **2 commits unmerged**;
  the mirror being relied on is `get_layers()`, which has always been there.
- **OPEN — the REAL Resize Layer complaint, still unfixed.**
  `usePastePlacementTool.ts:123` seeds the initial rect to the entire canvas
  (`{x:0, y:0, width: canvas.width, height: canvas.height}`), so the bounding
  box lands exactly coincident with the image edge and its handles sit on the
  canvas boundary. Nothing visibly changes at the moment of click, which reads
  as "the button does nothing". A regular paste seeds a rect at the pasted
  content's size, comfortably inside the canvas — which is why resizing by
  other means works. Candidate fixes: inset the initial rect, or render handles
  outside the boundary. Needs Chris's eyes to confirm the visual half before
  anyone codes it. The only gate on the tile today is `disabled={!imageReady}`
  (`ToolsSidebar.tsx:368`) — nothing layer-related.
- **OPEN (High) — the signed-in app hangs on "Loading your workspace…" on a
  FRESH ORIGIN.** Found by a second QC session 2026-08-06. Not branch-specific:
  master on a fresh port hung **118 s** with no resolution, and the same build
  logged-OUT loads fine, so it is the signed-in hydration path specifically.
  Clerk calls all return 200 including the Convex token exchange, then **zero
  Convex requests follow** — the app gets a token and never connects. Convex
  runs over WebSocket, so HTTP request tracking shows nothing; whoever picks
  this up should watch the WS frames, not the network panel. Suspected but
  unproven: a fresh origin must hydrate ~12 photos / ~57 MB down from Convex.
  Cross-reference [[project_clerk_two_instances]] (local and prod run different
  Clerk instances; prod talks to the DEV deployment) and the 2026-08-05 Convex
  free-plan outage above — either could be the real cause. **This blocks
  signed-in QC on any new port**, which is why QC now runs logged out.
- **OPEN (Med) — Resize Layer's "targets the selected layer" is still
  unverifiable through the UI.** A default document has 2 layers, "Photo" and
  "Canvas", and clicking the Canvas row does NOT move `layer-active` — so the
  two cannot be compared. A text annotation does not create a layer (count stays
  2). No UI route was found to produce a second SELECTABLE layer, so the
  riskiest step of the resize QC remains proven only by code reading:
  `onSelectLayer` → `setActiveLayer` → `set_active_layer` → `self.active`, and
  `begin_layer_resize_preview` clones `self.layers[self.active]`. Two questions
  fall out and neither is answered: is the Canvas row deliberately unselectable,
  and if so is `hide_layer` still correct when the artboard is active?
- **OPEN (Low) — layer rows carry selection only via the CSS class
  `layer-active`**, on plain `<li>` elements with no `aria-selected` or
  `aria-pressed`. Screen readers and automation cannot tell which layer is
  active. WCAG 2.1 AA is a project invariant, so this is a real gap, not polish.
- **RESOLVED 2026-09-29 by option (1), see ADR-074** (`lib/avifEncoder.ts`).
  Kept for the record: **Chris wants real AVIF encoding, and it is a dependency decision.**
  No encoder exists anywhere today: nothing in `package.json`, no `ravif`/
  `rav1e` in `Cargo.toml`. Chrome decodes AVIF but cannot encode it from a
  canvas, and that is not a flag — there is no browser API to reach. Options:
  (1) `@jsquash/avif` — **7.97 MB unpacked**, one transitive dep
  (`wasm-feature-detect`); lazily importable so it need not hit the initial
  bundle, but it ships a second wasm alongside `stamp_tool`. (2) a `ravif`
  feature in the crate — keeps one wasm but lands in the size gate the
  `rust-wasm-loop` skill governs, and the crate currently has no AV1 anything.
  (3) WebCodecs `VideoEncoder` av01 + hand-rolled ISOBMFF muxing — no
  dependency, but writing an AVIF container by hand is its own project. A new
  dependency of that size is an ADR trigger either way. NOT started — the
  honesty fix (`fix/export-size-honesty`) stands on its own and is what stops
  files being mislabelled in the meantime.
- **OPEN — co-locate Canvas Size and Resize Layer in one toolbar area**
  (Chris, 2026-08-06: "maybe canvas resize and layer resize in the same toolbar
  area"). Worth knowing before designing: they are ALREADY one component —
  `LayerSettings.tsx` renders "Move or Resize Layer", Guides, and Canvas Size
  as three `show(section)` blocks, and the `section` prop is what splits them
  apart across surfaces. So this is likely a question of which sections render
  together in the Edit group rather than a move of code. Design call, Lacey's
  lane; explicitly deferred, not part of `fix/resize-layer-handles`.
- **NOTE — Resize Layer already targets the Review → Layers selection**,
  verified 2026-08-06 so nobody re-opens it: `onSelectLayer`
  (`AppShell.tsx:3373`) → `stamp.setActiveLayer` → `t.set_active_layer(id)`
  (`useLayers.ts:59`) sets `self.active`, and `begin_layer_resize_preview`
  clones `self.layers[self.active]` (`src/layer.rs:987`). No gap.
- **NOTE — AVIF stays in `EXPORT_FORMATS`** (Chris, 2026-08-06), so the export
  fix is the honest-size hint plus a runtime-detect path, not removal. See the
  export-size findings above; that work merges separately.
- **OPEN — find the source of the phantom records.** Candidates worth checking:
  a SESSION_LOG or night-plan file that records intent in the past tense, an
  agent summary written before its gates ran, or a hand-written brief carried
  forward without verification. This is the highest-value item in this section;
  everything above is a symptom.

## CLOSED 11-25-2026 — STALE: drag-and-drop sometimes adds a duplicate photo (2026-08-07)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The window drop listener now returns on `e.defaultPrevented` (`AppShell.tsx`), and the New dialog's drop zone prevents default, which was the double-add path.

Reported by Chris, seen on **initial** drag-and-drop into an empty gallery.
Upload and paste are clean — neither goes near the window drop listener.

**NOT REPRODUCED.** Six attempts, all synthetic `DragEvent`s: 2 files with
photos loaded, 1 file with photos loaded, 1 file repeated, 2 files into an
empty gallery, and the full `dragenter → dragover → drop` sequence with the
drag overlay confirmed engaged. Every one added exactly the right number.

**What IS established, from code and from one live observation:**

`NewActions.handleDrop` (`features/upload/NewActions.tsx:183`) calls
`preventDefault()` but never `stopPropagation()`. The native event keeps
bubbling to AppShell's `window` drop listener (`AppShell.tsx:1894`), so a drop
**on the dashed dropzone** is handled twice. Observed live: both ran for the
same drop.

What the second handler does depends on the file count (`AppShell.tsx:1885`):

| Files | Window handler | Effect seen |
|---|---|---|
| 1 | `openImportDialog(files[0], files[0])` | photo added by NewActions **and** an "Add this image" dialog opens for the file already added. Answering "new gallery image" would add it twice |
| 2+ | `handleAddPhotos(files)` | should double-add — did not in any test |

A drop anywhere OTHER than the dropzone only reaches the window listener, so
one add. That asymmetry is a plausible "sometimes".

**To settle it, the next person needs a real OS drag** — a synthetic DragEvent
carries untrusted events, a different target under the cursor, and canvas
blobs instead of filesystem handles. Record: file count, photos added, whether
an "Add this image" dialog appeared, and whether the drop landed on the dashed
box or elsewhere.

**If confirmed, the fix is one line** — `e.stopPropagation()` in
`NewActions.handleDrop`. Not applied, because a fix for an unreproduced bug is
a guess.

A false start worth not repeating: I briefly called this confirmed off a photo
count of 5. That was a transient value read during the dialog's own render; the
settled count was 4 with no duplicates.

## Marketing nav glide — fix applied, mechanism verified (2026-08-09)

In the tree, uncommitted, alongside the button-set image work:
`marketing/src/styles.css` + `marketing/src/components/Nav.tsx`.

**Symptom.** Chris: "hover bar in menu is off again." Two phone shots: the bar
under "Architecture", caught mid-travel, renders as a left-dark → right-bright
gradient; the bar under "Trail Log", at rest, renders as a clean solid rule.

**Ruled out by measurement, do not re-litigate:**

| Suspect | Measured | Verdict |
|---|---|---|
| Horizontal misalignment | `dLeft` / `dW` = **0.000px** on all 5 links, at rest and hovered | not it |
| Bar tracks text box, not glyph ink | overhang 0.29 / 0.29 / −0.24 / 0.72 / −1.00 px | sub-pixel, not it |
| Sub-pixel rounding (the old v7.54-era bug) | rects already used, not `offsetLeft` | already fixed, still holding |
| `prefers-reduced-motion` | was `reduce` on Chris's Win11; he turned Windows "Animation effects" back on | separate issue, closed |

**Hypothesis behind the change (NOT proven).** The bar was `width: 1px` blown
up by `scaleX(var(--gw))` — up to 73x for "Architecture". An animating
transform promotes it to its own compositor layer, which is rasterized at the
element's layout size (1px) and stretched by the GPU; a stretched 1px texture
is a smear, which would explain soft-while-moving / crisp-at-rest exactly.
The change animates `width` instead. The bar is `position: absolute`, so this
lays out one 2px element and reflows nothing.

**Why it is unverified.** Chrome was never frontmost during the session. In a
backgrounded tab it freezes CSS animations *and* returns fallback `var()`
substitutions from `getComputedStyle` — the old build reported
`transform: matrix(0,0,0,1,0,0)` (scaleX **0**) while `--gw` was plainly `"35"`.
Any glide reading taken from a hidden tab is worthless; that trap cost a false
"regression" call mid-session. **Verify with the window actually in front.**

**If it turns out the smear was only phone-screenshot downscaling of a 2px
line, revert both hunks** — the scaleX version's geometry was never wrong.

### Verified 2026-08-09, partially — by the next session

The hidden-tab trap above is real and reproduced exactly: `visibilityState`
`"hidden"`, `getComputedStyle(glide).width` reporting **`0px`** while `--gw`
was plainly `"35px"`. That reading is a fallback substitution and must not be
trusted, exactly as this note warns.

What DOES survive it is `getBoundingClientRect()`, which reflects real layout
rather than a computed-style substitution. Against the built site on a fresh
port:

| Measure | Glide bar | "Home" link |
|---|---|---|
| left | 674.90 | 674.90 |
| width | **35.00** | 35.00 |
| height | 2.00 | — |

So the **mechanism is confirmed**: the bar is now a real 35px-wide element
rather than a 1px one scaled 35x, and its geometry still lands on the link
exactly. A forced screenshot also renders it as a clean solid rule at rest.

**Still not verified: the mid-travel frame** — the actual symptom. Animations
are frozen in a hidden tab, so nobody has yet seen the bar *while it moves*
under the new code. The hypothesis (GPU-stretched 1px texture) predicts this
fixes it, and the change is sound regardless, but the smear itself remains
unobserved-after. Worth one look with the window frontmost.

### Closed as far as measurement can take it, 2026-08-09 (third pass)

Geometry re-measured across **all five** links, not just Home. `transition:
none` first — otherwise a hidden tab freezes the transition at 0% and the bar
reads `width: 0` with an identity transform, which is the same worthless
reading that caused the earlier false regression call.

| Link | Bar width | dLeft | dWidth | Transform |
|---|---|---|---|---|
| Home | 35.00 | **0** | **0** | translate only |
| Architecture | 72.89 | **0** | **0** | translate only |
| Features | 51.97 | **0** | **0** | translate only |
| Pricing | 41.24 | **0** | **0** | translate only |
| Trail Log | 49.83 | **0** | **0** | translate only |

Max absolute error across all ten measurements: **0.000px**.

**The `anyScale: false` result is the one that retires the hypothesis**, and it
is categorical rather than a sample. `getComputedStyle(glide).transform` is
`matrix(1, 0, 0, 1, …)` at every stop — pure translation. The smear mechanism
REQUIRED a `scaleX` resampling a 1px-wide texture; a translation samples 1:1 at
every width and every point in the travel, so there is no frame at which the
old artifact could occur. This does not depend on catching the animation
mid-flight.

**What is left is a perceptual call, and it is Chris's to make, not a
session's.** The symptom was only ever reported from phone screenshots, and a
desktop Chrome at localhost cannot answer it. The relevant build is already
deployed: a local `pnpm run build:marketing` produces `index-wlAWpulG.js`,
the identical hash `image-horse.vercel.app` serves. So the check is "open the
live site on the same phone", with no local server involved.

If it still reads soft there, the remaining explanation is the one this note
already flagged — phone-screenshot downscaling of a 2px line — and both hunks
should be reverted, because the scaleX version's geometry was never wrong.

---

## ~~The third atomic-capture shape~~ — DONE v7.88

Closed same day. It was four sites, not two (`useCanvasActions` had two of its
own), all now on `capture_composite_excluding_background()`. Measured 3.45×
faster than the three-getter form. Details in ADR-024.

**~~One piece deliberately left~~ — DONE.** `useExportDimensions` now uses
`export_dims_excluding_background()`. Measured on a 1385×2068 document:

| Path | Time |
|---|---|
| two getters (old) | 39.9 ms |
| **dimensions-only (new)** | **17.4 ms** — 2.29× |
| `capture_composite_excluding_background()` + reading `.rgba` | 27.2 ms |

The third row is why the obvious reuse was wrong, and it is now measured rather
than argued: routing a caption through the pixel capture is faster than the old
pair and still 56% slower than asking for what you want, because
`getter_with_clone` copies ~11 MB you discard.

**⚠️ And the framing everyone had — including this note — was wrong.**
`useExportDimensions.ts` said it computed "the export dimensions shown on the
Share button". They are not shown. `exportDims` has exactly one consumer,
`<ShareButton canvasW= canvasH=>`, and ShareButton passes them to `createShare`,
which writes them into the Convex **`shares` table** (`schema.ts:192`).

So they are persisted share metadata on a public link, not a caption — which
makes the atomic-capture argument stronger, not weaker. A caption that is
briefly wrong self-corrects on the next render; a wrong width stored against a
share is wrong for the life of the link. Headers corrected in both the JS and
the Rust.

## `useExport` is four-fifths unreachable (found v7.88)

`useExport` returns five members. Only **`exportBlob`** has a caller.

| Member | Reachable? | Evidence |
|---|---|---|
| `exportBlob` | **yes** | `useCanvasActions.ts:166`, `AppShell.tsx:2888` |
| `exportPng` | no | `AppShell.tsx:2887`'s `exportPng={...}` is a *prop name* on `ShareButton`; its lambda calls `stamp.exportBlob("png")` |
| `exportAs` | no | already noted in `docs/Change-summary.md:3057` |
| `generateThumbnail` | no | — |
| `generateThumbnailUrl` | no | — |

**Do not delete on this evidence alone** — repo precedent (`useRealTier`) is
that a zero-reference export can be a missing wire. But this case is
distinguishable and the distinction is the useful part: `git log --all -G
"\.generateThumbnail"` returns **no commits at all**, so no caller was ever
lost. Supporting signals: `generateThumbnailUrl` emits JPEG q0.82 while the
entire gallery pipeline is WebP q0.78 (`lib/workingCopy.ts:6`), and the
`PhotoStrip` its comments name does not exist (the real strip is
`GalleryBar.tsx`). It is a spec awaiting a consumer.

The standing "zero-reference export" note in `Change-summary.md` therefore
undercounts this file: it is four of five, not one.

---

## ✅ RESOLVED v7.96 — `has_transparency()` cost a full composite, on every sync

**Found a5 (2026-08-09), fixed 2026-08-10 by DELETION, not optimization.**
Nothing consumed the value: `CanvasArea` was its only reader and stopped gating
on it in `5e46921` (2026-06-27) when the checkerboard became unconditional CSS.
Removed from `UiStateCapture`; `has_transparency()` stays as a method.
Measured on the production build: `syncState` **30.9 ms → 0.0 ms**. None of the
three approaches below was needed. Kept for the record — and for the lesson,
which is to check for a consumer before designing a cache.

### Original entry

**Measured in the browser, production build, 1385×2068 document:**

| Call | Time |
|---|---|
| `get_image_data()` — the composite alone | 69.27 ms |
| `has_transparency()` | **61.91 ms** |
| The other **ten** `capture_ui_state` fields combined | **0.313 ms** |

One field costs roughly **200×** the other ten put together, and it is the only
one that is not a plain field read.

```rust
pub fn has_transparency(&self) -> bool {
    self.get_image_data().chunks_exact(4).any(|px| px[3] < 255)
}
```

`.any()` short-circuits, but `get_image_data()` does not — it composites every
layer into a full-document RGBA buffer *first*, so the scan's early exit saves
nothing. The composite is the whole cost.

**Where it lands.** `syncState` has **74 call sites** and calls this once per
sync. It is NOT per-frame: `usePaintTool` calls it at stroke END (mouse-up) and
its own comment is explicit that the per-frame path is untouched. So this is a
~60 ms hitch when you lift the brush, finish a layer operation, or undo — 
perceptible, not a dropped frame.

**Not introduced by a5, and not made worse by it.** Before: eleven reads, one of
which composited. After: one capture, still compositing once. Same cost, one
boundary crossing instead of eleven.

**Why it is not fixed here.** Engine work with its own correctness surface, and
a5's scope was the capture. Options, roughly in order of appeal:

| Approach | Note |
|---|---|
| Track transparency as engine state, updated on mutation | No composite at all; needs every mutation path to maintain it |
| Answer from layer metadata where it can | A single opaque full-bleed layer cannot have transparency; short-circuits the common case |
| Composite lazily, bail on the first transparent pixel | Still allocates; helps only when transparency appears early |

Same family as the exclude-background finding fixed in v7.88 — a getter that
recomputes a whole-document product to answer a small question — except this
one is on the drawing path rather than the export path.

---

## CLOSED 11-25-2026 — STALE: `useExportDimensions`' cancellation guard has no test (v8.6, 2026-08-11)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `app/src/app/session/useExportDimensions.test.ts` pins the cancellation flag (#67).

**What shipped.** ADR-024 Stage 3.5 made the effect's engine read an `await`.
An effect callback cannot be `async` — React reads the returned Promise as its
cleanup — so it became an async IIFE with a `cancelled` flag set by the
cleanup, and `dims.free()` on both paths.

**Why the flag matters.** The deps refire on every edit that can move the tight
bounding box. Behind the worker two composites can be in flight at once and
finish in either order, so without the flag a stale pair wins whenever the older
one lands last. These numbers are written to the Convex `shares` table, so a
wrong size is persisted against a public link and no later render corrects it.

**The gap.** The `await` itself is covered — the migration ratchet mutation-kills
a dropped keyword. The **guard is not**. Delete the `if (cancelled)` branch and
every gate stays green.

**Why it was not fixed in the same session.** There is no React hook-test
harness in this repo: no `renderHook`, no `@testing-library/react`, and the one
existing hook test (`useEffectiveTool.test.ts`) works only because that hook is
a pure function of its arguments. `useExportDimensions` holds `useState` +
`useEffect` and cannot be called directly. Closing this means either adding a
testing-library dependency — a trigger-level decision that wants an ADR and
Dara, not a 2am call — or hand-rolling a `react-dom/client` + `act()` harness in
jsdom, which is a first-of-its-kind piece of infrastructure for this repo and
deserves its own session.

**Also unverified in the browser.** The effect's async branch never ran during
the v8.6 check: it early-returns unless the exclude-background preference is on,
and no control for that preference was found on the export dialog or the tool
panels. Worth confirming that preference is still reachable from the UI at all —
if it is not, this effect is dead code in practice and the question changes.

---

## b1 / `primeTextMetrics` — the precondition is false (v8.10, 2026-08-11)

**Status: investigated, not built. Stop condition fired.**

The Stage 3.5 plan for `textMetricsCache.ts` rests on one claim in that file's
own header: *"Every call site below already tolerates a miss, because they all
had a fallback before this module existed."* Nobody had tested it. It is false.

| Call site | Kind | On a miss |
|---|---|---|
| `CanvasArea:2118` | render | ✅ JS-measured box center |
| `CanvasArea:2288` | render | ✅ `sx - bgPad` |
| `useTextTool:251` | commit | tolerates — commits at the **uncorrected anchor** |
| `useTextTool:368` | re-edit | tolerates — the re-edit cycle **drifts** |
| `BatchSettings:1053` | batch | ❌ **throws by design**, skips the photo |
| `BatchSettings:1188` | batch | ❌ **throws by design**, skips the photo |

**And it would not even throw.** The miss path is
`Array.from(tool.measure_text(...))`. Once that returns a Promise, `Array.from`
yields `[]` — truthy — so `if (!m) throw` never fires, `m[0]` is `undefined`,
and the corner-align arithmetic produces `NaN` for every photo in the batch.
Verified in node. This is a truthy trap created *by the conversion*, inside a
JS caller, which `engine-call-audit.mjs` cannot see by construction — it lists
truthy traps at the engine call site, not ones the conversion creates upstream.

**The corrected shape.** Split by whether the caller can await, not by module:

| Sites | Fix |
|---|---|
| 2 render (`CanvasArea`) | `primeTextMetrics()` + existing fallback — the original plan, correct here |
| 4 non-render (`useTextTool` ×2, `BatchSettings` ×2) | **await the engine directly** — no miss, no drift, no skipped photos |

The three sites the audit counts are the `fill()` thunks *inside* the cache; the
work was always the six callers. Executing the original step 3 literally —
"remove the synchronous engine calls from the miss path" — ships the NaN batch.

**Why it was not built in the same session.** The plan's own stop condition says
to stop and report if this claim fails, and the corrected job is roughly twice
the size described (two call sites plus four caller conversions, in three
files). It wants a session with a full commit budget, not the last slot of one.

**When it is built, the acceptance test is arithmetic, not a green gate.** Type
text, commit, and confirm the committed position matches the preview to the
pixel — a2's own verification was predicted (503, 771) vs actual (504, 771). A
4px drift passes every gate in this repo.

- **ADR-024-F3 — build the autosave archive INSIDE the worker (filed v8.33,
  2026-08-13).** Signed-in autosave's `capture_state()` hands 29.5 MB of raw
  document across the port and keeps the engine busy for hundreds of
  milliseconds; v8.33's stroke gate schedules AROUND that cost, F3 removes it.
  Encode the SavedEdit archive in the worker — the PNG encode it already does —
  and return ~1–2 MB. Also shrinks the engine-busy window so a stroke starting
  just after a capture begins stalls far less. Touches `useEditPersistence`'s
  capture/`encodeArchive` seam and the detach-safety reasoning at
  `useEditPersistence.ts:390` — read that comment first; it explains why the
  capture must complete before any await used to matter, and the same argument
  needs restating for the in-worker version. Its own session.

- **ADR-024-F4 — record clone stamp / emoji / Magic Eraser in the op log
  (filed v8.35).** They are the unrecorded edits behind the fast-refresh data
  loss; v8.35's coverage-keyed 300 ms autosave is the mitigation, replay is the
  fix. Clone op is deterministic from (source, path, params). Emoji needs a
  pixels-vs-codepoint decision — b2's no-pixel-carrying rule applies. Engine
  work, own session, `rust-wasm-loop` gates.

- **ADR-024-F5 — worker blit is full-frame (filed v8.35).** The local path had
  dirty-tile flushes (`ih_tiles_flush`); the worker's `blit()` recomposites the
  whole document every frame. This is the likely residue behind "brush still a
  little slow" and "stamp slower than paint" after the v8.34 backpressure fix.
  Port the tile path into the worker blit; measure before/after with the
  hardware-rate stroke protocol.

- **✅ ADR-024-F6 CLOSED in v8.36 (same night, 2026-08-13 ~23:00) — all four
  links fixed, mutation-tested, acceptance-passed on BOTH engine modes.**
  What shipped, link by link: (2) the coverage check
  (`undo_count > oplog_cursor` ⇒ untrustworthy) committed with its 4 unit
  tests; (3) the race closed with a per-photo **invalidation epoch** —
  bumped synchronously on EVERY signal (dedup included), captured by
  `saveOplogInner` at its fire-time check, re-checked before the transaction
  (abort: nothing written at all) and after it (re-mark `stale: true` on the
  manifest the save itself just wrote — the only writer that provably can,
  since a dedup'd signal writes nothing and a racing one can be overwritten).
  Plus: an untrustworthy flush now DISARMS the pending debounce. 6/6
  mutations killed (3 TS gates, 3 Rust sites). (4) undo-0 root cause found:
  `undo_count`/`redo_count`/`history_labels` gated the log-cursor path on
  `layers.len() == 1` — the pre-ADR-016 predicate that counts the artboard
  Canvas — while `try_oplog_undo` uses Canvas-aware `oplog_in_scope()`; a
  restored artboard doc (hist deliberately cleared) reported 0 with the log
  ready to rewind. All three sites now use `oplog_in_scope()`, pinned by
  `restored_artboard_document_reports_its_log_depth_not_zero`. Acceptance:
  paint + stamp + 900 ms refresh → BOTH strokes survive, undo live, on
  worker AND `=0` (was: stamp gone, deterministic). wasm 774,688 → 775,604
  (+916 B, the inlined scope predicate ×3). The REAL fix remains **F4**
  (record these ops in the engine); F6's mitigations then become belt and
  braces. Original diagnosis kept below for the record:
  1. Clone stamp / emoji / Magic Eraser never touch the op log (`end_stroke`
     pushes history only; engine `oplog_broken` is set ONLY by snapshot-restore
     undo and layer changes — `lib.rs:702,1386` — never by the unrecorded edit
     itself, despite `oplog_is_broken`'s doc comment claiming otherwise).
  2. `isLogTrustworthy` tested only broken + multi-layer; its reason string
     said "unrecorded edit or multi-layer" from day one — the first half was
     never implemented. **A coverage check (`undo_count > oplog_cursor` ⇒
     untrustworthy) is now written, unit-tested and mutation-tested, SITTING
     UNCOMMITTED in the working tree** (`oplogPersistence.ts` + tests).
  3. **The check fires but LOSES A RACE**: the 2 s-debounced `saveOplogNow`
     armed by an earlier RECORDED edit rewrites the manifest `stale: false`
     after the invalidation marked it. The save path never consults the
     session `invalidated` set. IDB inspected at loss time: manifest
     `stale: false`, opCount 1 — while the **edits archive held undoStack
     length 2, both strokes, perfectly saved.** The data is written; restore
     discards it.
  4. Restore trusts the clean-looking log AND lands at undo 0 (not even the
     log's 1 replayed op) — the replay/undo-rebuild itself needs a look.
  The session's work: make `saveOplogInner` honor/re-check invalidation
  atomically (abort if `invalidated.has(photoId)` or re-verify trustworthiness
  inside the save), find why replay landed at undo 0, then the acceptance:
  paint + stamp + refresh at 900 ms survives on BOTH modes (the exact scripted
  repro is in session notes / memory). Vivek-lane; persisted-format wise this
  is flag-and-logic only, no schema change. The REAL fix remains F4 (record
  the ops in the engine).

- **Text tool — split the bounding-box handle semantics (Chris, 2026-08-13,
  re-confirmed 08-14).** His spec: add a NEW handle on the LEFT edge of the
  text bounding box that resizes the TEXT (font size); the CORNER handles are
  then reserved for actually making the BOX bigger (reflow area), not scaling
  the glyphs. "Use rust when you can" — the text metrics/layout already live
  in the engine (`build_text_annotation`, primeTextMetrics twins), so the
  size math and hit-testing belong engine-side; the JS keeps only the drag
  wiring. Its own session: handle rendering, hit zones, cursor feedback,
  and a QC pass on text reflow. ⚠️ Was reported "filed" on 08-13 but never
  actually written here — this entry corrects that.

- **Text reflow — corners resizing a REAL bounding box (filed from the
  2026-08-14 night session, Task 1).** The handle rearrangement shipped (left
  square-on-stem = font size; the eight font-scaling box handles removed), but
  corners cannot resize a box tonight because THERE IS NO BOX: `boxW`/`boxH`
  in the CanvasArea text overlay are derived from measured text each render,
  text wraps only at manual newlines, and no wrap width exists in the model.
  Two candidate designs, different costs:
  1. **Stored wrap width** (the real fix): `width` on the text annotation →
     TextParams, the annotation encode/decode in `ops.rs`, engine line-breaker
     (`ab_glyph` is already in the crate; `measure_text` exists via
     textMetricsCache) — a persisted-format change ⇒ **ADR + dexie-migration
     skill, not a night job**. Any new struct-returning measurement API must
     go through `lib/engine/captureMarshal.ts` or its contract test fails.
  2. **Commit-time newline baking** (cheap, lossy): corner drag computes a
     wrap width for the SESSION only, text is committed with hard newlines
     inserted. No format change — but one-way: widening the box on re-edit
     cannot tell user newlines from baked ones. Chris would notice. Decide
     awake, not at 1am.

- **Top bar left cluster overlaps the toggle group at 1000–1200px with both
  side panels open (found 2026-08-20, during the oval/sizing pass — PRE-EXISTING,
  not caused by it).** The bar is `grid-cols-[1fr_auto_1fr]`. At that width the
  panel gutters shrink the bar's inner box to ~532px, so each `1fr` column is
  ~130px while the left cluster's own content (Undo pill 84 + divider + Zoom
  pill 84 + two 12px gaps) is **193px**. Grid does not shrink it — it spills
  right, under the center column, and the center column is later in the DOM so
  it paints on top and takes the clicks.

  Measured on master with the component changes stashed, at 1100px, Tools +
  Review both open:

  | | master (before the oval pass) | after |
  |---|---|---|
  | Left column width | 130px | 143px |
  | Left cluster content | 193px | 193px |
  | Zoom ↔ toggle-group overlap | **38px** | **26px** |
  | `elementFromPoint` at Zoom-in's center | **"New"** | **"New"** |

  So **the Zoom-in button is unclickable in that band** — the click activates
  New. The oval pass narrowed the center pill (188 → 164) and therefore reduced
  the overlap, but did not remove it and was not its cause.

  The fix is a layout decision, not a size tweak: either drop the `1fr_auto_1fr`
  grid for a flex row that lets the center move off-center under pressure, or
  extend the existing `compact` collapse so the Undo/Redo pill (or the divider
  and gaps) also drops in the BP_TIGHT band, the way `narrow` already does.
  Both change where the toggles sit — Chris's call, not a passing edit.

---

## `dead-exports-audit.mjs` counts a name in a COMMENT as a reference

Found 2026-09-09 while adding `detect.test.ts`. Not fixed — adjacent to that
session's target, and the audit's baseline is a blocking CI ratchet, so
changing what it counts is its own change with its own numbers.

The audit decides an export is used by testing whether any *other* file's raw
text contains the identifier:

```js
const word = new RegExp(`\\b${name}\\b`);
for (const [other, otherText] of source) {
  if (!word.test(otherText)) continue;
  ...
  else external++;
}
```

No comment stripping, and `.test.ts` files are skipped only as *sources* of
exports — they still count as *referrers*. So a same-file-only export escapes
the report if its name appears anywhere, including in prose.

Reproduced by accident: `softwareAdapterMarker` was exported and used only
inside `detect.ts`, and the audit passed because a comment in `detect.test.ts`
explained why the tests deliberately do **not** call it. A comment saying "we
never use this" is what convinced the audit it was used. The export has since
been dropped, so the count is honest again by luck, not by the check.

Same family as the `guardrails.sh` hazard already in CLAUDE.md — a text grep
that cannot tell a comment from code. The difference is the direction of the
failure: guardrails goes RED on prose (loud, annoying, safe), this one goes
GREEN on prose (quiet, and it is the direction that lets things through).

Fix when someone is next in that file: strip `//` and `/* */` before matching,
then re-baseline. Expect the count to RISE, and expect some of the new entries
to be real.

## `history_max_bytes` is exported and never called (found 2026-09-12) — RESOLVED 2026-09-18, see the entry near the top

`src/settings.rs:62` exports it through `wasm_bindgen`, and its own doc comment
says why: *"JS estimates the depth from the live document size and this number;
hardcoding 512 MB there would be a second copy of a value that already lives
here."* That JS never arrived — `git log --all -G "history_max_bytes" -- app/src`
returns nothing, so the wire was **never connected**, not lost.

It came in with #127 (the undo-degradation warning, ADR-052). So either the
warning is computing its depth from a hardcoded number after all — the exact
duplication the export exists to prevent — or it is not computing it at all.
**Check which before deciding**: wire the caller up, or delete the export.

Not fixed here because it is another feature's decision, and because the gate
that should have caught it cannot — see `docs/vacuous-checks.md`.

---

## CLOSED 11-25-2026 — STALE: The long-form date formatter is written twice

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The two formats now differ on purpose ("a decision, not drift", `marketing/src/data/posts.ts`).

`fmtDate` in `marketing/src/pages/Trail.tsx` and `fmtPostDate` in
`marketing/src/data/posts.ts` are the same eight lines: parse `YYYY-MM-DD` off
the string and render `13 August 2026`. Both parse from the string rather than
through `new Date(iso)` on purpose — a bare ISO date is read as UTC midnight and
rendered in the reader's local zone, so anyone west of Greenwich sees a release
land a day early — and that reasoning is now also written out twice.

**Left duplicated deliberately.** The blog session's scope was the blog, and
`posts.ts` has to stay importable by `seo.ts` (which the prerender loads under
Node), so the shared home is a new module rather than either existing file. Two
copies with a pointer comment is not yet worth a third file.

**Do it when a third caller appears** — that is the point at which "they might
drift" stops being hypothetical. `marketing/src/lib/date.ts` is the obvious
home; `lib/` already exists for `analytics.ts`.

---

## CLOSED 11-25-2026 — STALE: `dialogZoom` is down to one consumer

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `dialogZoom` was removed (`animations.ts`).

Retiring `ObjectRemovalModal` (its mask painter moved onto the canvas) left
`dialogZoom` in `app/src/lib/animations.ts` with exactly one caller,
`UploadDialog`. That file's own comment says a variant used once is
indirection rather than a single source of truth — so by its own rule the
variant should now be inlined, or kept only because a second dialog is
expected back.

**Left alone deliberately.** The variant exists because the two dialogs had
already drifted (`scale: 0.95` vs `0.96`) and nobody could see it; deleting the
record of that is how it comes back. It is also out of scope for the session
that removed the modal — a one-line animation change in an unrelated feature is
exactly the "clean up while I'm here" edit the rules forbid.

**Do it when** a modal primitive consolidation happens anyway — the three-modal
convergence onto `ui/dialog` already tracked above is the natural moment.

---

## Gates that report "skip" where they were built to run (found 2026-09-20)

Found while building `scripts/gate-run.sh` (the shared gate-runner, #107) by
reading the scripts and one real CI log rather than the job names. **None of
these is fixed** — each needs a decision, and that session's target was the
helper. Listed newest evidence first.

| # | Where | What it actually does | Evidence |
|---|---|---|---|
| 1 | `guardrails.sh` matched pairs (×3) | **Never run in CI**, the one place their own message says they run | run 35487378044 |
| 2 | `dead-exports-audit.mjs` wasm half | **Never runs in CI** — no `pkg/`, so the engine-export count is always 0 | same log |
| 3 | `ci.yml` wasm sha step | an empty sha is green, and silently disarms the sentinel's tier 2 | read, not yet reproduced |
| 4 | `docs/vacuous-checks.md` | referenced 5× in this file and in `ci.yml`; **the file does not exist** | `git ls-files` |

**1 — the three matched-pair checks.** `blur-oracle-pair`,
`rotated-anchor-pair` and `blur-shader-pair` all begin
`git merge-base origin/master HEAD || true` and print
`skip …: no origin/master to diff against (runs in CI)` when it fails.
`actions/checkout@v4` defaults to `fetch-depth: 1` and fetches no
remote-tracking `origin/master`, so in CI that merge-base always fails.
Measured in the guardrails job of run 35487378044 (2026-09-20):

```
  skip blur-oracle-pair: no origin/master to diff against (runs in CI)
  skip rotated-anchor-pair: no origin/master to diff against (runs in CI)
  skip blur-shader-pair: no origin/master to diff against (runs in CI)
```

The parenthetical is exactly backwards: they run LOCALLY, where a full clone
has `origin/master`, and skip in CI. ADR-030's oracle/shader pairs and
ADR-050's anchor pair have therefore never once been enforced by the blocking
job. **Fix is two decisions, not one:** give the job the base ref
(`fetch-depth: 0`, or an explicit `git fetch --depth=1 origin master`), and
then decide whether an un-runnable co-change check should be fatal rather than
a printed skip — `gate_run --forbid 'skip'` is now one flag away.

**2 — the engine half of the dead-exports audit.** Same job: it prints
`note: pkg/stamp_tool.d.ts absent — run 'pnpm run build:wasm' for the engine
half.` and contributes 0 to TOTAL. The `dead-exports: 0` baseline is real for
TS and vacuous for the wasm surface. That half is what found
`oplog_keyframe_rgba`. Needs a wasm artifact in the guardrails job (cheap if
the `rust` job uploads `pkg/`), or an honest split into two baselines.

**3 — the sha that can go missing without going red.**
`echo "sha256=$(sha256sum pkg/stamp_tool_bg.wasm | cut -d' ' -f1)" >> "$GITHUB_OUTPUT"`
— `cut` succeeds on empty input and `echo` succeeds on an empty value, so a
missing or unreadable artifact writes `sha256=` and the step is GREEN. GitHub
runs `bash -e {0}`: errexit, **no pipefail**, so nothing catches it. The
downstream effect is worse than the blank: `EXPECTED_WASM_SHA256` arrives
empty, `deploy-sentinel.sh` takes its `[ -n … ]` branch and prints
`tier 2 : skipped — no CI expectation in the environment`, which reads like a
scheduled run. Today `build-wasm.sh` exits non-zero first, so the artifact is
there; the guard is a side effect of the previous step, not of this one.

**4 — the doc that is cited but absent.** `docs/vacuous-checks.md` is named by
`ci.yml`'s convex-deploy comment and four entries in this file ("vacuous check
#15", "family 3"), and `git ls-files` has never had it. Either the numbering
lives somewhere else or it was never written; the ADR on branch
`docs/adr-vacuous-gates` is the natural place to settle it.

**Do NOT "fix" push-all-remotes.sh's `| sed` pipes.** They look like the
classic swallowed exit code and they are not: that script sets `pipefail`, so
the pipeline reports the push. Measured 2026-09-20 against two local bare
remotes, one deliberately broken — `pipefail` on → `CAUGHT by the if`,
`pipefail` off → `MISSED — the if saw sed`. The hazard is real only where
`pipefail` is absent, which is every `run:` block in `ci.yml` and every
`$(cmd | filter)` assignment whose status nobody reads.
## CLOSED 11-25-2026 — STALE: `ToggleButtonGroup` never says which button is on

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. `ToggleButtonGroup` now requires `mode: "toggle" | "select"` and exposes aria-pressed or a radiogroup.

Every Settings pane states its choices with `ToggleButtonGroup`, and the active
button is marked **visually only** — a raised `bg-bg-elevated` pill with
`shadow-md`. The component sets `aria-label` on icon-only buttons and nothing
else: no `aria-pressed`, no `role="radiogroup"`, no `aria-checked`. A screen
reader hears two buttons and cannot tell Keep EXIF from Strip EXIF, or "In your
browser" from "Online features".

Found while adding the online-features control to Settings → Security, where
the whole point of the control is which of the two is currently true.

**Left alone deliberately.** This is a shared primitive with callers across the
top bar, the tool rail and six panes; `aria-pressed` on a button whose group is
really a radio set is the wrong fix, and choosing between `aria-pressed` and a
real radiogroup is a change to every caller's semantics at once. That is a
pass of its own, not a rider on a feature.

**Do it when** the WCAG sweep happens, or the next time a pane is built around
"which one is on" — the second occurrence is the signal. The fix belongs in
`app/src/components/ui/toggle-button-group.tsx`, one place.

## Dead CSS in `marketing/src/styles.css` after the v2 redesign

> **11-25-2026 (`chore/parking-lot-1125`):** Done (§ assets cache): the app's root `vercel.json` sends `public, max-age=31536000, immutable` for `/assets/*`, as `marketing/vercel.json` already did; every file there has a hashed name. Still open: the rest of this section.

The v2 port moved every marketing page onto its own stylesheet
(`about.css`, `blog.css`, `features.css`, `tool-page.css`, `trail.css`,
`legal.css`, `contact.css`, `architecture.css`, `blog-post.css`, `footer.css`,
`shot-annotations.css`). Each page's old rules are still sitting in
`styles.css`, unreferenced — roughly: `.fx*` (Features' old rail and list),
`.person*` / `.people` (About), `.foot-stmt*` (the old footer, ~22 lines),
`.tool-head*` / `.tool-badge*` / `.tool-does` / `.tool-related*` (the first
tool-page pass), and Trail's `.ach*`, `.month__*`, `.graph*`, `.year*`,
`.release*`, plus Architecture's `.map*`, `.plane__*`, `.stack*`, `.tbl*`,
`.rels*`, `.coda*`, `.seg*`.

**Why it is parked, not done:** the redesign was already one large diff, and a
CSS delete that removes one selector too many fails silently — the page still
renders, just wrong, and no gate catches it. `styles.css` is also still shared
by the pages that were NOT reskinned, so "unused by the page I ported" is not
the same as "unused".

**Do it when** there is a session for it. Method: build, then for each candidate
class grep all of `marketing/src` (tsx AND the other css files, since one
stylesheet can reference another's class), delete only the ones with zero hits
outside `styles.css`, and pixel-diff every route before and after with the
harness in `~/ai-repo/_preserved/visual-diff/`. Not a rider on a feature.

---

### Source comments still cite the retired `librs-lines` ratchet (09-25-2026)

`src/stabilizer.rs:46`, `src/fonts.rs:208`, `src/text.rs:519` and
`app/src/lib/engine/textMetricsCache.contract.test.ts:58` explain code placement
by pointing at `librs-lines`, which Chris retired on 09-25-2026. The placements
are still fine; only the stated reason is stale. Reword them the next time each
file is touched. Not worth an engine-gate run on its own.

---

### Three e2e reds in the full suite (10-01-2026) — two from #283, one flaky

Found running the full Playwright suite on `feat/gallery-skeletons-switch`:
**68 passed, 2 failed, and both failures reproduce on master `2d7d17d4`** — they
are not the branch's. Both are tests encoding the panel layout #283
deliberately changed, and **neither is a product bug.**

**They shipped in v9.7 unnoticed because CI does not run this suite.**
`.github/workflows/ci.yml` runs only `e2e/no-sw-default.spec.ts` and
`pnpm run test:e2e:sw`; the other 70 tests are a local-only gate. #283 was
green on 16 checks with one of these already red. (Mirror image of the
`guardrails.sh` note in CLAUDE.md: there, a blocking CI job no local gate runs;
here, a local gate no CI job runs.)

**1. `ui-night3-panels.spec.ts:110` — "Eraser: the stabilizer is in Advanced,
collapsed, and its summary says the level."** It asserts the Stroke Stabilizer
is *inside* Advanced and that Advanced's summary reads "Stabilizer: Off". #283
moved the Stabilizer *out* into the open and gave Advanced to Placement, so the
test states the old intent. Rewrite it to the new one: the Stabilizer radiogroup
is visible without opening anything.

**2. `select-refine-mask.spec.ts:124` — "a Refine slider previews on a copy;
Apply is one undo step."** Fails on `applied.selected > before.selected`:
94,380 → **92,778**, i.e. the selection SHRANK after an Expand of +8.

It is not Expand that ran. Probed in the browser: at that point in the test the
panel has exactly three sliders — **Tolerance, Edge sensitivity, Holes** — and
**no Expand slider at all.** `setSlider`'s xpath

```
//*[normalize-space(text())="Expand"]/ancestor::*[.//input[@type="range"]][1]//input[@type="range"]
```

still matches exactly **one** element, and it is the **Holes** slider
(`aria-label="Holes"`). So the test sets Holes = 8, filling holes shrinks the
count in this fixture, and the assertion fails against a control it never meant
to touch.

Worse than a timeout: the selector did not fail, it **silently rebound**, and
the assertion ran anyway. Fix by addressing the slider by its accessible name
(`getByRole("slider", { name: "Expand" })`) and asserting it exists, and by
opening whatever now holds Expand. The xpath-by-nearby-text helper should go.

**Do it when** there is a session for #283 follow-ups. Left out of the Plan A
PR on purpose — different target, and mixing them would hide both.

**3. `batch-crop-frame.spec.ts:87` — "thumbnails shade on release, Shift-drag
breaks the ratio, Enter crops all."** **FLAKY, and measured as flaky rather
than assumed:**

| Run | Result |
|---|---|
| Full suite, run 1 | **failed** (6.0 s) |
| That file alone | passed (6.3 s) |
| Full suite, run 2 | **passed** (6.8 s) |

Same commit, same machine, no code change between them. So it is neither a
regression from this branch nor deterministically order-dependent — it is
intermittent, and a single green suite run does not clear it.

Not diagnosed. The suite is `fullyParallel: false, workers: 1`, so the usual
suspects are a timing dependency (the test drags a frame and asserts on
release) or a leaked `localStorage`/IndexedDB preference from an earlier spec.
Being timing-shaped, the drag is the first place to look. Worth characterising
before anyone trusts a "the suite is green" claim: with three reds of three
different kinds, the suite's signal is weak in exactly the way
[[feedback_red_test_row_is_a_harness_claim]] describes.

---

### The phone downloads the whole editor, and the engine arrives five times (10-01-2026)

Plan C §2 step 1 says "measure first". Measured on a production build at 390
and 1280, requests counted from inside Playwright, external hosts blocked:

| | Phone 390 | Desktop 1280 |
|---|---|---|
| Responses | 13 | 13 |
| Unique files | 9 | 9 |
| **Unique bytes** | **4,356 KB** | **4,356 KB** |
| **Total response bytes** | **7,592 KB** | **7,592 KB** |
| `stamp_tool_bg.wasm` responses | **5** × 809 KB | **5** × 809 KB |
| …of those, 304s | **0** | 0 |
| Time to a usable file input | 949 ms | 2,130 ms |
| `canvas.main-canvas` mounted | **yes** | yes |
| Editor inert under the phone layer | yes | n/a |

**Two findings, and they are separate.**

**1. §2's premise is confirmed.** A phone downloads byte-for-byte what a
desktop does, the 809 KB engine included, and `canvas.main-canvas` is mounted
underneath `MobileShell` — exactly what `MobileShell`'s own comment says does
not happen ("No editing here at all"). That is §2's job and is not parked.

**2. One 809 KB file is fetched FIVE times per load, none of them a 304.**
Roughly **4 MB of waste on every cold load, at every width** — bigger than
anything §2 can save by splitting the phone off, and it was not in any plan.
Cause NOT diagnosed; the candidates are the main thread plus
`engine.worker.ts` plus `codec.worker.ts`, and ADR-024's build-both-then-
terminate-the-loser path, each instantiating independently.

⚠️ **The 5× was measured on `vite preview`, NOT against production.** What
makes it likely to reproduce there is that production's cache policy is no
better:

```
$ curl -sI https://edit.imagehorse.app/assets/index-Dg5w1Eui.js
cache-control: public, max-age=0, must-revalidate
x-vercel-cache: HIT
content-length: 3365230
```

**`max-age=0, must-revalidate` on a content-hashed asset**, so the browser
cannot satisfy a second request for the same file without going back to the
network. `vercel.json` sets security headers for `/(.*)` and **no
`Cache-Control` for `/assets/*` at all**, so this is Vercel's default rather
than a decision. Hashed filenames are what `immutable` exists for.

**Do it as its own session,** and measure against production first — a Lighthouse
or WebPageTest run on `edit.imagehorse.app` settles whether the 5× is real
there before anyone changes worker code. The header fix and the 5× fetch are
independently shippable; the header is a one-line `vercel.json` change and
needs no app code.

---

### Four more from the 2026-10-02 sweep (fix/pagespeed-truth-and-panel-honesty)

All four were found reading the code and running the repo's own instruments
(`ui-ratchet-counts.mjs`, `ui-inventory.mjs`, `fallow dead-code`). One is FIXED
in that PR; the other three are recorded here rather than fixed, because each
wants its own session and two of them are deletions.

#### FIXED — the Download dialog had TWO radio groups for ONE format choice

`DownloadDialog.tsx` split the Selected pane's formats into "Image format" and
"Layered file", as two separate `ToolButtonGroup`s, and **both passed `value`** —
which is exactly what makes a `ToolButtonGroup` a SELECT (a named radiogroup,
one Tab stop, arrows between its own tiles). So one exclusive choice
(JPEG/PNG/WebP/AVIF/SVG/ORA/PSD) was two radio groups, and arrow keys inside
"Image format" could not reach ORA or PSD.

It *looked* right: the code passed `undefined` to whichever group did not own the
current value, so the visible state was correct and only the announcement was
wrong — which is why nothing caught it. Now one group; ORA and PSD sort to the
end of the same grid and say so in their tooltip.

#### OPEN — three duplicated ToolButton components, disagreeing on radius

`components/ui/tool-button.tsx` (105 lines), `features/tools/ToolButton.tsx`
(64 lines, exactly one importer: `ToolGrid.tsx`), and a third copy inlined in
`SubtoolRow.tsx`. Three implementations of one tile — R5 says one primitive per
pattern.

They also disagree visually. `ui/icon-button.tsx` documents that the tool rail
was deliberately matched to `ToggleButtonGroup`'s `rounded-md` (6px), while
`features/tools/ToolButton.tsx:41` uses `rounded-2xl` and `SubtoolRow.tsx:96`
uses `rounded-xl`. The rail and the sub-tool row do not match each other.

Collapsing this is a visible change to the two most-seen surfaces in the app,
so it wants screenshots, not a drive-by.

#### OPEN — `useMediaQuery.ts` is dead on the marketing site

`marketing/src/useMediaQuery.ts`, 39 lines, zero references anywhere in
`marketing/`. A one-file deletion.

`fallow` also reports `marketing/src/ds-entry.ts` + `ds-shim.ts` as unused, and
`marketing/scripts/gen-sitemap-dates.mjs`. **All three are false positives** and
are recorded so the next run is not re-investigated:

| File | Why it looks dead | Why it is not |
|---|---|---|
| `gen-sitemap-dates.mjs` | nothing imports it | `gen-trail-data.mjs:287` `execFileSync`s it. Deleting it would silently drop sitemap `lastmod` on the next release |
| `ds-entry.ts` | zero importers | exists ONLY for `/design-sync`, which needs an entry because the marketing site is a Vite app with no `main`/`exports` |
| `ds-shim.ts` | zero importers | imported by `ds-entry.ts`, which the converter reads |

They want an `ignorePatterns` row in `.fallowrc.jsonc`, which already carries
hand-written entries for exactly this reason.

#### OPEN — the measured counts in 06.1-UI-Consistency.md were wrong in five places

Found while fixing the ratchet baselines. `guardrails.sh` was RIGHT on all three
UI ratchets; the DOC was a release behind (53/52/37 in §6 against 52/51/33 in the
script). That is the inverse of the standing "a ratchet that IMPROVED and was
never locked in is silent drift" entry — here the gate held and the document
drifted, which is worse, because the document is what work is decided from.

Correcting it also showed `ui-raw-button` had fallen 37 → 33 with nobody
watching, and two other numbers had moved:

| Claim in the doc | Was | Measured 2026-10-02 |
|---|---:|---:|
| R9 `title=` uses | ~47 | **180** |
| bare `rounded` vs `rounded-sm` | 60 vs 4 | **62 vs 9** |
| bare-`kbd` files | 6 | **8** (21 elements) |
| `py-2.5` (retired, "×13 is the bulk") | 13 | **16**, one inside `ui/button.tsx` |

All fixed in this PR. The R9 one is the serious number: `title` does not appear
on touch, which is most of the phone surface, and the two densest files
(`ReviewPanel` 18, `LayerSettings` 16) are the densest panels in the app.

## OPEN — UI Night 8 leftovers (10-06-2026)

> **11-25-2026 (`chore/parking-lot-1125`):** Done: the stale "Generate is STILL disabled" comments in `NewActions.tsx` and `aiImageDraft.ts` are gone; Generate has run since #337. Still open: the style decisions.

| Item | Where | Why it waits |
| --- | --- | --- |
| **Fold `FieldLabel` into `ControlRow`?** It moves the lightbulb from the far right to just after the words. Screenshots of both, both themes: `~/ai-repo/night8-finish-shots/fieldlabel/` (`*-now-*` vs `*-folded-*`; color picker Palette and Batch › Crop Keep) | `ui/field-label`, 7 call sites | A look decision — Chris's call, not done unattended |
| **Light-mode muted text under 4.5:1**, all pre-existing (same count on the build before Night 8): Settings › General descriptions 3.65, the unselected half of a select pair ("Sync off", "15 min") 3.00, the Shortcuts dialog's group titles 2.67 and `+` 3.65, Sync's "Fetching…" 3.83 (dark 4.10). Measured by computed color over the composited background | `--text-muted` on `--bg-secondary`/tertiary, `.shortcut-group-title`, `.shortcut-plus` | A token change touches every muted string in the app; needs a look in both themes |
| **The chrome radius family**: Tools card, Gallery card, top bar, master bar are `rounded-xl` (12px, Tailwind's, not a house token); modals mix `rounded-2xl`/`xl` | ToolsSidebar, GalleryBar, TopBar, MasterBar, dialog, ResumeContent, UploadDialog, MobileShell | Convert one alone and it is the odd one out; pick the family's radius first (`ui-radius` 22 is mostly these) |
| **A vertical tab-rail primitive** for the Settings modal (`role="tablist"`, arrow keys) | SubscriptionButton nav | Registered as a raw-button exception until then |
| **`px-2.5` pair**: ui/status-note's SuccessCallout and AI Rename's warning box share it | status-note.tsx, AIRenamePanel.tsx | Move both together (to px-2 or px-3) |
| **`ui-spacing` 42** is mostly dialog chrome (`px-5`, `py-2.5`) and the button `large` size's `py-2.5` | ui/dialog, ui/button, TopBar, SubscriptionButton | Each is a primitive; changing it resizes every caller |


- **Stale comment in `NewActions.tsx`** (10-08, after v9.25): the header block
  still says "Generate is STILL disabled (see GENERATE_BLOCKED_REASON)". #337
  removed that constant and Generate runs now. Comment-only fix.


## UI Nights 9–15 follow-ups (10-09-2026)

- Export-quality restoration needs persisted quality in capture/saved edits and
  archive compatibility work (ADR-031, draft #329). The UI run does not migrate
  data or claim per-photo quality persistence.
- Guide positions have no persisted owner. They still clear on photo switch;
  guide color is an app preference. Persisting positions remains separate work.
- Trash/purge and per-photo cloud backup/conflict state remain separate backend
  projects. No UI-night change presents unwired actions or fabricated state.
  **Trash: IN PR 11-03-2026 (feat/share-trash) for share links, behind the `trash`
  Beta; purge dry run, cron off. Cloud backups and gallery photos are not in it
  (ADR-101: restoring one needs the original on the server).**
- Drafts #317 and #319 now target Night 15. #317 keeps the independent pen
  hit-test fix and browser guards; #319 keeps full CI coverage and drag-readiness
  checks. Both inherit the stack's gallery fixes and newer loading observations.
- The Night 14 stack addresses the muted-text and Settings-rail rows above;
  their implementation is pending review, not a master release.


## CLOSED 11-25-2026 — STALE: PR overlap review (10-10-2026)

> **Closed 11-25-2026 (parking-lot sweep):** already true on master at v9.79. The Enter-listener race was fixed by #356 (`useLayoutEffect`).

- The 4× CPU run of `fast-drags-are-not-dropped` exposed a startup wait that
  accepted an empty canvas, then slept 1.2 seconds before probing the engine.
  The corrected test waits for the imported fixture's actual photo dimensions;
  the 4× run passes. This fixes the test's startup assumption. The separate
  first-frame Enter-listener product race remains open above.
- Regenerated marketing Trail Log data totals 832 merged commits. Unmerged
  draft work is excluded, and v9.26 stays the latest release.
