# 7. OpenRaster (.ora) Export / Import

[← 6.3 UI Exceptions](06.3-UI-Exceptions.md) · [Contents](README.md) · [8. Architecture Decisions →](adr/INDEX.md)

> See also: [Architecture](02-Architecture.md) · [File Map](03-File-Map.md) ·
> [21. The Image Horse Project File (.ihorse)](21-Ihorse-Project-Format.md), the
> native format that keeps text and shapes editable where .ora draws them into pixels.
>
> **Status: SHIPPED.** Corrected 2026-07-30 — this said "planning only — not
> implemented ... the serializer does not exist yet", which stopped being true
> some releases ago.
>
> **Amended 12-16-2026: .ora is a layered codec, on the PSD path.** A user test
> found three faults: a layer's mask and Color Overlay were lost in the file,
> export flattened live text and shapes INTO THE OPEN PHOTO (an undo step, the
> redo stack cleared), and a `.ora` dropped on the window was refused. Now:
>
> - `openraster/codec.ts` is bytes ⇄ `LayeredDocument` (lib/layered), as
>   lib/psd is. It never sees the engine.
> - **Export** (`download.ts`) captures through `captureLayeredDocument`, the
>   PSD capture: text and shapes are drawn into a COPY of each layer, so the
>   open photo, its history and its redo stack are untouched, and the capture
>   runs in the document queue with its guards.
> - **Masks and Color Overlay** go in twice. The layer's `src` is drawn WITH
>   its overlay and then its mask (`bakeLayerStyle`, the engine's own order and
>   integer math), so Krita, GIMP and MyPaint show what Image Horse shows. And
>   Image Horse's own attributes name the unstyled pixels, the mask and the
>   overlay, so Image Horse opens the style editable again (below).
> - **Open** (`open.ts`) goes through `importLayeredAsNewPhoto`: the gallery-full
>   and race guards and the one restore burst PSD has. A drop, Browse Files, the
>   New dialog and Settings all reach it (`isProjectFile` knows `.ora`).
> - Another editor's file opens better too: layers with an offset or a smaller
>   size are placed on the canvas (they used to come in blank), and a blend mode
>   (`composite-op`), a nested group or a layer that won't read is named in the
>   toast instead of only in the console.
> - `export.ts` and `import.ts` are gone, and with them `flattenAllLayersInPlace`.
>
> What follows was written as the plan and is kept because the reasoning — the
> format, and which Rust layer APIs it builds on — is still the design. Read it
> as "why it works this way", not as "what to build". Where it says "flatten",
> read the amendment above.

## Why .ora

