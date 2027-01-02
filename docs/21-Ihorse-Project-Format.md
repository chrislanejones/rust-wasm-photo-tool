# 21. The Image Horse Project File (.ihorse)

[← Modern Chrome & Web Platform Features](20-Modern-Chrome-Web-Platform.md) · [Contents](README.md)

> **Status:** version 1, all three nights (2026-12-15). Save and Open work from
> Settings › Import / Export, a drop, Browse Files, the Export dialog and the
> command palette; Settings opens a bundled sample; and
> [imagehorse.app/ihorse](https://imagehorse.app/ihorse) opens the same sample
> in a viewer on the site. The decision is
> [ADR-117](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md).

A `.ihorse` file is a photo you can keep editing: every layer, the text,
shapes, arrows and pins still editable, masks and color overlays still
non-destructive. Save it on one device, open it on another.

## How it compares

| Capability | .ihorse | .ora | PNG |
| --- | --- | --- | --- |
| Layers | ✅ | ✅ | ❌ |
| Editable Image Horse text | ✅ | ❌ painted into its layer | ❌ |
| Editable arrows, shapes and pins | ✅ | ❌ painted into its layer | ❌ |
| Layer masks | ✅ | ✅ drawn in for other editors, kept for Image Horse | ❌ |
| Color overlays | ✅ | ✅ drawn in for other editors, kept for Image Horse | ❌ |
| Opens in Krita, GIMP and others | ❌ | ✅ | ✅ |
| Saving leaves the open photo unchanged | ✅ | ✅ | ✅ |
| Undo history | ❌ (v1, on purpose) | ❌ | ❌ |

Use `.ihorse` to keep working in Image Horse, `.ora` to move a layered image
to another editor, and PNG or JPEG to share the finished picture.

## Privacy

A project keeps what the picture does not show: hidden layers, layers at 0%
opacity, and everything under a mask. Anyone you send the file to can open it
in Image Horse and see them. Settings says so beside **Save project**, and the
message after saving lists what this file holds ("1 hidden layer, 1 mask")
whenever there is something. To share only what is visible, export a PNG.

The undo history is not saved, so what you painted over or deleted does not
travel with the file.

## Inside the file

A ZIP; rename it to `.zip` and any unzip tool opens it.

```
mimetype                  first entry, uncompressed: application/vnd.imagehorse.project
project.json              the manifest
layers/0.png …            each layer's pixels, bottom layer first
masks/1.png …             a layer's mask (grayscale; white shows, black hides)
mergedimage.png           the picture as it looks
Thumbnails/thumbnail.png  a small preview
```

`project.json`, abridged:

```json
{
  "format": "imagehorse-project",
  "version": 1,
  "minReaderVersion": 1,
  "generator": "Image Horse",
  "savedAt": "2026-12-15T04:00:00.000Z",
  "name": "Trip",
  "width": 1600,
  "height": 1200,
  "frame": { "kind": 1, "x": 10, "y": 10, "w": 1580, "h": 1180 },
  "activeLayer": 1,
  "exportQuality": 75,
  "layers": [
    { "name": "Photo", "kind": "content", "visible": true, "opacity": 1,
      "pixels": "layers/0.png", "texts": [], "shapes": [] },
    { "name": "Notes", "kind": "content", "visible": true, "opacity": 1,
      "pixels": "layers/1.png", "mask": "masks/1.png",
      "overlay": { "color": "#0080ff", "opacity": 0.3 },
      "texts": [ { "text": "Keep me editable", "x": 8, "y": 8, "font_size": 24, "…": "…" } ],
      "shapes": [ { "kind": 4, "x0": 4, "y0": 40, "x1": 60, "y1": 70, "…": "…" } ] }
  ]
}
```

`texts` and `shapes` are the engine's own JSON, the same objects the autosave
stores (`PersistedAnnotation`, `PersistedShape` in
[editPersistence.ts](../app/src/lib/editPersistence.ts)), so a field the
engine adds is saved without a format change.

`frame` is optional: where the opened file sits in the document (`kind` 1), or a
New Canvas's page (2). Export keeps at least that box for a file. Without it, or
in a version older than the field, export trims to what is drawn
([ADR-127](adr/127-an-opened-file-keeps-its-own-size-a-pasted-picture-is-still-trimmed.md)).

**Versions.** `version` is the writer's; `minReaderVersion` is the oldest
reader that can open the file. A reader ignores fields it does not know and
refuses a file whose `minReaderVersion` is newer than it, with "A newer
version of Image Horse made this project."

## Ways in and out

| Where | What it does |
| --- | --- |
| Settings › Import / Export | Save project, Open project, Explore a sample project |
| A drop on the window | a `.ihorse` opens as a new photo; images in the same drop are added as before |
| Browse Files and the New dialog | accept `.ihorse` next to images |
| Export dialog | an **IHORSE** tile leads the layered group (IHORSE, ORA, PSD); its button is **Save Project**. Left out under All images, as ORA is |
| Command palette (Alt+,) | **Save Project (.ihorse)**, **Save Project As… (.ihorse)** and **Open Project (.ihorse)…** |
| Ctrl+S, Ctrl+Shift+S and Ctrl+O | Save Project, Save Project As… and Open Project, anywhere in the editor, a text field included |
| The installed app | double-clicking a `.ihorse` opens it as a new photo (Chrome and Edge) |

There is no File menu in Image Horse; the Export dialog, the palette and
Ctrl+S are where a File menu's Save and Open would be.

Every way in goes through the gallery's one add funnel,
`useImageSession.handleAddPhotos`: projects open one by one, in order, after
any images in the same batch. If the gallery is full, the project is not
opened, and the photo on screen is left as it was.

The sample, `app/public/samples/naji-in-the-snow.ihorse`, is built by
`pnpm sample:ihorse naji` from the app itself: the home page's picture of Naji
in the snow, a masked warm-tone layer, a notes layer with text, an arrow and
pins, and a hidden layer (18 layers, 4 MB). The `/ihorse` page on the site has
the same file. It is fetched on demand, not precached for offline use. A small
drawn landscape, `e2e/fixtures/sample-project.ihorse` (`pnpm sample:ihorse`),
is what the end-to-end tests drop. Rebuild both whenever the format changes.

## Saving in place

In Chrome and Edge, a save writes a file instead of downloading one, and a
project you open saves back into the file it came from
([ADR-117 §6](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md)):

- **The first save asks where**, with the photo's name filled in. Every later
  Ctrl+S on that photo writes into the same file, and the toast names it:
  "Saved Holiday card.ihorse".
- **Save Project As…** (Ctrl+Shift+S) always asks, starting from the file it
  last saved to. From then on, Ctrl+S goes to the new file.
- **A project you open saves back into itself**: from **Open Project**
  (Ctrl+O, the palette, or Settings), dropped on the window or on the New
  dialog, or double-clicked on the desktop. The browser asks once for
  permission to change the file. **Browse Files** and the New dialog's file
  picker give the page a copy, as they do for images, so a project opened
  there asks where on its first save.
- **It is remembered across a reload.** After a reload, the first Ctrl+S on a
  photo brings the browser's permission prompt for its file, and the save
  goes into the same file. (Chrome can offer "Allow on every visit".)
- **One file, one photo.** Saving a photo into a file that another photo saves
  to takes that file off the other photo; its next save asks where.
- Deleting a photo, or **Delete All**, forgets its file.
- **The privacy note** ("1 hidden layer, 1 mask…") shows on the first save
  into a file, and again whenever that list changes, not on every Ctrl+S.
- **If the file was moved or deleted**, or the browser won't allow the write,
  the toast says so and has a **Save As…** button.
- **If the file changed since Image Horse last saved or opened it** (the
  project open in another tab, another device's copy brought in by a sync
  service, another app), Ctrl+S asks first: **Replace it**, **Save As…**, or
  **Cancel**. It compares the file's date and size with what this app last
  wrote or read, and remembers them across a reload. A file kept from before
  this check is written once without asking ([ADR-117 §8](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md)).
- **Recent projects** lists the last 10 files saved into or opened, newest
  first, with when: on the start screen and in the New dialog (the first 3),
  in Settings → Import / Export (with **Clear list**), and as **Open Recent:
  {name}** in the command palette. A click opens the file (after a reload the
  browser asks once), and it saves back into itself. A file one of the photos
  already saves to shows that photo instead; one that has gone leaves the
  list. X takes an entry off. The list outlives its photos and a reload
  ([ADR-117 §9](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md)).
- **The status bar names the file**: `Holiday card.ihorse` with a check while
  the file holds the photo as it is, `Holiday card.ihorse · edited` once it
  has changed since. Ctrl+S clears it. A switch to another photo and back,
  or a reload, keeps what it said; an Undo back to the saved state still
  reads edited until the next save ([ADR-117 §7](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md)).

Every other browser downloads the file, as before, and Ctrl+S starts that
download; Ctrl+O opens the browser's file picker. The status bar names the
copy you downloaded, marks it edited after a change, and its tooltip says
Ctrl+S downloads a new copy; that note lasts until the page reloads. Safari and Firefox have no
way for a page to write a file in place.

Where it is kept: `lib/ihorse/saveTarget.ts` holds which file each photo
saves to, and `lib/ihorse/handleStore.ts` keeps that list in its own
IndexedDB database, `image-horse-project-files` (photo id → file handle). A
handle is a reference to the file, not its bytes. Each way in attaches the
file's handle to the `File` it hands the add funnel (`lib/ihorse/fileHandles.ts`),
and `openIhorseAsNewPhoto` remembers it once the project has become a photo.

The installed app is registered as a handler for `.ihorse`
(`file_handlers` in `app/public/manifest.webmanifest`), and
`launch_handler` sends a double-clicked file to the window already open
instead of a new one. The page reads it from `window.launchQueue`
(`lib/ihorse/launch.ts`) through the same add funnel as a drop.

## Where it lives

| File | What |
| --- | --- |
| [lib/ihorse/format.ts](../app/src/lib/ihorse/format.ts) | the manifest type, its checks, the privacy notes |
| [lib/ihorse/write.ts](../app/src/lib/ihorse/write.ts) | Save: one `capture_state()`, then masks, the merged image, the thumbnail |
| [lib/ihorse/read.ts](../app/src/lib/ihorse/read.ts) | the ZIP and the manifest, with no engine |
| [lib/ihorse/open.ts](../app/src/lib/ihorse/open.ts) | Open as a new photo: `restoreLayerStack`, then masks and overlays |
| [lib/ihorse/addFiles.ts](../app/src/lib/ihorse/addFiles.ts) | projects in the add funnel, the open toast, the file picker |
| [lib/ihorse/download.ts](../app/src/lib/ihorse/download.ts) | Save as a download, with its privacy toast |
| [lib/ihorse/save.ts](../app/src/lib/ihorse/save.ts) | Save and Save As in place: ask, build, write; the download elsewhere |
| [lib/ihorse/saveTarget.ts](../app/src/lib/ihorse/saveTarget.ts) | the pickers, permission, and which file each photo saves to |
| [lib/ihorse/handleStore.ts](../app/src/lib/ihorse/handleStore.ts) | that list in IndexedDB, across a reload |
| [lib/ihorse/fileHandles.ts](../app/src/lib/ihorse/fileHandles.ts) | the file a `File` came from: the open picker, a drop |
| [lib/ihorse/keepProjectFiles.ts](../app/src/lib/ihorse/keepProjectFiles.ts) | loads the list on start; a deleted photo forgets its file |
| [lib/ihorse/projectFile.ts](../app/src/lib/ihorse/projectFile.ts) | which file each photo is in, and whether it has changed since |
| [StatusBar/ProjectFileStatus.tsx](../app/src/components/StatusBar/ProjectFileStatus.tsx) | the status bar's file name and **· edited** |
| [lib/ihorse/fileChanged.ts](../app/src/lib/ihorse/fileChanged.ts) | the "this file has changed" question a save asks |
| [ProjectFileChangedDialog.tsx](../app/src/components/ProjectFileChangedDialog.tsx) | the dialog that asks it: Replace it, Save As…, Cancel |
| [lib/ihorse/recentProjects.ts](../app/src/lib/ihorse/recentProjects.ts) | Recent projects: the list, its own IndexedDB database, opening an entry |
| [RecentProjectsList.tsx](../app/src/components/RecentProjectsList.tsx) | the list on the start screen, the New dialog and Settings |
| [lib/ihorse/launch.ts](../app/src/lib/ihorse/launch.ts) | projects double-clicked on the desktop |
| [ExportPane.tsx](../app/src/components/ExportPane.tsx) | the Settings section and the sample |
| [session/layeredDownload.ts](../app/src/app/session/layeredDownload.ts) | the Export dialog's IHORSE and ORA buttons |
| [commandPalette/commands.ts](../app/src/features/commandPalette/commands.ts) | the palette commands: Save, Save As, Open |
| `src/layer.rs` | `get_layer_mask`, `restore_layer_mask` |

Tests: [format.test.ts](../app/src/lib/ihorse/format.test.ts) (the manifest
and crafted files), `tests/layer_mask_restore.rs` (masks round-trip with no
undo step), and [ihorse-roundtrip.spec.ts](../e2e/ihorse-roundtrip.spec.ts)
(Save project, Open project, and the engine's document compared before and
after in a real browser), [addFiles.test.ts](../app/src/lib/ihorse/addFiles.test.ts)
(the funnel's order and routing) and [ihorse-night2.spec.ts](../e2e/ihorse-night2.spec.ts)
(the sample, a window drop, the Export tile, the palette).
[ihorse-night4.spec.ts](../e2e/ihorse-night4.spec.ts) (save in place, Save As,
Ctrl+S in a text field, a desktop launch) and
[ihorse-night5.spec.ts](../e2e/ihorse-night5.spec.ts) (Ctrl+O and a drop save
back into their file; a reload keeps it) and
[ihorse-night6.spec.ts](../e2e/ihorse-night6.spec.ts) (the status bar after a
save, an edit, a switch, a reload, an open and a download) and
[ihorse-night7.spec.ts](../e2e/ihorse-night7.spec.ts) (a file changed on disk:
Cancel, Replace it, Save As, after a reload, after Ctrl+O) and
[ihorse-night8.spec.ts](../e2e/ihorse-night8.spec.ts) (Recent projects on the
start screen after a reload, in Settings and in the palette) stand in for the
pickers; the Night 5 to 8 ones hand out real file handles from the browser's
private file system, so what IndexedDB keeps and what is written back are
real. [projectFile.test.ts](../app/src/lib/ihorse/projectFile.test.ts) holds
the rules: what counts as an edit, a new load, an edit during a save, the
last look at a photo being left, an AI result, and never a false "saved";
[openProjectFile.test.ts](../app/src/lib/ihorse/openProjectFile.test.ts) runs an
open with its save held; [save.test.ts](../app/src/lib/ihorse/save.test.ts)
covers what a save does with a file changed on disk, and
[recentProjects.test.ts](../app/src/lib/ihorse/recentProjects.test.ts) the
recent list: what goes on it, what a reload keeps, and what a click does.
[sample.test.ts](../app/src/lib/ihorse/sample.test.ts) holds the committed sample
to the current format, and the site's copy to the editor's.

## The page on the site

[/ihorse](../marketing/src/pages/Ihorse.tsx) is the /openraster page's shape for
this format: a viewer at the top that opens the sample on its own, then what a
project is, what is inside, how it compares to .ora and PNG, what it keeps that a
picture does not, and a FAQ.

The viewer ([lib/ihorse.ts](../marketing/src/lib/ihorse.ts),
[IhorseViewer.tsx](../marketing/src/components/IhorseViewer.tsx)) has no wasm, as
on /openraster: it reads the ZIP with the site's own reader and draws with canvas
2D. Layer pixels, color overlays, masks and opacity are drawn with the engine's
own order and math, so away from the objects the picture matches
`mergedimage.png` to within rounding (checked by
[marketing/e2e/ihorse.spec.ts](../marketing/e2e/ihorse.spec.ts)). Text, arrows and
pins are drawn by the page, close to the editor but not exact, and the page says
so; **As saved** shows the editor's own picture.

From the viewer you can hide, fade and reorder layers, inspect a mask, pick out
an object and read its details, and save the current view as a PNG. It does not
write .ihorse files: the editor is the one writer of the format.

The sample exists twice, at `app/public/samples/` and `marketing/public/samples/`,
because the editor and the site deploy apart. `pnpm sample:ihorse` writes both.

## Not in version 1

- Undo history (see Privacy; a later version may offer it as an option).
- Layer groups: the engine has none yet.
- Layers smaller than the canvas or offset on it: every layer is canvas-sized,
  as in the autosave.

[← Modern Chrome & Web Platform Features](20-Modern-Chrome-Web-Platform.md) · [Contents](README.md)
