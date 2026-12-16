# 22. Native PSD Support (plan)

[← The Image Horse Project File (.ihorse)](21-Ihorse-Project-Format.md) · [Contents](README.md)

> **Status: Nights 1 and 2 built** (2026-12-16). PSD is built in:
> `app/src/lib/psd/`, on `ag-psd` 31.0.2, with the shared layered bridge in
> `app/src/lib/layered/` and the codec in `app/src/workers/psd.worker.ts`.
> Night 3 is still a plan. The decisions were taken as recommended: `ag-psd`
> now, plugins kept, and (from Night 2) live text and shapes drawn into the
> file with the open photo unchanged.
>
> **Night 2, as built.** Raster masks and a Normal-mode Color Overlay go both
> ways; 16-bit opens as 8-bit; `.psb` opens; export reads each layer through
> the engine's new `get_layer_png_with_annotations` (a copy, no history step);
> the toast offers **Open as Photoshop shows it** when the open changed the
> look; the codec runs in a module worker with a main-thread fallback. Two
> changes from the table below, and one limit:
> - Every layer style that is on is now **named** in the toast (Drop Shadow,
>   Stroke...). Night 1 dropped them silently.
> - A 16-bit file whose merged image has its own transparency makes `ag-psd`
>   31.0.2 throw ("bitsPerChannel Not supproted"); it is read again without
>   the merged image, so it opens from its layers and the Photoshop-picture
>   offer is not made for it.
> - **Masks and overlays last only while the photo stays loaded.** The
>   autosave archive does not hold them (ADR-117 says so for `.ihorse`, which
>   does), and a photo is rebuilt from that archive after a reload AND when
>   you switch to another photo and back, so both bring the layers back
>   without them. Save a `.ihorse` before either to keep them. This is true of
>   any mask or overlay, not only a PSD's; fixing it is a change to the saved
>   session format, not to PSD, and is not done here.
> - A mask's Density and Feather (Photoshop's Properties panel) are not
>   applied: the mask comes in at full strength with hard edges, and the
>   toast says so (and offers the Photoshop picture). A "Hide All" mask, whose
>   rectangle is empty, is kept; a mask flagged relative to its layer is
>   placed at the layer's corner.
> - Still dropped with a note: vector masks. `ag-psd` hands over the rendered
>   vector mask (`fromVectorData`), so keeping it as a raster mask when a
>   layer has no user mask is a possible follow-up.
> Still to do from Night 1: commit a PSD saved by real Photoshop and one by
> Photopea or Krita as fixtures (only the owner can make them), measure the
> 1 GiB cap on a phone or tablet in a window wide enough to edit, write the
> ADR, and archive the plugin repo.
>
> **A phone-width window refuses a PSD** before reading it. That window never
> loads the editor (`lib/engineGate`), so there is nothing to restore the
> layers into; the toast says to open it on a computer or a wider window.
>
> **One change from the plan below: CMYK files are refused, not opened.**
> `ag-psd` 31.0.2 doesn't read CMYK at all (its `supportedColorModes` and its
> README), so a CMYK PSD gets "This PSD is CMYK. … Image › Mode › RGB Color,
> then save a copy." before `ag-psd` sees it. The budget still counts CMYK at
> 9 bytes a pixel, so an upgrade that opens that path is already covered.

## The goal

PSD becomes a built-in format, like `.ora` and `.ihorse`. You don't add a
plugin and you don't turn on a switch. A `.psd` opens from everywhere a photo
opens, and **PSD** is a real tile in the Export dialog.

### Import and export, at a glance

Both directions, from the first night:

| Where | Import (open a .psd) | Export (save as .psd) |
| --- | --- | --- |
| **Settings → Import / Export** (`app/src/components/ExportPane.tsx`) | **Import .psd** | **Export .psd** |
| **Export dialog** (Alt+E, `DownloadDialog.tsx`) | — | **PSD** tile, button "Download PSD" |
| Drop a file on the window | ✅ | — |
| **Browse Files** and the **New** dialog | ✅ | — |
| Command palette | **Open PSD…** | **Export as PSD** |
| Right-click canvas menu (**Export PNG**) | — | Not added. That item saves the flat picture in the format picked in the Export dialog, and only raster formats (`formatName` in `lib/exportImage.ts`). `.ora` and `.ihorse` aren't there either. |