[OpenRaster](https://www.openraster.org/) (`.ora`) is an open, layered-image interchange format (a ZIP of PNGs + an XML manifest) read/written by Krita, GIMP, MyPaint, and others. Exporting it lets users round-trip Image Horse's **layer stack** into a desktop editor and back — far more useful than a flattened PNG/JPEG.

## The Rust building blocks (already exist)

The WASM engine already exposes everything export needs, and the restore path import needs:

| Need | Method | Where |
| --- | --- | --- |
| Layer count | `layer_count() -> usize` | `src/layer.rs:556` |
| Layer metadata (JSON) | `get_layers() -> String` → `[{id,name,visible,opacity,active,hasMask}]` | `src/layer.rs:562` |
| One layer's pixels as PNG | `get_layer_png(index) -> Vec<u8>` | `src/layer.rs:911` |
| Per-layer live annotations (JSON) | `get_layer_text_annotations(i)` / `get_layer_shape_annotations(i)` | `src/layer.rs:919,927` |
| Flatten text annotations into pixels | `flatten_text_annotations()` | `src/annotations.rs:1388` |
| Full flattened composite | `export_png() -> Vec<u8>` | `src/lib.rs:981` |
| Begin a rebuild | `begin_layer_restore()` | `src/layer.rs:937` |
| Push one restored layer | `push_restored_layer(pixels: &[u8], w: u32, h: u32, name: &str, visible: bool, opacity: f64) -> u32` | `src/layer.rs:951` |
| Commit the rebuilt stack | `finish_layer_restore(active_index: usize)` | `src/layer.rs:1061` |

`JSZip` is already a dependency (used for batch ZIP export), so no new dep is needed.

## The .ora archive layout

```
mimetype                 // first entry, STORED (uncompressed): "image/openraster"
stack.xml                // the layer manifest (bottom-to-top)
data/layer0.png          // one PNG per layer
data/layer1.png
…
mergedimage.png          // full-canvas flattened composite (spec-required for viewers)
Thumbnails/thumbnail.png // ≤256×256 preview (optional but expected)
```

`stack.xml` (top layer first, as written since 12-16-2026; the `imagehorse:`
attributes appear only on a layer with a mask or a Color Overlay, and other
readers skip them):

```xml
<?xml version='1.0' encoding='UTF-8'?>
<image w="1920" h="1080" version="0.0.3" xmlns:imagehorse="https://image-horse.app/ns/ora">
  <stack>
    <layer name="Logo" src="data/layer1.png" x="0" y="0" opacity="0.800" visibility="visible"
           imagehorse:active="true"
           imagehorse:raw="data/layer1-raw.png" imagehorse:mask="data/layer1-mask.png"
           imagehorse:overlay="#0080ff" imagehorse:overlay-opacity="0.300"/>
    <layer name="Background" src="data/layer0.png" x="0" y="0" opacity="1.000" visibility="visible"/>
  </stack>
</image>
```

- `src`: the layer as it LOOKS, overlay then mask drawn in. What other editors show.
- `imagehorse:raw`: the layer's pixels before either style.
- `imagehorse:mask`: the mask, a full-canvas PNG read by its red channel (255 shows).
- `imagehorse:overlay` / `-opacity`: the Color Overlay's color and strength.

Opening reads all of a layer's style or none of it: unstyled pixels without
their mask would show what the mask hid, so a style that won't read leaves the
layer as `src` (as it looks, not editable) and the toast says so.

> **Order gotcha:** `get_layers()` returns the stack in the engine's order; `.ora` `<stack>` lists **top layer first** in the XML but PNG indices are conventionally numbered bottom-up. Pick one convention and keep export/import symmetric — round-trip a 3-layer file as the test.

## Phase 1 — Export (start here, easier)

1. New module `app/src/lib/openraster/export.ts`.
2. `const n = tool.layer_count();` then for `i in 0..n`: `tool.get_layer_png(i)` → `data/layer{i}.png`.
3. Parse `tool.get_layers()` JSON for each layer's `name` / `opacity` / `visible`; build `stack.xml` (with `w`/`h` from the tool dimensions).
4. `tool.export_png()` → `mergedimage.png`; downscale it for `Thumbnails/thumbnail.png`.
5. Assemble with JSZip — **`mimetype` must be the first entry and STORED (`{ compression: "STORE" }`)**, the rest `DEFLATE`. Trigger the download.
6. **Annotations (v1):** call `tool.flatten_text_annotations()` (and the shape equivalent when it lands) **before** step 2 so live text/shapes bake into the layer pixels. Simple, lossy, correct-looking.

## Phase 2 — Import

1. New module `app/src/lib/openraster/import.ts`.
2. JSZip-load the file; **validate `mimetype` === `image/openraster`**.
3. Parse `stack.xml` → ordered list of `{ name, src, opacity, visibility }`.
4. `tool.begin_layer_restore();` then for each layer **in bottom-to-top order**: decode its PNG to RGBA pixels (canvas or WASM), then `tool.push_restored_layer(pixels, w, h, name, visible, opacity)`.
5. `tool.finish_layer_restore(activeIndex)` (the layer marked active, else the top).
6. Refresh the React layer panel + canvas from `get_layers()` / the composite. (v1: ignore any annotation namespace; show a notice if unknown extensions are present.)

## Phase 3 — Advanced (later)

- ~~**Layer masks**~~ — done 12-16-2026, with Color Overlay, as `imagehorse:` attributes (OpenRaster has no mask of its own; see the archive layout above).
- **Lossless annotations** — instead of flattening, write the `get_layer_text_annotations(i)` / `get_layer_shape_annotations(i)` JSON into a custom namespaced element in `stack.xml` (e.g. `<imagehorse:annotations>`); other apps ignore it, we round-trip it. Re-inject on import via the existing annotation restore path.
- **Nested groups** — `<stack>` inside `<stack>`. Defer until the engine models layer groups.

## File structure

```
app/src/lib/openraster/
├── index.ts      // openOraAsNewPhoto, downloadOraWithToast: what Settings imports
├── format.ts     // isOraFile, OraError, the caps (cheap: every routing gate imports it)
├── codec.ts      // encodeOra / decodeOra: bytes ⇄ LayeredDocument
├── download.ts   // capture (lib/layered/bridge) → encodeOra → the browser
├── open.ts       // decodeOra → importLayeredAsNewPhoto, with its toast
├── stackXml.ts   // build + parse stack.xml
└── types.ts      // OraLayerMeta, OraStack
```

## Challenges & solutions

| Challenge | Solution |
| --- | --- |
| Text & shape annotations | Drawn into a copy of each layer (the open photo keeps them live); custom namespace round-trip later |
| Layer masks, Color Overlay | Drawn into `src`, and kept editable in `imagehorse:` attributes (12-16-2026) |
| Many layers | Pixel work already in Rust (`get_layer_png` / `push_restored_layer`) — JS only zips |
| `mimetype` handling | Must be first + STORED, or viewers reject the file |
| Stack order | Round-trip a 3-layer file as the regression test |
| Round-trip fidelity | Start flat + simple; add masks/annotations iteratively |

## v1 recommendation

**Export:** all layers as PNG + `stack.xml` (name/opacity/visibility) + `mergedimage.png` + thumbnail; flatten annotations first.
**Import:** rebuild via `begin/push_restored_layer/finish_layer_restore`, restoring name/opacity/visibility; ignore unknown extensions (with a notice).

Ships a genuinely useful interop feature without over-engineering. This is a **supervised build** (user-facing, touches the layer system) — verify a 3-layer round-trip in-browser before enabling the `ExportPane` button.

---

[← 6.3 UI Exceptions](06.3-UI-Exceptions.md) · [Contents](README.md) · [8. Architecture Decisions →](adr/INDEX.md)
