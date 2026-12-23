# 3. File Map

[← 2. Architecture](02-Architecture.md) · [Contents](README.md) · [4. Features →](04-Features.md)

> See also: [Architecture](02-Architecture.md) · [Change Summary](Change-summary.md).

The seasonal `features/fall-back/` module was removed in v9.51. The start
screen and `TopBar` render their regular layout without a seasonal banner.

## Rust Module Map

```
src/
├── lib.rs          #[wasm_bindgen] coordinator (v0.9.34: the former ~4,760-line god-object was
│                   split into the focused modules below — behavior-identical, identical WASM API).
│                   Holds the ImageHorseTool struct + all fields; constructor/dimensions;
│                   load_image / get_image_data / has_transparency / data_ptr / data_len;
│                   calculate_histogram; zoom; history wrappers (undo/redo/jump, snapshot
│                   inject/labels, make_snapshot/snap/restore_snapshot); clone-stamp setters +
│                   begin/continue/end_stroke; export_png / thumbnail; flip/rotate/crop/copy/paste/
│                   resize_with_filter; adjust_brightness/contrast; stamp_pixels /
│                   commit_text / measure_text; get_pixel / get_pixel_region;
│                   stateless free fns composite_pixels, resize_pixels, resize_pixels_filter
│                   (stateless filtered resize: nearest/bilinear/Catmull/Lanczos), encode_png_pixels,
│                   blank_png (solid/transparent RGBA fill → PNG), parse_color, photo_limit,
│                   grid_lines, web_perf_metrics (PSI-faithful score). A #[wasm_bindgen(start)]
│                   installs console_error_panic_hook; the hot pixel loops delegate to src/simd/
├── layer.rs        Layer type + composite/render pipeline (render_layer, blend_over,
│                   composite_layers(_into) — visible layers source-over by opacity into a reusable
│                   cache, single-opaque-layer fast path — composite_drop_shadow, build_annotation_tile)
│                   and the layer CRUD/mask/merge impl: add / duplicate / remove / set_active / move /
│                   merge_down / flatten_all / visibility / opacity / rename / get_layers / recomposite;
│                   add/remove/apply/invert/has_layer_mask; move_preview + translate_active_layer;
│                   layer persistence get_layer_png / get_layer_*_annotations + begin/push_restored_layer/finish
├── annotations.rs  Live (non-destructive) overlays: TextAnnotation + ShapeAnnotation types,
│                   build_text_annotation, JSON (de)serialize, render_shape_into / render_pin, and the
│                   text + shape CRUD impls (add/update/remove/get/at/restore, draw_arrow / draw_shape,
│                   align_annotation, bézier + polyline + pin, set_editing_*, render_with_annotations,
│                   flatten_text_annotations)
├── paint.rs        Paint / brush engine — the paint / erase / mask / stabiliser stroke state machine
│                   (paint_begin, accumulate_dab, recomposite_stroke_bbox, paint_dab/stroke_to/down/
│                   move/up, erase_*, mask_paint_*, paint_stab_*)
├── effects.rs      Effects brush — Gaussian blur, pixelate, redaction strokes (blur_region,
│                   pixelate_region, redact_region, begin_*_stroke, effect_down/move/up, apply_effect_dab)
├── selection.rs    Magic-wand flood fill + marching-ants overlay (magic_wand_select, select_all,
│                   selection_overlay(_rgba), has/clear/delete_selection)
├── core.rs         ImageBuffer — width, height, data, load, bilinear sampling (now #[derive(Clone)]
│                   so layers + history snapshots clone cheaply); zero-size guard returns [0,0,0,0]
├── history.rs      Snapshot now captures the FULL layer stack (Vec<Layer> + active index + dims),
│                   so add/delete/reorder/merge undo alongside pixel edits; VecDeque undo + redo,
│                   push / undo / redo / delete / labels; pub const MAX_HISTORY = 50 (jump_to is
│                   driven from lib.rs as a undo/redo loop)
├── stamp.rs        Clone stamp engine — source, offset, stroke lifecycle, dab kernel;
│                   begin_stroke takes a pre-built full-stack Snapshot (held until end_stroke);
│                   stroke_src_data frozen buffer prevents feedback artifacts;
│                   apply_dab f32 hot loop with sqrt hoisted out of the hard zone
├── transform.rs    Flip H/V (u32 swap), rotate 90° CW/CCW, resize (bilinear / Catmull-Rom /
│                   Lanczos3 / nearest — separable two-pass, minification-aware kernels);
│                   copy_region, paste_region (opaque-source memcpy fast path + f32 blend),
│                   crop overlay compositing, dashed border drawing
├── filters.rs      Brightness, contrast, Gaussian blur (separable 2-pass, bounding-box region;
│                   cached kernel keyed on intensity + f32 accumulators)
├── drawing.rs      Arrow rendering (anti-aliased, arrowhead), geometric shapes (rect, circle, line,
│                   hand-drawn circle); fill_rounded_rect + fill_triangle_public for speech bubbles;
│                   Bézier pen paths — flatten_cubic_path (de Casteljau) strokes the curve via
│                   draw_polyline, fill_polygon (scanline even-odd) backs the optional path background
├── text.rs         Renders text → pixel buffer with ab_glyph; rotate_pixels for annotation
│                   tiles; word-wrap that the JS preview mirrors line for line. Every layout
│                   function takes a font_id — "" is the embedded face. Also holds the
│                   wasm-bindgen commit_text / measure_text pair (moved out of lib.rs, which
│                   is a line ratchet)
├── fonts.rs        The typeface registry (ADR-058). Liberation Sans Regular+Bold are embedded
│                   at compile time and are the fallback for any id this binary has no bytes
│                   for. They ARE subset — 430 codepoints / 460 glyphs each, against 2,620
│                   glyphs in the stock 410,820 B face — and since 2026-09-17 also UNHINTED:
│                   ab_glyph runs no TrueType bytecode interpreter, so hinting was 32,542 B of
│                   Regular (52.5%) and 31,770 B of Bold (51.6%) that shipped and never ran.
│                   The pair went 123,492 → 60,020 B, pixel-identical. ⚠️ The hinting TABLES
│                   are the small part (fpgm+prep+cvt+gasp = 3,471 / 3,804 B); the bulk is the
│                   per-glyph instruction streams inside glyf. Other faces arrive at RUNTIME
│                   via register_font rather than embedded — three families do not fit the
│                   band the deploy sentinel holds. ⚠️ Registration is MONOTONE: an id is
│                   never re-pointed at new bytes, because textMetricsCache keys on it and
│                   can never be invalidated
├── codec.rs        PNG encoding, thumbnail generation with bilinear scaling;
│                   history snapshot serialization (get/inject undo/redo PNG blobs)
├── utils.rs        Shared leaf helpers — json_escape, flat_to_points, points_bbox,
│                   point_segment_distance, pin_label, ink_bounds
├── settings.rs     Engine-settings policy — defaults, bounds + clamping for runtime knobs the
│                   JS side persists in localStorage. Undo depth (DEFAULT/MIN/MAX_MAX_HISTORY,
│                   clamp_max_history) + the 512 MB undo-history byte ceiling (snapshots are
│                   full-stack deep copies, so a step-count cap alone can balloon to GBs)
└── simd/           Explicit WASM SIMD128 kernels (v0.9.36) — each with a bit-identical scalar
                    fallback, compile-time dispatched via cfg(target_feature="simd128") so the
                    native `cargo test` build exercises the scalar path. Measured vs scalar:
                    resize bilinear 1.60×, Lanczos3 3.90×, Catmull-Rom 3.65×
    ├── mod.rs      Module doc + `pub mod` re-exports; gates the SIMD-only pixel helpers
    ├── pixel.rs    Shared per-pixel load_px / store_px v128 intrinsics (SIMD build only)
    ├── blur.rs     Separable Gaussian blur passes (back filters::gaussian_blur_region)
    ├── color.rs    Brightness, contrast, pixelate cell-sums, mask invert
    └── resize.rs   Bilinear + the separable filtered-resize passes (Lanczos3 / Catmull-Rom)
```