Opening a PSD always makes a new photo. It never replaces the photo that is
open.

Why the plugin approach is being dropped: it was never published, so no one
could add it. Settings → Plugins → Allow plugins → On is three steps between a
person and a feature that every other editor ships as standard. The disabled
"Activate with plugin" PSD tile has been in the Export dialog since #269. And
PSD is the only plugin there is.

## What already exists

| Piece | Where | Reuse |
| --- | --- | --- |
| PSD codec, `bytes ⇄ LayeredDocument`, on `ag-psd` 31.0.2, with 17 tests | `chrislanejones/psd-import-export-plugin`, `src/psd.ts` (260 lines) | **Move it in almost as is.** It is already a pure codec against the app's own type |
| `LayeredDocument` + `compositeLayers()` | `app/src/lib/plugins/document.ts` | Becomes the shared layered-format type |
| Engine bridge (capture and restore a `LayeredDocument`) | `app/src/lib/plugins/bridge.ts` | Same, and it gains masks (Night 2) |
| New-photo import funnel | `app/src/lib/plugins/importAsNewPhoto.ts` | Same |
| File routing for drop / Browse Files / New dialog | `app/src/lib/ihorse/addFiles.ts` (`addFilesWithProjects`) | Generalize it from ".ihorse" to "layered file" |
| A hand-written PSD **writer**: 8-bit RGB, RLE (PackBits) channels, 16 blend modes | `marketing/src/lib/ora.ts` `makePsd` (~260 lines) | The reference for a Rust writer (Night 3) |
| Engine masks, color overlay, live text | `src/layer.rs` (`restore_layer_mask`, `set_layer_color_overlay`, `restore_text_annotation`) | The plugin was written before `.ihorse` and ignores all three. Native support can use them |
| Size limits for an untrusted layered file | `app/src/lib/ihorse/format.ts` (16,384 px a side, 500 layers) | Same numbers for PSD |

What the engine **can't** hold, so PSD import will still lose it: blend modes
(the engine has none), layer groups (none), clipping, adjustment layers. These
stay as sentences in the import toast, as the plugin does now.

## Decisions for you before the work starts

