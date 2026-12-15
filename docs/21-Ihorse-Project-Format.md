# 21. The Image Horse Project File (.ihorse)

[← Modern Chrome & Web Platform Features](20-Modern-Chrome-Web-Platform.md) · [Contents](README.md)

> **Status:** version 1, Night 2 of 3 (2026-12-15). Save and Open work from
> Settings › Import / Export, a drop, Browse Files, the Export dialog and the
> command palette, and Settings opens a bundled sample. The /ihorse page is
> Night 3. The decision is
> [ADR-117](adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md).

A `.ihorse` file is a photo you can keep editing: every layer, the text,
shapes, arrows and pins still editable, masks and color overlays still
non-destructive. Save it on one device, open it on another.

## How it compares

| Capability | .ihorse | .ora | PNG |
| --- | --- | --- | --- |
| Layers | ✅ | ✅ | ❌ |
| Editable Image Horse text | ✅ | ❌ flattened on export | ❌ |
| Editable arrows, shapes and pins | ✅ | ❌ flattened on export | ❌ |
| Layer masks | ✅ | ❌ | ❌ |
| Color overlays | ✅ | ❌ | ❌ |
| Opens in Krita, GIMP and others | ❌ | ✅ | ✅ |
| Saving leaves the open photo unchanged | ✅ | ❌ (flattening is an undo step) | ✅ |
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
| Command palette (Alt+,) | **Save Project (.ihorse)** and **Open Project (.ihorse)…** |

There is no File menu in Image Horse; the Export dialog and the palette are
where a File menu's Save and Open would be.

Every way in goes through the gallery's one add funnel,
`useImageSession.handleAddPhotos`: projects open one by one, in order, after
any images in the same batch. If the gallery is full, the project is not
opened, and the photo on screen is left as it was.

The sample, `app/public/samples/sample-project.ihorse`, is built by
`pnpm sample:ihorse` from the app itself (a drawn landscape, a masked
warm-tone layer, a notes layer with text, an arrow and pins, and a hidden
layer). Rebuild it whenever the format changes. It is fetched on demand,
not precached for offline use.

## Where it lives

| File | What |
| --- | --- |
| [lib/ihorse/format.ts](../app/src/lib/ihorse/format.ts) | the manifest type, its checks, the privacy notes |
| [lib/ihorse/write.ts](../app/src/lib/ihorse/write.ts) | Save: one `capture_state()`, then masks, the merged image, the thumbnail |
| [lib/ihorse/read.ts](../app/src/lib/ihorse/read.ts) | the ZIP and the manifest, with no engine (for the /ihorse viewer too) |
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

## Not in version 1

- Undo history (see Privacy; a later version may offer it as an option).
- Layer groups: the engine has none yet.
- Layers smaller than the canvas or offset on it: every layer is canvas-sized,
  as in the autosave.

[← Modern Chrome & Web Platform Features](20-Modern-Chrome-Web-Platform.md) · [Contents](README.md)
