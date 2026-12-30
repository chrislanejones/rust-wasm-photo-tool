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
| Ctrl+S and Ctrl+Shift+S | Save Project and Save Project As…, anywhere in the editor, a text field included |
| The installed app | double-clicking a `.ihorse` opens it as a new photo (Chrome and Edge) |

There is no File menu in Image Horse; the Export dialog, the palette and
Ctrl+S are where a File menu's Save and Open would be.

## Saving in place

In Chrome and Edge, a save writes a file instead of downloading one
([ADR-117 §6](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md)):

- **The first save asks where**, with the photo's name filled in. Every later
  Ctrl+S on that photo writes into the same file, and the toast names it:
  "Saved Holiday card.ihorse".
- **Save Project As…** (Ctrl+Shift+S) always asks, starting from the file it
  last saved to. From then on, Ctrl+S goes to the new file.
- **A project opened from the desktop** saves back into itself. The browser
  asks once for permission to change the file. A project opened by a drop,
  Browse Files or Settings has no file to go back to: the browser gives the
  page a copy, so the first save asks where.
- **The privacy note** ("1 hidden layer, 1 mask…") shows on the first save
  into a file, and again whenever that list changes, not on every Ctrl+S.
- Image Horse remembers which file goes with which photo **until the page
  reloads**. After a reload, the first save asks again.
- **If the file was moved or deleted**, or the browser won't allow the write,
  the toast says so and has a **Save As…** button.

Every other browser downloads the file, as before, and Ctrl+S starts that
download. Safari and Firefox have no way for a page to write a file in place.

The installed app is registered as a handler for `.ihorse`
(`file_handlers` in `app/public/manifest.webmanifest`), and
`launch_handler` sends a double-clicked file to the window already open
instead of a new one. The page reads it from `window.launchQueue`
(`lib/ihorse/launch.ts`) through the same add funnel as a drop.

Every way in goes through the gallery's one add funnel,
`useImageSession.handleAddPhotos`: projects open one by one, in order, after
any images in the same batch. If the gallery is full, the project is not
opened, and the photo on screen is left as it was.

The sample, `app/public/samples/gifts-at-the-manger.ihorse`, is built by
`pnpm sample:ihorse nativity` from the app itself: the home page's nativity
scene, a masked warm-tone layer, a notes layer with text, an arrow and pins,
and a hidden layer (18 layers, 12 MB). The `/ihorse` page on the site has the
same file. It is fetched on demand, not precached for offline use. A small
drawn landscape, `e2e/fixtures/sample-project.ihorse` (`pnpm sample:ihorse`),
is what the end-to-end tests drop. Rebuild both whenever the format changes.

## Where it lives

| File | What |
| --- | --- |
| [lib/ihorse/format.ts](../app/src/lib/ihorse/format.ts) | the manifest type, its checks, the privacy notes |
| [lib/ihorse/write.ts](../app/src/lib/ihorse/write.ts) | Save: one `capture_state()`, then masks, the merged image, the thumbnail |
| [lib/ihorse/read.ts](../app/src/lib/ihorse/read.ts) | the ZIP and the manifest, with no engine |
| [lib/ihorse/open.ts](../app/src/lib/ihorse/open.ts) | Open as a new photo: `restoreLayerStack`, then masks and overlays |
| [lib/ihorse/addFiles.ts](../app/src/lib/ihorse/addFiles.ts) | projects in the add funnel, the open toast, the file picker |
| [lib/ihorse/download.ts](../app/src/lib/ihorse/download.ts) | Save with its privacy toast |
| [ExportPane.tsx](../app/src/components/ExportPane.tsx) | the Settings section and the sample |
| [session/layeredDownload.ts](../app/src/app/session/layeredDownload.ts) | the Export dialog's IHORSE and ORA buttons |
| [commandPalette/commands.ts](../app/src/features/commandPalette/commands.ts) | the two palette commands |
| `src/layer.rs` | `get_layer_mask`, `restore_layer_mask` |

Tests: [format.test.ts](../app/src/lib/ihorse/format.test.ts) (the manifest
and crafted files), `tests/layer_mask_restore.rs` (masks round-trip with no
undo step), and [ihorse-roundtrip.spec.ts](../e2e/ihorse-roundtrip.spec.ts)
(Save project, Open project, and the engine's document compared before and
after in a real browser), [addFiles.test.ts](../app/src/lib/ihorse/addFiles.test.ts)
(the funnel's order and routing) and [ihorse-night2.spec.ts](../e2e/ihorse-night2.spec.ts)
(the sample, a window drop, the Export tile, the palette).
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