1. **Which codec ships first.**
   - **A. `ag-psd` in the app, as a lazy chunk** (recommended for Night 1). The
     codec and its tests already exist and pass. It loads only on the first PSD
     open or save, like `@jsquash/avif`, and is never in the first bundle. ADR-076
     turned down `ag-psd` for the plugin. That reason ("the needed subset is ~600
     lines") applied to a plugin that had to be one file. It doesn't apply to the
     app.
   - **B. A PSD codec in Rust, inside the engine** (`src/psd/`). This fits the
     project better and the engine already holds the pixels. The writer is easy:
     port `makePsd`. The reader is the real work: PackBits, ZIP-compressed
     channels, PSB, 16-bit, the layer tree's section dividers, and masks with
     their own bounds. This is Night 3 below, built behind the same
     `bytes ⇄ LayeredDocument` seam. It replaces A with no change to any caller.
   - **Recommendation:** A now, B later if you want it. B is a rewrite of
     something that works, and you'd be doing it on the night you also redo the
     site.

2. **What happens to the plugin system.** PSD is its only plugin.
   - **Keep it** (recommended): leave the machinery and add `psd` to the
     reserved format ids. A PSD plugin already on a device is skipped, and its
     row in Settings → Plugins says "PSD is built in now. You can remove this."
     This costs almost nothing, and ADR-076 expected more plugins.
   - **Remove it**: delete `lib/plugins/` except the shared files, the Plugins
     tab, `usePlugins`, `plugins.spec.ts` and the plugin fixture. Drop `blob:` from
     `script-src` in `vercel.json` (first check that nothing else needs it there;
     `worker-src` keeps its own `blob:`). Mark ADR-076 superseded. That's less code
     and one less way to run arbitrary JS in the page, but it's a bigger PR. It
     can be its own PR after Night 1.

3. **What happens to live text and shapes on PSD export.** `.ora` export
   flattens them in the open photo, which adds an undo step and **clears redo**.
   The plugin bridge copies that (`flattenAllLayersInPlace`).
   - **Recommended:** PSD export leaves the photo unchanged, as `.ihorse` save
     does. Each layer is rendered with its text and shapes into the file, and
     nothing in the open document changes. This may need one new engine read (a
     layer's pixels with its annotations drawn in, without flattening). Check
     whether one exists before adding it.
   - Otherwise: ship Night 1 with the `.ora` behavior and fix it in Night 2.

## Night 1: PSD built in, same fidelity as the plugin

The plugin's behavior moves into the app. Nothing new about PSD itself.

**Files**

```
app/src/lib/layered/            ← moved out of lib/plugins/, shared by ora, ihorse, psd
├── document.ts                 LayeredDocument, compositeLayers (from plugins/document.ts)
├── bridge.ts                   capture / restore (from plugins/bridge.ts)
└── importAsNewPhoto.ts         the new-photo funnel (from plugins/)
app/src/lib/psd/
├── index.ts                    openPsdAsNewPhoto, downloadPsdWithToast: what the app imports
├── codec.ts                    readPsdDocument / writePsdDocument, from the plugin's src/psd.ts
├── codec.test.ts               the plugin's 17 tests, ported
├── format.ts                   isPsdFile (".psd" or "8BPS" magic), PsdError, limits
└── download.ts                 export + browser download + toast
```

`lib/plugins/` re-exports from `lib/layered/` so the plugin API doesn't move
(only if you keep plugins, decision 2). `ag-psd` goes in `app/package.json`,
pinned exactly, and is imported only through `await import("ag-psd")` in
`codec.ts`. Keep the plugin's `initializeCanvas` shim, which keeps `ag-psd` off
the canvas so alpha isn't premultiplied.

**Where it shows up** (the same places as `.ihorse`):

- **Export dialog:** the PSD tile in the layered group (IHORSE, ORA, PSD) becomes
  a real format: button "Download PSD", Selected image only. Remove the
  placeholder tile, `PSD_OFF_HINT` and the `psdOff` branch from
  `DownloadDialog.tsx`. `DownloadFormat` gains `"psd"`, and
  `useDownloadFormat.ts` stops treating it as a plugin id.
- **Settings → Import / Export:** an **Import .psd** / **Export .psd** pair
  under OpenRaster. Remove the "PSD … come as plugins" sentence in
  `ExportPane.tsx`.
- **Opening:** a drop on the window, **Browse Files**, and the **New** dialog.
  Add `.psd` and `image/vnd.adobe.photoshop` to those inputs' `accept`. That
  is not enough on its own. A browser can report an empty type for a `.psd`, or
  an `image/` one, and today every gate is written for `.ihorse`. Recognize a
  `.psd` by its **extension** (an `isPsdFile` beside `isIhorseFile`) in each
  of these:
  - the window drop filter, which keeps only `image/*`, `.svg` and `.ihorse`
    and otherwise toasts "That doesn't look like an image"
    (`AppShell.tsx`, the `drop` handler);
  - the single-file branch just after it, which sends one dropped file that
    is not `.ihorse` to `openImportDialog`, the image import. One `.psd` must
    go to `handleAddPhotos` instead, as a `.ihorse` does;
  - the New dialog's filter, which drops anything else without a word
    (`NewActions.tsx`, `processFiles`);
  - `handleAddPhotos`, which takes the project route only when
    `files.some(isIhorseFile)` (`useImageSession.ts`). It becomes "some file
    is `.ihorse` or `.psd`", and `addFilesWithProjects` opens each `.psd`
    through `openPsdAsNewPhoto`.

  The e2e drops a `.psd` with an empty type, as `.ihorse` and `.svg` drops
  already do.
- **Command palette:** **Open PSD…** and **Export as PSD**. Point the
  `photoshop`/`psd` keywords at these, not at Settings → Plugins
  (`features/commandPalette/commands.ts:251`).
- **Toast:** "Opened *name*: N layers", then the codec's notes (groups
  flattened, blend modes now Normal, and so on), as the plugin does.

**Limits and safety** (a PSD is untrusted input):

- Refuse more than 16,384 px a side, or more than 500 layers, as `.ihorse`
  does.
- Add a **memory budget**, which `.ihorse` doesn't have. Every PSD layer becomes
  a full-canvas plane in JS and again in wasm. A 30-layer 8000×8000 PSD is 7.7 GB
  of planes. The canvas isn't the only cost, either. A PSD layer has its own
  rectangle, which can be far larger than the canvas, and `ag-psd` decodes
  the whole rectangle before the codec clips it. A 1×1 canvas can hold three
  10,000×10,000 layers, which is about 1.2 GB decoded. Two limits work
  together:
  1. **The decoder's own limit.** Pass `totalMemoryLimit` to **every**
    `readPsd` call. It defaults to 2 GB, which is too high, so set it to the
    app's cap. `ag-psd` 31.0.2 checks it before allocating pixels for RGB
    and grayscale layers, masks, the merged image, and the pattern blocks
    (`Patt`/`Pat2`/`Pat3`). CMYK buffers are **not** checked; see the CMYK
    note below.
    A limit hit while decoding layer or merged-image pixels throws out of
    `readPsd`. The toast says the file is too large and gives the numbers.
    A hit inside a pattern block is caught by `ag-psd` and that block is
    skipped (unless `throwForMissingFeatures` is on), so nothing over the cap
    is allocated, and the file just loses that pattern. Don't turn
    `throwForMissingFeatures` on to catch this. It would also refuse every
    file that uses a feature `ag-psd` doesn't read.
  2. **The app's budget**, for what the decoder doesn't count: one
    full-canvas plane per layer, built by the codec in JS and again in wasm.
    A structure-only first pass (`readPsd` with `skipLayerImageData`,
    `skipCompositeImageData`, `skipThumbnail`, and the same
    `totalMemoryLimit`) gives the canvas size, the layer count, and each
    layer's and mask's bounds. That pass is **not** pixel-free, because
    pattern blocks still decode, but the decoder limit bounds it. Add up the
    layer and mask rectangles, the full-canvas planes and the merged image.
    Refuse above the cap with a message that gives the numbers, and only
    then run the full read.

    **CMYK is the exception to the decoder limit**, so the budget counts it
    by color mode. For an 8-bit CMYK layer, `ag-psd` 31.0.2 allocates a
    5-byte-per-pixel buffer, then a 4-byte RGB one for the conversion, and
    checks neither against `totalMemoryLimit`. The CMYK merged image also
    takes an unchecked 5-byte buffer. So a CMYK layer counts **9 bytes per
    pixel** of its rectangle, at the peak where both buffers exist, and the
    merged image adds 5 bytes per canvas pixel. A single 12,000×12,000 CMYK
    layer is about 1.3 GB, which the budget refuses before decoding. Keep
    these factors beside the codec with a comment naming the `ag-psd`
    version, so an upgrade rechecks them.

  A test fixture with a 1×1 canvas, oversized layers and an oversized pattern
  block must be refused (or lose the pattern) without allocating past the
  cap. A CMYK fixture with one oversized layer must be refused by the budget,
  and a small CMYK file must open (converted to RGB, with the note). Measure the cap on a real device (start the discussion at 1 GiB).
  Keep empty layers. They cost a plane like any other and count toward the
  cap, and keeping them means a valid PSD with at least one layer always has
  something to restore. (`restoreLayeredDocument` throws on zero layers,
  after the new photo has already been added.)
- 16- and 32-bit files are refused with what to do instead (the plugin's
  message), until Night 2.
- `ag-psd` throws on malformed input. The toast says "This PSD couldn't be
  read: …" and never shows a stack.

**Tests** (gate lane **L3**, because this adds a saved format and a
dependency):

- `codec.test.ts`: the plugin's tests, minus the two about the bundled plugin
  file.
- New `e2e/psd.spec.ts`: export a 3-layer photo as PSD from the Export dialog,
  drop that file back in, check layer names, order, visibility and opacity, and
  compare pixels with the original. Open a fixture with a group, a mask and a
  blend mode, and check the toast names all three. Check that a 32-bit fixture
  is refused.
- Fixtures: build the small ones in the test with `ag-psd`. **Also commit at
  least one PSD saved by real Photoshop and one by Photopea or Krita.** A file
  written by `ag-psd` that `ag-psd` reads back proves very little. This is the
  one thing only you can provide.
- `scripts/gate/rules.mjs`: add a PSD area (`app/src/lib/psd/**`,
  `app/src/lib/layered/**`) that runs `psd.spec.ts`.
- `engineAsyncMigration.contract.test.ts` counts awaited engine calls by file.
  Moving `bridge.ts` changes the path, not the count. Update the path and
  nothing else.

**Retire the plugin's PSD** (decision 2, "keep"):

- **Don't** add `"psd"` to `RESERVED_FORMAT_IDS` in `lib/plugins/load.ts`.
  `validatePluginModule` runs again every time a stored plugin loads
  (`state.ts` `moduleFor` → `loadPluginModule`), and a reserved id rejects
  the **whole** module. A plugin that brought PSD and another format would
  lose both.
- Instead, keep two lists. The add-time check refuses a **new** plugin whose
  format id is built in, naming the format ("PSD is built into Image Horse
  now"). That covers `"psd"` and `"ihorse"`, which is missing today. Loading a
  stored plugin keeps today's `RESERVED_FORMAT_IDS`, so a plugin already on a
  device still loads.
- `state.ts` `activeFormats()` drops each built-in format id from an installed
  plugin's list, but not the plugin. Its other formats keep working, and an old
  PSD plugin can't shadow the built-in PSD. A plugin left with **no** formats
  (the PSD plugin itself) shows "PSD is built in now. You can remove this." in
  its Settings → Plugins row.
- A unit test covers a plugin declaring `psd` and a second format: the
  second format stays active, and `psd` resolves to the built-in.
- Archive the plugin repo with a README line pointing at the app.

## Night 2: keep what the engine can hold now

The engine gained masks, color overlays and live text after the plugin was
written. Use them.

| PSD has | Plugin did | Native will |
| --- | --- | --- |
| Layer mask (raster) | dropped | **Import:** place the mask's own bounds, using its default color outside them, into a full-canvas byte plane, then call `restore_layer_mask`. **Export:** write `get_layer_mask` as the layer's user mask |
| Vector mask | dropped | Still dropped, with a note. The engine has no vector masks |
| Color Overlay layer style (`effects.solidFill`, Normal, enabled) | dropped silently | **Import:** `set_layer_color_overlay`. **Export:** write the layer's overlay as a solid fill effect |
| 16-bit RGB | refused | Convert to 8-bit with a note ("opened as 8-bit") |
| 32-bit | refused | Still refused. Tone-mapping is a separate decision |
| PSB (large document, version 2) | untested | Read it within the same limits (confirm `ag-psd` reads PSB with a fixture) |
| Live text / shapes on export | flattened in place (`.ora` behavior) | Rendered into the file with the open photo unchanged (decision 3) |
| Blend modes, groups, clipping, adjustments | note | Same note, plus an offer: when the import changed how the picture looks, the toast offers **Open as Photoshop shows it**, which opens the file's own merged image as one layer |

`LayeredLayer` gains optional `mask: Uint8Array | null` and
`overlay: { r, g, b, opacity } | null`. These are additive. If plugins stay,
`apiVersion` stays 1 and old plugins ignore the new fields. `restoreLayeredDocument`
applies masks and overlays in the same order `lib/ihorse/open.ts` does.

**Move the codec off the main thread.** The plugin ran `ag-psd` on the main
thread, which freezes the UI on a 200 MB file. Run `read`/`write` in a
dedicated module worker. `ag-psd` is pure JS and works in a worker. Transfer
the planes instead of copying them. This is the "Worker" option ADR-076
deferred, and here it costs nothing because the codec is ours.

## Night 3 (optional): the codec in Rust

Only if you want PSD to be engine code. Nothing on Nights 1–2 depends on it.

- `src/psd/mod.rs` with `read.rs` and `write.rs`, exported to wasm as
  `psd_read(bytes) -> LayeredDoc` and `psd_write(...) -> Vec<u8>`. It speaks
  the same `LayeredDocument` shape, so `lib/psd/codec.ts` swaps one import and
  nothing else changes.
- **Writer first:** port `makePsd` from `marketing/src/lib/ora.ts` (PackBits,
  channel order −1/0/1/2, the merged image). The marketing site can then call
  the wasm too, and there's one writer instead of two.
- **Reader:** header, color mode, image resources (skipped), the layer and mask
  section, channel data (raw, PackBits, ZIP with and without prediction), mask
  records, the `lsct` section dividers for groups, and `luni` for Unicode names.
  Refuse with a message rather than guessing on anything else.
- **Differential test:** every fixture is read by both `ag-psd` and the Rust
  reader, and the resulting `LayeredDocument`s must be byte-identical. When
  they match on the whole corpus, remove `ag-psd`.
- **Fuzz** the reader (`cargo fuzz`, one target, run in CI on a time budget).
  It parses files people download from anywhere.
- Lane **L2** for the engine and **L3** for the swap. The WASM is built only
  through `scripts/build-wasm.sh`.

## Docs and site (after the site redo)

Leave these until the new Image Horse site exists, so nothing is written twice:

- `docs/04-Features.md` and `marketing/src/data/features.ts`: replace the
  Plugins/PSD paragraph with a PSD format entry.
- `marketing/src/data/comingSoon.ts:33`: the "plugin is built and public"
  card becomes shipped.
- `README.md` item 17, `docs/08-Plugins.md`: say PSD is built in (or delete
  the chapter, if decision 2 is "remove").
- `docs/22` (this file) becomes the shipped chapter, and the ADR (next free
  number, 118) records "PSD is built in; ADR-076 amended (or superseded)".
- `/ora-to-psd` keeps working as it is.

On naming: reading and writing PSD has been standard in GIMP, Krita, Photopea
and Affinity for years, and the format is documented. The care needed is in the
copy. "Opens and saves PSD files" is fine. Don't use Adobe's logos and don't
imply that Image Horse is affiliated with Adobe. This is a note, not legal
advice.

## Risks

- **Fidelity expectations.** People will open complicated Photoshop files.
  Mitigation: the import toast already says exactly what didn't come through,
  and Night 2's **Open as Photoshop shows it** gives them the picture they
  expect.
- **Memory.** This is the most likely way it breaks. It's covered by the
  budget in Night 1. Watch for crash reports on large-file imports.
- **Bundle size.** `ag-psd` is lazy-loaded. Check that it's absent from the
  initial chunk in the build output, as is already done for AVIF.
- **A device that has the old plugin.** Covered by the reserved id and the
  `activeFormats()` skip.

## Rough size

| Night | Work | Lane |
| --- | --- | --- |
| 1 | Move codec + bridge, wire 5 entry points, limits, e2e, retire plugin PSD | L3 |
| 2 | Masks, overlay, 16-bit, PSB, non-mutating export, worker | L3 (+L2 if a new engine read) |
| 3 | Rust writer + reader, differential + fuzz, drop `ag-psd` | L2 → L3 |

---

[← The Image Horse Project File (.ihorse)](21-Ihorse-Project-Format.md) · [Contents](README.md)