## Frontend Structure

```
app/src/
├── main.tsx                          Entry point
├── styles.css                        Design tokens + component styles
├── app/
│   ├── App.tsx                       Root
│   ├── AppShell.tsx                  Master orchestrator — panels, WASM bridge, layer-panel handlers;
│   │                                 reads its UI / tool / gallery state from the Zustand stores (see
│   │                                 stores/) via atomic selectors rather than local useState; Ctrl/Cmd+V
│   │                                 pastes a clipboard image into the active layer (guarded against the
│   │                                 upload dialog's paste path)
│   └── useKeyboardShortcuts.ts       Centralized keyboard handler — panel toggles (Alt+U Upload,
│                                     Alt+T Tools, Alt+G Gallery, Alt+R Review), transforms (Alt+F/V
│                                     flip, Alt+S rotate), zoom, export. Enter always activates a
│                                     focused control; Space only defers to one when it's
│                                     :focus-visible (keyboard focus) so a mouse-clicked tool button
│                                     doesn't swallow Space-to-pan
├── stores/                          Zustand stores — AppShell reads these via atomic selectors
│   ├── _shared.ts                    SetArg + resolveSet: store setters accept React's
│   │                                 `value | (prev => next)`, so AppShell's functional-updater
│   │                                 call sites migrated untouched
│   ├── useUIStore.ts                 Panel/dialog visibility + compact master-bar tab; persists the
│   │                                 master-bar tab to IndexedDB (partialize)
│   ├── useToolStore.ts               Active tool + every tool-mode flag/settings blob; persists the
│   │                                 sub-mode prefs (brush / effects / stamp / shapes mode)
│   ├── useGalleryStore.ts            Photo list, selection, per-photo savings/modified, tier cap,
│   │                                 resume manifest (heavy/dynamic — NOT persisted via Zustand)
│   └── storage/idbStorage.ts         Hand-rolled IndexedDB StateStorage adapter for `persist`
│                                     (own DB image-horse-zustand; de-dupes identical writes)
├── hooks/
│   ├── useCloneStamp.ts              React hook wrapping the WASM ImageHorseTool; includes
│   │                                 loadImage(), loadImageFromPixels() (pre-decoded, 2048-capped),
│   │                                 and loadFromSaved() (rebuilds the layer stack before injecting
│   │                                 history). Flush calls recomposite() then a zero-copy blit of
│   │                                 the composite cache. Mirrors get_layers() into hook state and
│   │                                 exposes layer wrappers: addLayer / duplicateLayer / removeLayer /
│   │                                 setActiveLayer / setLayerVisible / setLayerOpacity / renameLayer /
│   │                                 moveLayer / mergeDown / flattenAll
│   ├── useBrushPreview.ts            Cursor preview overlay
│   ├── useDrawingTools.ts            Arrow + shape annotations (live, non-destructive) and the
│   │                                 crop selection (SVG overlay). Shapes/arrows are committed
│   │                                 as ShapeAnnotation records via add_shape_annotation; the
│   │                                 same hook handles select-on-click (shape_annotation_at),
│   │                                 drag-to-move, edge/corner resize handles, and
│   │                                 click-to-delete from the Reselect panel
│   ├── useEmojiTool.ts               Emoji stamp — OffscreenCanvas → WASM stamp_pixels
│   ├── usePaintTool.ts               Freehand paint/brush — WASM paint_dab + paint_stroke_to;
│   │                                 brushColor parsed once per stroke via useMemo + parse_color
│   ├── useColorPicker.ts             Color picker eyedropper — WASM get_pixel / get_pixel_region;
│   │                                 returns magnifier pixel grid + center hex color on mouse move
│   ├── useTextTool.ts                Live text annotations — Rust add/update/remove + hit-test;
│   │                                 click an existing text to re-open the input pre-filled with
│   │                                 its content, font, color, and rotation; sticky-input listener
│   │                                 so the box survives color-swatch / font-dropdown clicks
│   ├── useAutoCompress.ts            Auto-compress hook for resize workflow
│   ├── useEditPersistence.ts         Per-photo edit persistence — Convex (signed in) or IDB
│   │                                 (anonymous). Archive v5 serializes the full layer stack
│   │                                 (per layer: pixel PNG, name, visibility, opacity, and its own
│   │                                 text + shape overlays) plus the active layer id; reopening a
│   │                                 photo rebuilds the stack. v1–v4 archives still decode and
│   │                                 collapse to a single layer for back-compat. duplicatePhotoEdit
│   │                                 copies a photo's archive onto a new id (gallery Duplicate)
│   ├── useUserColors.ts              The global "+" palette shared by every ColorSwatchGrid and
│   │                                 the ColorPickerDialog: localStorage when signed out (in-tab
│   │                                 sync via a custom event), the Convex `user_colors` table
│   │                                 when signed in; a failed Convex write falls back to local
│   └── stamp_tool.d.ts               TypeScript declarations for WASM interface
├── components/
│   ├── ui/                           Shared primitives — the ONE copy of each: buttons/tiles,
│   │                                 dialog + confirm-dialog, select-field, number-field,
│   │                                 pane-heading, status-note, segmented-tabs, swatch, tooltip
│   │                                 (+ HintTooltip). Repeated class strings live in lib/styles.ts
│   ├── ParkedScreen.tsx              "This tab is parked" card behind IdleScreen + MultiTabScreen
│   ├── PluginsPane.tsx               Settings → Plugins: the master "Allow plugins" switch, Add from
│   │                                 file / from a link, and a row per added plugin; commits as
│   │                                 pressed (ADR-076, docs/08-Plugins.md)
│   ├── TopBar/                       Zoom, panel toggles, export dropdown, delete all
│   ├── StatusBar/                    Source status, rotating shortcut hints, dimensions, zoom %, and a
│   │                                 blank TinyButton whose 3 clicks unlock the Dev Tools (diagnostics
│   │                                 log + tier selector) in production builds
│   ├── ColorSwatchGrid.tsx           Preset swatches + the user's saved palette + a "+" that opens
│   │                                 the ColorPickerDialog; translucent picks sit on a checkerboard
│   ├── ColorPickerDialog.tsx         The color dialog behind every "+": wheel / rectangle picker
│   │                                 (HSV is the source of truth so hue survives black/white),
│   │                                 hue · brightness · opacity sliders, hex / RGBA / HSL fields,
│   │                                 and the palette row whose own "+" saves to the global list
│   ├── MagnifierOverlay.tsx          Floating 11×11 pixel magnifier for color picker eyedropper;
│   │                                 pixel grid sourced from WASM get_pixel_region, center hex shown
│   ├── UserMenu.tsx                  Convex/Clerk user menu
│   ├── ConvexClerkProvider.tsx       Auth provider wrapper
│   └── ShortcutModal.tsx             Alt+/ keyboard reference overlay — two columns per header;
│                                     Tools=Alt+T, Review=Alt+R, Rotate=Alt+S; appends a "Dev Tools"
│                                     section (Diagnostics Log, user/tier selector) once unlocked
├── features/
│   ├── canvas/
│   │   ├── CanvasArea.tsx            WASM canvas + brush cursor + SVG overlays — crop selection
│   │   │                             (rule-of-thirds, 8 resize handles), text edit overlay with
│   │   │                             line-and-dot move/rotate handles + corner squares that scale
│   │   │                             fontSize, and shape/arrow edit overlay with corner squares,
│   │   │                             move handle, endpoint circles for lines/arrows. The text
│   │   │                             overlay rotates around the Rust tile's pivot (via measure_text)
│   │   │                             so committed text matches the preview
│   │   ├── PerspectiveLayer.tsx      Everything the Perspective tool puts on the canvas: the state
│   │   │                             hook, the quad overlay and the action bar. Lives here rather
│   │   │                             than in CanvasArea because that file is at its max-lines cap
│   │   ├── PerspectiveOverlay.tsx    The four-corner quad, its handles, the projected 3×3 grid, and
│   │   │                             one transparent picker per VECTOR OBJECT on the active layer —
│   │   │                             text and shapes alike — so the tool can be pointed at a square
│   │   │                             or a circle by clicking it. Green = the engine will take the
│   │   │                             quad, red = the corners cross
│   │   ├── PerspectiveActionBar.tsx  Apply · Reset · Cancel, parked under the quad and projected
│   │   │                             from the same canvas rect so it tracks pan and zoom. Real
│   │   │                             <button>s (focus, aria-labels), not SVG
│   │   ├── PenOverlay.tsx            Bézier pen overlay (Paint→Pen): click to drop corner anchors,
│   │   │                             drag to pull smooth handles, grab any anchor/handle to reshape;
│   │   │                             click a committed path to re-open it for editing. Commits as a
│   │   │                             kind-7 ShapeAnnotation (cubic control sequence) with optional
│   │   │                             solid fill; sits below the chrome (z-29) so panels stay clickable
│   │   ├── CompareSlider.tsx         Squoosh-style A/B before/after slider; rAF-deduped box sync
│   │   │                             driven by ResizeObserver + MutationObserver on canvas style
│   │   │                             so the overlay tracks zoom and pan transforms
│   │   ├── ReviewPanel.tsx          Animated right-side "Review" panel (was HistoryPanel).
│   │   │                             ＋ Add section on top; the body is an ordered stack of up to
│   │   │                             three slots the user builds (reviewLayout.ts) — sections in
│   │   │                             the order chosen, then at most one pending picker — sharing
│   │   │                             the body evenly (whole, halves, thirds, never under a floor),
│   │   │                             each with its own header, count, ✕
│   │   │                             and scroll area. Nothing is ever closed
│   │   │                             to make room. History = undo/redo timeline; Reselect = every
│   │   │                             live text + shape annotation as a click-to-select / delete row;
│   │   │                             Layers = working stack list (top→bottom): visibility toggle,
│   │   │                             inline rename, reorder, duplicate, merge-down, delete, and a
│   │   │                             per-layer opacity slider — tier-gated (locked for demo).
│   │   │                             Histogram = the live RGB / Luma scope (HistogramView);
│   │   │                             Combine = ReviewCombine.tsx, the New / Add / Subtract /
│   │   │                             Intersect strip plus the object list as one more selection
│   │   │                             producer (lib/objectSelection.ts)
│   │   ├── ReviewPicker.tsx         "Choose a section": five choices, a CSS size container that
│   │   │                             lays out as tiles, one compact row, or a list by its own box;
│   │   │                             its buttons are the Tools tiles (lib/styles.ts)
│   │   ├── reviewLayout.ts          Review's ordered-sections reducer + session-only store (it starts
│   │   │                             from the `reviewSections` preference) + copy, and
│   │   │                             `reviewTracks` (the grid rows: a floor, then an equal share)
│   │   ├── reviewSectionIcons.ts    Section glyphs; Layers / Reselect come from the tool registry
│   │   └── useCurrentStepInView.ts  Keeps History's current step scrolled into view in its own list
│   ├── gallery/
│   │   ├── GalleryBar.tsx            Bottom photo strip with thumbnails; selection row adds a
│   │   │                             Duplicate button (content-addressed copy) beside Export (N) /
│   │   │                             Delete (N); header count reads "N of N — cap max" /
│   │   │                             "Selected: n of N" with an (i) tier-limit tooltip from TIERS
│   ├── tools/
│   │   ├── ToolsSidebar.tsx          Animated left sidebar with tool grid
│   │   ├── ToolGrid.tsx              Gradient icon buttons
│   │   ├── ToolButton.tsx            Individual tool button
│   │   └── settings/
│   │       ├── StampSettings.tsx     2-tab: Clone Stamp (size/hardness/opacity) +
│   │       │                         Emojis (full picker + size)
│   │       ├── StampsSettings.tsx    Create › Stamps, the Text tool's Stamps mode (ADR-109):
│   │       │                         presets, any word, color, size; lib/stamps.ts places it
│   │       ├── TransformCropSettings.tsx  Flip, rotate; crop apply button
│   │       ├── ResizeSettings.tsx    ONE panel: both scores, then Resize (width/height, aspect
│   │       │                         lock), then Compress (method/format/quality). A/B compare,
│   │       │                         auto-compress, and ONE Apply button named for what is pending
│   │       ├── EffectsSettings.tsx   Tab-switched: Levels (brightness/contrast sliders) +
│   │       │                         Color Picker (eyedropper, activates magnifier overlay)
│   │       ├── ShapeSettings.tsx     2-tab: Shapes (4 buttons styled like Transform panel,
│   │       │                         lucide icons, stroke/color) + Arrows (stroke, style, color);
│   │       │                         shapesMode lifted to AppShell for correct canvas routing
│   │       ├── BatchSettings.tsx     Batch tool: text, logo, resize/compress across the gallery
│   │       │                         (throwaway engine per photo; pinned by the max-lines ratchet)
│   │       ├── PaintSettings.tsx     Tab-switched: Paint (size/color/opacity) +
│   │       │                         Blur Brush (radius, intensity) + Pen (Bézier vector paths:
│   │       │                         stroke width/color + optional solid background fill)
│   │       └── TextSettings.tsx      Font family (12 browser-safe fonts), size, weight, color;
│   │                                 up to 8 recent texts (click to re-open canvas box at last
│   │                                 position, restoring all settings including font)
│   └── upload/
│       └── UploadDialog.tsx          Drag-and-drop + paste-from-clipboard upload modal. Actions:
│                                     Browse / Paste / Sample Images / Blank Canvas, with a dotted
│                                     drop zone that highlights on drag and a top-left sign-in icon.
│                                     Blank Canvas swaps in a New Document panel (size fields, page-size
│                                     presets, White/Black/hex/Transparent bg) → Rust blank_png;
│                                     swap animated via the panelSwap variant
└── lib/
    ├── types.ts                      Shared type definitions
    ├── animations.ts                 Framer Motion variants — springs, slides, fadeIn, and panelSwap
    │                                 (the upload-actions ⇄ Blank Canvas cross-fade)
    ├── defaultToolSettings.ts        Default tool settings
    ├── perspective.ts                 Pure geometry for the Perspective tool: the corner quad, the
    │                                 three drag rules that distinguish Distort / Perspective / Skew,
    │                                 and the forward homography the overlay draws its grid through.
    │                                 In TypeScript on purpose — it runs per pointermove, so a worker
    │                                 round trip here would be banked lag
    ├── perspectiveTarget.ts           What the tool can point AT: a (kind, id) pair, because text and
    │                                 shapes are two independent id spaces in the engine. Also
    │                                 `basisOfShape` — a HAND-MIRROR of `shape_basis_rect` in
    │                                 src/annotations.rs that the two must agree on to the pixel
    ├── objectSelection.ts             What Review → Combine points AT: an ObjectRef (type, id —
    │                                 text and shapes are two id spaces, as in perspectiveTarget)
    │                                 plus the FOOTPRINT it contributes to the selection. A bbox,
    │                                 padded by half the stroke, routed to whichever marquee producer
    │                                 the engine already has: ellipse_select for a circle, rect_select
    │                                 for everything else. Adds no geometry rule — every number is
    │                                 read off get_shape_annotations / get_text_annotations
    ├── colors.ts                     Color utility helpers
    ├── editPersistence.ts            Per-photo edit persistence via IndexedDB — saves full canvas
    │                                 state + undo/redo history (PNG-encoded) plus the layer stack
    │                                 (decodeCapture unpacks the engine's one-call capture_state();
    │                                 SavedEdit gained layers[] + activeLayerId); copyPhotoEdit clones
    │                                 a photo's archive to a new id (gallery Duplicate)
    ├── originalsStore.ts             Content-addressed IndexedDB store for original photo bytes;
    │                                 keyed by SHA-256 hex via crypto.subtle; putOriginal /
    │                                 getOriginal / getOriginalAsBlobUrl / deleteOriginal
    ├── workingCopy.ts                makeWorkingCopy() — decodes + downscales to ≤2048px long edge
    │                                 via createImageBitmap; makeThumbnailFromPixels() builds the
    │                                 256px WebP thumb from those already-decoded pixels (Rust
    │                                 resize_pixels) so uploads decode once, not twice. makeThumbnail()
    │                                 (file → thumb) stays for the compress / batch paths
    ├── workingCopyCache.ts           In-memory LRU (~160 MB byte budget) of decoded working copies,
    │                                 keyed by the original's content hash — revisiting a photo skips
    │                                 the IndexedDB read + re-decode (the slow part of a switch)
    ├── dexie/db.ts                   Dexie content-layer (typed originals/workingCopies/photos schema,
    │                                 parallel image-horse-dexie DB) — staged migration target for the
    │                                 three hand-rolled stores; not yet wired (see dexie/USAGE.md)
    ├── plugins/                      Plugins (ADR-076, docs/08-Plugins.md): a file a person adds from
    │                                 Settings, kept in its own IndexedDB and loaded as a blob: module.
    │                                 load.ts checks it field by field, store.ts keeps it, state.ts
    │                                 holds the list + the two switches, document.ts is the
    │                                 LayeredDocument a format plugin speaks, bridge.ts the ONE place
    │                                 that moves one in/out of the engine, download.ts +
    │                                 importAsNewPhoto.ts the shared funnels. No plugin lives here
    ├── preferences.ts                App-wide prefs (Settings → General / Appearance / Rulers &
    │                                 Grids / Security / Layers and Canvas): the shape, the defaults,
    │                                 the clamps, and the canonical serializer that is ALSO the sync
    │                                 wire format. Talks to localStorage and to nothing else —
    │                                 replication is lib/sync's job (ADR-061)
    ├── sync/                         One value, shown the same way in every tab and on every
    │                                 signed-in device. ADR-061
    │   ├── keys.ts                   The three documents — prefs / ui / tools. Mirrored by SYNC_KEYS
    │   │                             in convex/sync.ts; keys.test.ts asserts the two agree
    │   ├── docs.ts                   What each document IS: read / adopt / serialize / validate, and
    │   │                             the zustand bridge. ⚠️ Read the header before adding one — the
    │   │                             photo archive is deliberately NOT here
    │   ├── syncedDoc.ts              What a document is: its canonical value, plus the glue to the
    │   │                             ledger. Adopting a value is never counted as an edit
    │   ├── ledger.ts                 Per account, in localStorage, across reloads: the revision a
    │   │                             value is based on and the value still owed to the server
    │   ├── channel.ts                Cross-TAB transport (BroadcastChannel). Not useTabClaim's
    │   │                             channel — that one decides who may EDIT, this one carries state
    │   │                             to every tab including the parked ones
    │   ├── leader.ts                 Which tab talks to the server: the useTabClaim holder
    │   ├── useCloudSync.ts           Cross-DEVICE transport: one reactive Convex query + one mutation.
    │   │                             Also `sendThisDevice()`, the Send button's explicit seed
    │   ├── reconcile.ts              THE decision — adopt / push / hold / idle. Pure, import-free,
    │   │                             enumerated in reconcile.test.ts
    │   ├── status.ts                 What it is doing, for Settings → Sync to show (desktop + phone)
    │   ├── enabled.ts                This device's on/off switch (localStorage, never synced). Off =
    │   │                             signed out for sync; on again = first contact
    │   ├── identity.ts               Tab id (echo suppression). No device id — nothing uploads one
    │   └── SyncProvider.tsx          Mounts it. Renders nothing; lives at the composition root
    └── utils.ts                      cn() utility
```

---

[← 2. Architecture](02-Architecture.md) · [Contents](README.md) · [4. Features →](04-Features.md)
