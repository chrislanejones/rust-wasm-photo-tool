declare module "stamp_tool" {
  export default function init(): Promise<void>;

  /** Gallery photo cap for an account tier ("demo" | "loggedIn" | "paid"). */
  export function photo_limit(tier: string): number;

  /** The undo history's byte budget (512 MB). The status bar's undo-depth
   *  readout divides it by one whole-image copy — see lib/undoDepth.ts. */
  export function history_max_bytes(): number;

  /** Stroke-stabilizer leash in px for a UI level ("off"/"low"/"med"/"high");
   *  0 = off.
   *
   *  EXPORTED RATHER THAN PORTED — the `gaussian_kernel` precedent. The pen
   *  is a JS Bézier overlay with no dabs to lag, so it needs this number on
   *  the JS side; a second copy of the table would be free to drift from the
   *  engine's. One call per drag start, not per pointer move. */
  export function stabilizer_leash(level: string): number;

  /** The engine's Gaussian kernel for `radius` (clamped 1..=30).
   *
   *  ⚠️ Exists because a JS PORT of it cannot be bit-exact: `build_gaussian_kernel`
   *  calls `f32::exp`, and `Math.fround(Math.exp(x))` is the correctly-rounded
   *  f64 result, not f32's own exp. The kernel is an INPUT to the blur, so
   *  sharing it leaves only the arithmetic under test — which `Math.fround`
   *  emulates exactly. See blurReference.ts. */
  export function gaussian_kernel(radius: number): Float32Array;

  /** Solid-color RGBA image, PNG-encoded (blank canvas). r/g/b/a are 0..=255
   *  (a = 0 → fully transparent surface). */
  export function blank_png(
    width: number,
    height: number,
    r: number,
    g: number,
    b: number,
    a: number,
  ): Uint8Array;

  /**
   * Web-performance indicators for the Resize & Compress panel.
   * Returns `[deliveryScore, webPerformanceGain]`.
   *
   * `deliveryScore` is the BUDGET USED as a percentage, which is Lighthouse's
   * own rule — `TARGET_BYTES_PER_PIXEL_AVIF = 2 * 1 / 12`, so an image passes
   * at `bytes <= width * height / 6` (`image-delivery-insight`, which replaced
   * modern-image-formats / uses-optimized-images / uses-responsive-images).
   * 100 or less clears the audit; above 100 is the flagged case and says by how
   * much. It is NOT a Lighthouse score and does not claim to be one.
   *
   * This used to be a fabricated log-normal curve over absolute bytes with a
   * 1920px width penalty, neither of which is in the audit — see the Rust doc
   * on `web_perf_metrics` for the two-model comparison.
   *
   * `webPerformanceGain` is byte savings vs the immutable upload, 0..100.
   */
  export function web_perf_metrics(
    curW: number,
    curH: number,
    curBytes: number,
    origBytes: number,
    newW: number,
    newH: number,
    quality: number,
    curFormat: number,
    newFormat: number,
  ): Float64Array;

  /**
   * The byte budget Lighthouse stops flagging an image at, for `w × h`.
   * The engine-side half of `lib/webPerf.ts`'s `webTargetBytes`, clamped to
   * reachable bounds (see the Rust source for the constants).
   */
  export function web_image_budget(w: number, h: number): number;
  /** Beta fallback (ih_web_budget off): the OLD model — `[score, gain]`, a
   *  0–100 score that falls as the file gets heavier. Same arguments as
   *  `web_perf_metrics`. Goes when the budget is promoted. */
  export function web_perf_metrics_score(
    cur_w: number,
    cur_h: number,
    cur_bytes: number,
    orig_bytes: number,
    new_w: number,
    new_h: number,
    quality: number,
    cur_format: number,
    new_format: number,
  ): Float64Array;

  /**
   * Stateless: composite `src` (RGBA, sw*sh*4 bytes) onto a copy of `target`
   * (RGBA, tw*th*4 bytes) at (dx, dy) with opacity in [0, 1]. Returns the new
   * buffer. Does not touch any ImageHorseTool state.
   */
  export function composite_pixels(
    target: Uint8Array,
    tw: number,
    th: number,
    src: Uint8Array,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    opacity: number,
  ): Uint8Array;

  /**
   * Stateless: describe what an RGBA image looks like, as a JSON object —
   * the engine behind Batch → AI Rename. Parse with `parseDescription`
   * (app/src/lib/describeImage.ts), which owns the matching TS shape.
   *
   * Offline and account-free: it measures the pixels (hue histogram, luma
   * mean/variance, gradient energy, palette diversity, skin/foliage/sky
   * ratios). It describes an image; it does not recognize objects in it.
   */
  export function describe_image(
    pixels: Uint8Array,
    w: number,
    h: number,
  ): string;

  /** EXIF in Rust (src/exif.rs, ADR on #240) — byte-identical to lib/exif.
   *  `mode` "all" | "location". */
  export function exif_strip_metadata(bytes: Uint8Array, mode: string): Uint8Array;
  /** Find duplicates (src/dhash.rs): a thumbnail's 64-bit dHash and average
   *  color, as `[hashHigh, hashLow, 0xRRGGBB]`, then the hash in the 7 other
   *  orientations as `hi, lo` pairs (17 numbers). Empty when `px` does not
   *  hold a `w` x `h` RGBA image. */
  export function photo_fingerprint(px: Uint8Array, w: number, h: number): Uint32Array;
  /** The TIFF/EXIF block, or undefined when there is none. */
  export function exif_read_tiff(bytes: Uint8Array, mime: string): Uint8Array | undefined;
  /** `mode` "keep" | "strip", `strip_mode` "all" | "location". */
  export function exif_apply_verbatim(
    bytes: Uint8Array,
    mime: string,
    mode: string,
    strip_mode: string,
  ): Uint8Array;
  /** `mode` "keep" | "strip"; the source TIFF is transplanted for jpeg/webp. */
  export function exif_apply_reencoded(
    encoded: Uint8Array,
    format: string,
    mode: string,
    source_tiff: Uint8Array | undefined,
    width: number,
    height: number,
  ): Uint8Array;
  /** A source TIFF made ready for a re-encoded (upright) export: Orientation
   *  → 1, and GPS scrubbed when `mode` is "location" (ADR-108). */
  export function exif_prepare_tiff(tiff: Uint8Array, mode: string): Uint8Array;

  /**
   * Stateless bilinear resize of an RGBA buffer.
   * Used by the batch-logo feature to scale logos in Rust.
   */
  export function resize_pixels(
    pixels: Uint8Array,
    old_w: number,
    old_h: number,
    new_w: number,
    new_h: number,
  ): Uint8Array;
  /** Stateless: resample with the kernel `resize_with_filter` uses for
   *  `filter` (0 nearest, 2 Catmull-Rom, 3 Lanczos3, else bilinear). Empty on
   *  a zero dimension or a short buffer. */
  export function resize_pixels_filter(
    pixels: Uint8Array,
    old_w: number,
    old_h: number,
    new_w: number,
    new_h: number,
    filter: number,
  ): Uint8Array;

  /**
   * Stateless: encode an RGBA pixel buffer as PNG bytes.
   * Used by the batch-logo feature to skip the OffscreenCanvas round-trip.
   */
  export function encode_png_pixels(
    pixels: Uint8Array,
    width: number,
    height: number,
  ): Uint8Array;

  /**
   * Stateless: PNG at `quality` (0..100). 100 is lossless; below it the colors
   * are reduced (256 at 75+, halving every 25 points, floor 32) and the
   * smaller of the reduced and lossless encodes is returned.
   */
  export function encode_png_pixels_quality(
    pixels: Uint8Array,
    width: number,
    height: number,
    quality: number,
  ): Uint8Array;

  /**
   * Return value of `decode_png_to_rgba`: decoded pixels + dimensions out of
   * one wasm-bindgen call. Call `.free()` once you've read the fields you
   * need — it holds a boxed allocation on the wasm heap.
   */
  export class DecodedPng {
    private constructor();
    free(): void;
    width: number;
    height: number;
    rgba: Uint8Array;
  }

  /**
   * Pixels + the dimensions that describe them, out of one wasm-bindgen call.
   * Returned by `capture_composite()` and `capture_thumbnail()`.
   *
   * Read each field ONCE and then `.free()`. Every access to `.rgba` clones
   * the whole buffer out of wasm memory (~10 MB for a 3072×864 composite),
   * and the object holds a boxed allocation on the wasm heap until freed.
   * `layered/bridge.ts`'s `decodePng` shows the shape: destructure, free, return.
   */
  export class RgbaCapture {
    private constructor();
    free(): void;
    width: number;
    height: number;
    rgba: Uint8Array;
  }

  /**
   * The ten values `useEngineCore`'s `syncState` publishes to React, out of
   * one wasm-bindgen call. Returned by `capture_ui_state()`.
   *
   * Was eleven until v7.96, when `has_transparency` was removed — it was the
   * entire cost of this call (a full document composite) and nothing consumed
   * it. `has_transparency()` is still available as a method for a caller that
   * genuinely wants it.
   *
   * No pixels — that is the difference from `capture_state()`, which carries
   * every undo/redo snapshot PNG. One is what gets DRAWN, the other is what
   * gets SAVED. `history_labels` and `layers_json` arrive RAW because the JS
   * owns both formats; parse them the same way `syncState` always has.
   *
   * Read each field once and `.free()` when done.
   */
  /**
   * The size an export will produce, with no pixels attached. Returned by
   * `export_dims_excluding_background()`.
   *
   * Both fields are plain numbers, so unlike `RgbaCapture` reading them copies
   * nothing out of wasm memory. Still `.free()` it — it is a boxed allocation
   * on the wasm heap like every other wasm-bindgen struct.
   */
  export class ExportDims {
    private constructor();
    free(): void;
    width: number;
    height: number;
  }

  /**
   * The layer stack and the canvas it sits on, with NO pixels touched.
   * Returned by `capture_layer_stack()`.
   *
   * Every field except `layer_count` is also on `UiStateCapture`. The original
   * reason to prefer this one — that `UiStateCapture.has_transparency`
   * composited the whole document — went away in v7.96 when that field was
   * removed for having no consumer. What is left is that `capture_ui_state`
   * builds `history_labels` over the whole undo stack, which an export has no
   * use for, and that the export path should not be shaped by the render
   * capture. See `LayerStackCapture` in src/capture.rs for the full note.
   *
   * `layer_count` always equals `JSON.parse(layers_json).length`.
   * Read each field once and `.free()` when done.
   */
  export class LayerStackCapture {
    private constructor();
    free(): void;
    width: number;
    height: number;
    layer_count: number;
    active_layer_id: number;
    layers_json: string;
  }

  /**
   * The pen path under a canvas point, hit-test and lookup in one call.
   * Returned by `capture_pen_hit()`.
   *
   * `id` is -1 for "no pen path here" — the same sentinel
   * `shape_annotation_at` uses — and covers BOTH "nothing is there" and "the
   * topmost shape there is not a pen path". `points` is the flat control
   * sequence `[x0,y0,x1,y1,…]`, empty on a miss.
   *
   * Tens of floats, not megabytes, so there is no read-once discipline here
   * beyond the usual `.free()`.
   */
  export class PenHit {
    private constructor();
    free(): void;
    id: number;
    points: Float64Array;
  }

  export class UiStateCapture {
    private constructor();
    free(): void;
    has_source: boolean;
    undo_count: number;
    redo_count: number;
    history_labels: string;
    zoom: number;
    width: number;
    height: number;
    layers_json: string;
    active_layer_id: number;
    export_quality: number;
    /** Beta history forks branch list (ADR-086); `"[]"` when none. */
    branches_json: string;
    /** `history_node()`: identity of the live history state. */
    history_node: number;
    /** `edit_revision()`: moves on every history change, never back. */
    edit_revision: number;
  }

  /**
   * Stateless: decode PNG bytes back into straight (non-premultiplied)
   * RGBA8 pixels, normalizing any source color type (RGB, RGBA, indexed,
   * grayscale…) to the same convention `encode_png_pixels`/`get_layer_png`
   * write on the way out. The inverse of `encode_png_pixels`. Throws (a
   * JS-catchable exception, not a WASM trap) on corrupt/non-PNG input.
   */
  export function decode_png_to_rgba(png: Uint8Array): DecodedPng;

  /**
   * Parse a CSS-ish color string into RGBA bytes.
   * Accepts: #rgb, #rgba, #rrggbb, #rrggbbaa, rgb(...), rgba(...).
   * Returns a 4-byte Uint8Array [r, g, b, a] on success, or an empty
   * Uint8Array on parse failure.
   */
  export function parse_color(input: string): Uint8Array;

  /**
   * Grid-overlay line geometry. Returns a flat list of segments
   * `[x1, y1, x2, y2, …]` in image-space px. `kind`: 0 = square (param_a =
   * spacing px), 1 = golden ratio, 2 = columns×rows (param_a = cols, param_b =
   * rows). The "Rulers & Grids" single source of grid-layout math.
   */
  export function grid_lines(
    width: number,
    height: number,
    kind: number,
    param_a: number,
    param_b: number,
  ): Float32Array;

  /**
   * Compute the largest centered rectangle with the given aspect ratio
   * that fits inside an `image_w` × `image_h` image. Returns `[x, y, w, h]`
   * as a Uint32Array, or `undefined` if any input is 0.
   */
  export function compute_aspect_crop(
    image_w: number,
    image_h: number,
    ratio_w: number,
    ratio_h: number,
  ): Uint32Array | undefined;

  /**
   * Snap a free drag to a locked aspect ratio. Anchored at (start_x, start_y),
   * extends toward (end_x, end_y), scaled so width/height match ratio_w/ratio_h,
   * clipped to image bounds. Returns `[x, y, w, h]` as a Uint32Array, or
   * `undefined` on invalid input.
   */
  export function constrain_crop_to_ratio(
    start_x: number,
    start_y: number,
    end_x: number,
    end_y: number,
    ratio_w: number,
    ratio_h: number,
    image_w: number,
    image_h: number,
  ): Uint32Array | undefined;

  export class ImageHorseTool {
    constructor(width: number, height: number);
    free(): void;
    load_image(pixels: Uint8Array): void;
    load_image_artboard(
      pixels: Uint8Array,
      img_w: number,
      img_h: number,
      pad: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
    ): void;
    set_source(x: number, y: number): void;
    has_source(): boolean;
    set_brush_size(size: number): void;
    set_hardness(h: number): void;
    set_opacity(o: number): void;
    set_spacing(s: number): void;
    set_zoom(z: number): void;
    get_zoom(): number;
    adjust_zoom(delta: number): void;
    /** `stab` is the stroke-stabilizer level ("off"|"low"|"med"|"high") —
     *  the same leash the paint and blur engines use. */
    begin_stroke(dest_x: number, dest_y: number, stab: string): void;
    /** False when the cursor is still inside the stabilizer's leash and
     *  nothing was stamped, so the coalescer can skip its flush. */
    continue_stroke(dest_x: number, dest_y: number): boolean;
    /** `raw_x`/`raw_y` are the TRUE cursor at mouse-up, so the leash can catch
     *  up before the stroke closes. Passing the stabilized tip instead makes
     *  the catch-up a no-op and silently drops the stroke's tail. */
    end_stroke(raw_x: number, raw_y: number): void;
    set_max_history(n: number): void;
    undo(): boolean;
    redo(): boolean;
    undo_count(): number;
    redo_count(): number;
    history_labels(): string;
    jump_to_history(index: number): boolean;
    delete_history_entry(index: number): boolean;
    clear_history(): void;
    /** Beta history forks (ADR-086). Default OFF = redo is cleared by an
     *  edit after undo, as always. ON keeps that tail as a branch. Turning it
     *  off forgets every held branch. */
    set_history_forks(on: boolean): void;
    history_forks(): boolean;
    history_branch_count(): number;
    /** Identity of the live history state: the same number however often
     *  undo/redo leave and return to it, a new one for every new edit. Only
     *  comparable within one load of the document. */
    history_node(): number;
    /** Every history state by `history_node`, with each step's label:
     *  `{"undo":[[1,"Crop"]],"now":2,"redo":[[3,"Blur"]],"branches":0}`. */
    history_timeline_json(): string;
    /** Moves on every history change (edit, undo, redo, branch, joined
     *  step) and never back; runtime only. The autosave's dirty mark. Only
     *  comparable within one load of the document. */
    edit_revision(): number;
    /** Newest first: `[{"id":3,"label":"Crop","steps":4,"bytes":50331648,
     *  "nested":false}]`. Also on `capture_ui_state()` as `branches_json`,
     *  which is what the panel reads. */
    history_branches_json(): string;
    /** How many of the oldest undo steps `restore_history_branch(id)` would
     *  drop for good (no room in the undo budget). 0 = none. Read-only. */
    history_branch_drops(id: number): number;
    /** Travel to a branch's tip; the timeline left becomes a branch. `false`
     *  = the branch is gone and nothing moved. */
    restore_history_branch(id: number): boolean;
    /** Forget one branch. `false` = it was already gone. */
    delete_history_branch(id: number): boolean;
    get_image_data(): Uint8Array;
    /** Composite cropped to content with the artboard's backing "Background"
     *  layer left out. Dimensions: export_width/height_excluding_background. */
    get_image_data_excluding_background(): Uint8Array;
    export_width_excluding_background(): number;
    export_height_excluding_background(): number;
    /** Returns true if any pixel in the loaded image has alpha < 255.
     *
     *  ⚠️ EXPENSIVE — it composites the entire document into a fresh RGBA
     *  buffer before scanning, so `.any()`'s early exit saves nothing (~30 ms
     *  on a 1385x2068 document). It was removed from `capture_ui_state()` in
     *  v7.96 precisely because `syncState` paid that on every mutation for a
     *  value nothing read. Call it deliberately, not on a hot or per-sync path;
     *  if a consumer ever needs it cheap, that is the point to design a cached
     *  flag with real invalidation. */
    has_transparency(): boolean;
    export_png(): Uint8Array;
    /** ADR-024 Stage 3.5 — everything the save path reads, in ONE call.
     *
     *  Exists so the save capture cannot be interleaved. The 18 separate reads
     *  it replaces had no `await` between them and `useEditPersistence.ts` says
     *  that is load-bearing: a capture that yields lets a photo switch land
     *  midway, and the second half of the archive would describe the incoming
     *  photo while being stored under the outgoing photo's key.
     *
     *  Returns a TRANSPORT frame (magic "IHCS"), not the persisted archive —
     *  `encodeArchive` still owns the bytes on disk. See src/capture.rs. */
    capture_state(): Uint8Array;
    /** `capture_state()` without the undo steps, its changed pixels stored
     *  uncompressed: the quick save between two full ones (ADR-129). */
    capture_live(): Uint8Array;
    /** The composite and its dimensions, atomically — the one-call form of
     *  `get_image_data()` + `width()` + `height()`. Prefer it wherever the
     *  pixels are encoded or scaled AT those dimensions: read separately,
     *  behind the worker, a resize can land between them and pair one state's
     *  pixels with another state's size. Free it when done. */
    /** The eleven values React renders from, atomically — the one-call form of
     *  the reads `syncState` used to make. Split behind the worker, React would
     *  render a snapshot that never existed (a width from before a resize
     *  beside an undo count from after). NOT `capture_state()`: that one is
     *  what gets saved, this is what gets drawn. Free it when done. */
    capture_ui_state(): UiStateCapture;
    /** The pen path under a canvas point, atomically — the one-call form of
     *  `shape_annotation_at(x, y)` + `get_shape_annotations()`. HIT-TEST THEN
     *  LOOK UP: an id is only meaningful against the list it was drawn from,
     *  and behind the worker a shape deleted between the two reads makes the
     *  lookup miss and the click do nothing, silently. `id` is -1 for both
     *  "nothing there" and "the topmost shape there is not a pen path" —
     *  TOPMOST-THEN-CHECK, so a rectangle over a path still means no path.
     *  Free it when done. */
    capture_pen_hit(x: number, y: number): PenHit;
    /** The layer stack and its canvas, atomically and WITHOUT compositing —
     *  the one-call form of `layer_count()` + `width()` + `height()` +
     *  `active_layer_id()` + `get_layers()`. Both captures are cheap since
     *  v7.96; prefer this one where the undo-history label string is not
     *  wanted. Free it when done. */
    capture_layer_stack(): LayerStackCapture;
    capture_composite(): RgbaCapture;
    /** The background-excluded composite and its CROPPED dimensions, atomically
     *  — the one-call form of `get_image_data_excluding_background()` +
     *  `export_width_excluding_background()` + `export_height_excluding_background()`.
     *  Prefer it everywhere: those three getters each recompute the whole
     *  composite + tight-bbox + crop internally, so the split form does the
     *  work three times, and the crop is content-dependent so the three reads
     *  can disagree. Free it when done. */
    capture_composite_excluding_background(): RgbaCapture;
    /** The size an export will produce, WITHOUT producing it — the one-call
     *  form of `export_width_excluding_background()` +
     *  `export_height_excluding_background()`, each of which composites the
     *  whole document internally. Use this for anything that only needs the
     *  numbers (a caption, a label); do NOT reach for
     *  `capture_composite_excluding_background()` there, because reading its
     *  `.rgba` copies ~11 MB you would immediately discard. Free it when done. */
    export_dims_excluding_background(): ExportDims;
    width(): number;
    height(): number;
    data_ptr(): number;
    data_len(): number;
    /** The scaled thumbnail and its dimensions, atomically — the one-call form
     *  of `thumbnail_width(n)` + `thumbnail_height(n)` + `thumbnail_data(n)`.
     *  `codec::thumbnail_data` computes all three together anyway; the split
     *  wrappers threw two away at the boundary. Free it when done. */
    capture_thumbnail(max_px: number): RgbaCapture;
    thumbnail_width(max_px: number): number;
    thumbnail_height(max_px: number): number;
    thumbnail_data(max_px: number): Uint8Array;
    copy_region(x: number, y: number, w: number, h: number): Uint8Array;
    /** Copy a region out of the VISIBLE COMPOSITE rather than the active
     *  layer. `include_background` mirrors the `exportCanvasBackground`
     *  preference. Not tight-cropped — the rect is in document coordinates. */
    copy_region_composited(
      x: number,
      y: number,
      w: number,
      h: number,
      include_background: boolean,
    ): Uint8Array;
    flip_horizontal(): void;
    flip_vertical(): void;
    rotate_90_cw(): void;
    rotate_90_ccw(): void;
    crop(x: number, y: number, w: number, h: number): void;
    resize(new_w: number, new_h: number): void;
    /**
     * Resize with a selectable resampling filter.
     * 0 = nearest, 1 = bilinear, 2 = catmull-rom, 3 = lanczos3.
     */
    resize_with_filter(new_w: number, new_h: number, filter: number): void;
    /**
     * Photoshop-style **Canvas Size** — change the document to new_w × new_h
     * WITHOUT resampling any layer (re-blits each layer's native pixels at the
     * anchor; crops where smaller, transparent pad where larger). `anchor` is a
     * 0..=8 nine-grid (4 = center, the UI default). The bottom Background layer
     * of a multi-layer doc is refilled with bg_* (bg_a = 0 ⇒ transparent ⇒
     * checkerboard). Pushes one "Canvas Size" history step.
     */
    resize_canvas(
      new_w: number,
      new_h: number,
      anchor: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
    ): void;
    /**
     * Normalize the doc to an artboard: photo at native size, centered, with a
     * uniform `pad`-px border filled with bg_* (bg_a = 0 ⇒ transparent ⇒
     * checkerboard). ABSOLUTE and IDEMPOTENT — always yields exactly
     * photoW + 2*pad × photoH + 2*pad regardless of the current size, so a
     * "jumbo" doc snaps back to photo + border and repeated calls don't
     * accumulate. Grows a Background layer if the doc has none (artboard-on
     * always ends as Background + Photo). Pushes one "Canvas Border" step.
     */
    set_artboard_border(
      pad: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
    ): void;
    /** History marker for a quality/format-only re-encode (pixels unchanged). */
    /** Record a quality-only Apply, capturing the quality it applied.
     *  ADR-031 — snaps first so the step carries the OUTGOING quality. */
    push_compress_marker(quality: number): void;
    /** Export quality, 1..=100. Engine-owned; React reads this rather than
     *  keeping its own copy (ADR-031). */
    export_quality(): number;
    /** Set export quality WITHOUT a history step — for the live slider drag. */
    set_export_quality(quality: number): void;
    /** Commit a quality change as its OWN undo step, without applying
     *  compression. Fired on slider release, so one drag is one step. Records
     *  nothing when the value did not move (ADR-031). */
    commit_export_quality(quality: number): void;
    adjust_brightness(delta: number): void;
    adjust_contrast(factor: number): void;
    /** 0 = grayscale, 1 = unchanged, >1 = more saturated (grayscale-lerp
     *  against the pixel's own luminance, like CSS `filter: saturate()`). */
    adjust_saturation(factor: number): void;
    /** Lifts (brightens) shadows, luminance-masked to peak in dark tones. */
    adjust_shadows(amount: number): void;
    /** Recovers (darkens) blown highlights, luminance-masked to peak in bright tones. */
    adjust_highlights(amount: number): void;
    /** Unsharp-mask sharpen over the whole active layer. 0 = no sharpening. */
    adjust_sharpen(amount: number): void;
    /** Open a live tonal preview on the active layer (one copy of its pixels).
     *  ONE slot, shared by Levels and color presets — `false` if one is
     *  already open. See src/tonal_preview.rs. */
    tonal_preview_begin(): boolean;
    /** Whether a tonal preview is open. */
    tonal_preview_active(): boolean;
    /** Recompute the preview from the copy — black/white 0..=255, gamma > 0.
     *  Never an undo step. `false` means there is no live preview (it was
     *  dropped because history moved), so begin again. */
    /** Adjustments preview from the untouched copy (src/adjust.rs). */
    adjust_preview_set(
      brightness: number,
      contrast: number,
      saturation: number,
      shadows: number,
      highlights: number,
      sharpen: number,
      blur: number,
    ): boolean;
    /** Save the settings as ONE undo step and KEEP the session (src/adjust.rs). */
    adjust_commit(
      brightness: number,
      contrast: number,
      saturation: number,
      shadows: number,
      highlights: number,
      sharpen: number,
      blur: number,
    ): boolean;
    /** Enhance › Adjustments › Auto (src/auto_tone.rs): `[brightness,
     *  contrast, shadows, highlights]` in the panel's units, read from the
     *  histogram of the session's untouched copy (or the active layer).
     *  Computes only: no pixels move, nothing is recorded. Empty without a layer. */
    auto_tone(): Float64Array;
    /** End the preview and bake as ONE undo step ("Adjustments"). */
    adjust_apply(
      brightness: number,
      contrast: number,
      saturation: number,
      shadows: number,
      highlights: number,
      sharpen: number,
      blur: number,
    ): boolean;
    levels_preview_set(black: number, white: number, gamma: number): boolean;
    /** Close the preview and put the copy back. `true` when pixels changed. */
    tonal_preview_cancel(): boolean;
    /** Commit Levels as ONE undo step and ONE recorded `Op::Levels`. The
     *  identity (0, 255, 1) changes nothing. `true` when pixels changed. */
    levels_apply(black: number, white: number, gamma: number): boolean;
    /** Preview a color preset from the copy. Never an undo step. `false`
     *  means there is no live preview, so begin again. Units differ per
     *  component: brightness -1..1, contrast/saturation are factors (1 =
     *  as-is), shadows/highlights are ABSOLUTE 8-bit (-255..255). */
    preset_preview_set(
      brightness: number,
      contrast: number,
      saturation: number,
      shadows: number,
      highlights: number,
    ): boolean;
    /** Commit a color preset as ONE undo step (the old Quick Adjust grid
     *  cost two). An all-identity preset changes nothing and costs none.
     *  `true` when pixels changed. See src/presets.rs. */
    preset_apply(
      brightness: number,
      contrast: number,
      saturation: number,
      shadows: number,
      highlights: number,
    ): boolean;
    blur_region(
      cx: number,
      cy: number,
      brush_radius: number,
      intensity: number,
    ): void;
    begin_blur_stroke(): void;
    /** Blur the whole image, snapshot included — geometry computed engine-side
     *  so the caller never measures width/height and hands them back. */
    blur_whole_image(intensity: number): void;
    /** ACTIVE LAYER's raw RGBA — for the GPU blur hand-off (ADR-030). NOT the
     *  composite: `get_image_data()` includes the artboard and annotations, and
     *  storing that back as the layer bakes them into the photo. */
    /** The engine's Gaussian kernel for `radius`. A method as well as the free
     *  `gaussian_kernel` so the WORKER path can reach it — the main thread holds
     *  only this proxy, and using the free function there would initialize a
     *  second wasm instance for 61 floats. */
    gaussian_kernel(radius: number): Float32Array;
    active_layer_rgba(): Uint8Array;
    /** Write a GPU-blurred buffer back into the ACTIVE layer, one snapshot,
     *  same as `blur_whole_image`. Returns false and writes NOTHING on a length
     *  mismatch (a resize landing between the read and the write) — the caller
     *  falls back to the CPU path rather than painting a mis-sized buffer. */
    apply_blurred_layer_rgba(pixels: Uint8Array): boolean;
    /** Pixelate (mosaic) a circular brush region into block_size px squares. */
    pixelate_region(
      cx: number,
      cy: number,
      brush_radius: number,
      block_size: number,
    ): void;
    begin_pixelate_stroke(): void;
    /** Paint an opaque solid color over a circular brush region (redaction). */
    redact_region(
      cx: number,
      cy: number,
      brush_radius: number,
      r: number,
      g: number,
      b: number,
    ): void;
    begin_redact_stroke(): void;
    draw_arrow(
      from_x: number,
      from_y: number,
      to_x: number,
      to_y: number,
      color_hex: string,
      stroke_width: number,
      style: number,
    ): void;
    draw_shape(
      from_x: number,
      from_y: number,
      to_x: number,
      to_y: number,
      shape: number,
      color_hex: string,
      stroke_width: number,
    ): void;
    stamp_pixels(
      pixels: Uint8Array,
      src_w: number,
      src_h: number,
      dest_x: number,
      dest_y: number,
    ): void;
    /** Render text with the embedded Liberation Sans font and composite onto the
     *  buffer. `dest_x/dest_y` is the top-left of the TEXT itself — a background
     *  box (kind 1) grows outward from it by `bg_padding`, text position never
     *  shifts. `background_kind`: 0 = none, 1 = solid rect. No bubble (kind 2) —
     *  batch text is a one-shot bake with no live overlay for a tail control. */
    commit_text(
      text: string,
      font_size: number,
      r: number,
      g: number,
      b: number,
      bold: boolean,
      dest_x: number,
      dest_y: number,
      angle_deg: number,
      background_kind: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      font_id: string,
      /** The text color's alpha 0-255, applied once to the glyphs (v18,
       *  ADR-114). Omitted = opaque. */
      a?: number,
    ): void;
    /** Returns [width, height] in pixels for the given text, without committing. */
    measure_text(
      text: string,
      font_size: number,
      bold: boolean,
      font_id: string,
    ): Uint32Array;
    /** Snapshot the layer (history `label`) + prime the per-stroke coverage
     *  buffer. Called internally by paint_down / erase_down. */
    paint_begin(label: string): void;
    paint_dab(
      cx: number,
      cy: number,
      radius: number,
      r: number,
      g: number,
      b: number,
      opacity: number,
    ): void;
    paint_stroke_to(
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      radius: number,
      r: number,
      g: number,
      b: number,
      opacity: number,
    ): void;
    /** Begin a stabilized ("lazy mouse") stroke, anchoring the tip. */
    paint_stab_begin(x: number, y: number): void;
    /** Advance the stabilized tip toward the cursor; paints + returns true if it cleared the leash. */
    paint_stab_to(
      raw_x: number, raw_y: number, leash: number,
      radius: number, r: number, g: number, b: number, opacity: number,
    ): boolean;
    /** Catch up to the real cursor on stroke end and clear the stabilizer. */
    paint_stab_flush(
      raw_x: number, raw_y: number,
      radius: number, r: number, g: number, b: number, opacity: number,
    ): boolean;
    /** High-level brush driver — JS forwards pointer coords; hex parse, edge
     *  hardness (0..1), stabilizer leash, stroke state, and per-stroke opacity
     *  all live in Rust. */
    paint_down(
      x: number, y: number, size: number,
      color: string, opacity: number, hardness: number, stab: string,
    ): void;
    /** Continue the active stroke; returns true if it painted (→ flush). */
    paint_move(x: number, y: number): boolean;
    /** End the active stroke (stabilizer catch-up) + free buffers; true if painted. */
    paint_up(): boolean;
    /** Eraser driver — mirror of paint_down sharing the dab/coverage/stabilizer
     *  engine, but clears the active layer's alpha instead of laying down color
     *  (no color arg; hardness is 0..1). */
    erase_down(
      x: number, y: number, size: number,
      opacity: number, hardness: number, stab: string,
    ): void;
    /** Continue the active eraser stroke; true if it scrubbed pixels (→ flush). */
    erase_move(x: number, y: number): boolean;
    /** End the active eraser stroke + free buffers; true if it scrubbed. */
    erase_up(): boolean;
    /** Effects-brush driver (blur / pixelate / redaction) — mirrors the paint
     *  driver; mode branch, hex parse, and stroke interpolation live in Rust.
     *  `mode` is "blur" | "pixelate" | "solid". */
    effect_down(
      x: number, y: number, size: number,
      mode: string, intensity: number, pixel_size: number, color: string,
      /** Stroke-stabilizer level: "off" | "low" | "med" | "high". The same
       *  leash the paint brush uses — `src/stabilizer.rs`. */
      stab: string,
    ): void;
    /** False when the cursor is still inside the stabilizer's leash and
     *  nothing was stamped — the shared stroke coalescer skips its flush on
     *  false, so a leashed move costs zero recomposites. */
    effect_move(x: number, y: number): boolean;
    effect_up(): void;

    // Color picker helpers (Rust pixel sampling)
    get_pixel(x: number, y: number): Uint8Array;
    get_pixel_region(cx: number, cy: number, radius: number): Uint8Array;

    // ── Text annotations (live overlay, re-editable until flattened) ──
    add_text_annotation(
      text: string,
      font_size: number,
      r: number,
      g: number,
      b: number,
      bold: boolean,
      x: number,
      y: number,
      rotation_deg: number,
      background_kind: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      bg_tail: number,
      font_id: string,
    ): number;
    update_text_annotation(
      id: number,
      text: string,
      font_size: number,
      r: number,
      g: number,
      b: number,
      bold: boolean,
      x: number,
      y: number,
      rotation_deg: number,
      background_kind: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      bg_tail: number,
    ): boolean;
    remove_text_annotation(id: number): boolean;
    text_annotation_at(x: number, y: number): number;
    text_annotation_count(): number;
    /** [dx, dy] where the first line's glyph ink begins inside the
     *  annotation tile — the overlay↔engine anchor mapping for bg-kind 0. */
    text_ink_offset(
      text: string,
      font_size: number,
      bold: boolean,
      font_id: string,
    ): Int32Array;
    /** `text_ink_offset` extended to every background kind: [dx, dy] of the
     *  first line's ink inside the FULL tile (bubble tail margin +
     *  bg_padding included; no-shadow geometry). The overlay↔engine anchor
     *  mapping for ALL kinds: commit stores (x,y) = overlay ink − this,
     *  re-edit applies the exact inverse. */
    text_ink_offset_bg(
      text: string,
      font_size: number,
      bold: boolean,
      background_kind: number,
      bg_padding: number,
      font_id: string,
    ): Int32Array;
    get_text_annotations(): string;
    /** Duplicate a text annotation, offset by (dx, dy). Returns the NEW id,
     *  or -1 when `id` matches nothing (sentinel, not null — the same shape
     *  `text_annotation_at` uses).
     *
     *  Clones the struct engine-side rather than re-adding from fields, so a
     *  field added to TextAnnotation later cannot be silently dropped by this
     *  path — pinned by tests/duplicate_annotation.rs. Pushes one
     *  "Duplicate Text" history entry. */
    duplicate_text_annotation(id: number, dx: number, dy: number): number;
    /** Returns whether anything was flattened (ADR-024 Stage 2 — the
     *  verdict comes from the call that does the work, so no caller has to
     *  read state first). Reports the ACTIVE layer, text AND shapes. */
    flatten_text_annotations(): boolean;

    // History snapshot serialization (for JS-side persistence)
    undo_snapshot_count(): number;
    redo_snapshot_count(): number;
    get_undo_snapshot_png(index: number): Uint8Array;
    get_undo_snapshot_label(index: number): string;
    get_redo_snapshot_png(index: number): Uint8Array;
    get_redo_snapshot_label(index: number): string;
    /** Per-snapshot annotation list as JSON (same shape as get_text_annotations). */
    get_undo_snapshot_annotations(index: number): string;
    get_redo_snapshot_annotations(index: number): string;
    inject_undo_snapshot(data: Uint8Array, w: number, h: number, label: string): void;
    inject_redo_snapshot(data: Uint8Array, w: number, h: number, label: string): void;
    /** Where the next `restore_text_annotation` calls put their text: 0 = the
     *  active layer (default), 1 = undo snapshot `index`, 2 = redo snapshot
     *  `index`. Reset to the layer by `begin_layer_restore`. Replaced
     *  `push_annotation_to_undo_snapshot` / `_redo_snapshot`, which dropped
     *  the box, the quad, the shadow and the outline (33a). */
    set_text_restore_target(stack: number, index: number): void;
    /** ADR-112: move the LIVE document into history as a step (1 = undo top,
     *  2 = redo top), keeping its layers, shapes and text ids. The v7 restore
     *  builds each saved step live, then stashes it here, oldest first. The
     *  undo stack is trimmed to the budget after. 3 (ADR-113) = the next step
     *  of a saved Time Machine branch, held for `add_restored_history_branch`;
     *  false while history forks are off. False for any other stack. */
    stash_live_as_snapshot(stack: number, label: string): boolean;
    /** ADR-113 §2: a saved branch, from the steps stashed with stack 3 since
     *  the last call, hanging at the record's fork position (`fork_kind` 0
     *  undo step, 1 redo step, 2 the live document, 3 a step counted through
     *  the record's branches). False when no steps were stashed for it. */
    add_restored_history_branch(label: string, fork_kind: number, fork_index: number): boolean;
    /** ADR-113 §2: anchor the restored branches to the states their fork
     *  positions held, drop any whose fork wasn't restored (trimmed, or a
     *  record older than the log), apply the budget. Returns how many
     *  branches are held. Once, after the live document is built. */
    finish_history_branch_restore(): number;
    /** ADR-113 §2: a saved branch that won't rebuild. Drops every branch
     *  read so far and the steps of the one being read, so the open goes on
     *  with the record's steps and live document and no branches. */
    abandon_history_branch_restore(): void;
    /** ADR-113 §3, the op-log resume: move the log's live document aside so
     *  the saved record's steps and branches can be built over it. True only
     *  when the record matches the log (forks on, live log, no history yet,
     *  `canvas_png` the log's composite pixel for pixel, no more steps than
     *  the log has gestures each side of its cursor); false changes nothing. */
    begin_log_history_restore(canvas_png: Uint8Array, undo_steps: number, redo_steps: number): boolean;
    /** Put the live document `begin_log_history_restore` moved aside back.
     *  False when nothing was moved. `finish_history_branch_restore` calls it
     *  first, so a finish never loses the live document. */
    end_log_history_restore(): boolean;
    /** ADR-112: the next `restore_text_annotation` uses `id` (one-shot), so a
     *  v7 restore keeps each text's saved id. 0 clears it. */
    set_text_restore_id(id: number): void;

    // Item 9: Crop preview in WASM
    // Uncomment after adding the Rust implementations

    // Live text annotations (non-destructive overlay layer)
    text_annotation_count(): number;
    text_ink_offset(
      text: string,
      font_size: number,
      bold: boolean,
      font_id: string,
    ): Int32Array;
    text_ink_offset_bg(
      text: string,
      font_size: number,
      bold: boolean,
      background_kind: number,
      bg_padding: number,
      font_id: string,
    ): Int32Array;
    add_text_annotation(
      text: string,
      font_size: number,
      r: number,
      g: number,
      b: number,
      bold: boolean,
      x: number,
      y: number,
      rotation_deg: number,
      background_kind: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      bg_tail: number,
      font_id: string,
    ): number;
    update_text_annotation(
      id: number,
      text: string,
      font_size: number,
      r: number,
      g: number,
      b: number,
      bold: boolean,
      x: number,
      y: number,
      rotation_deg: number,
      background_kind: number,
      bg_r: number,
      bg_g: number,
      bg_b: number,
      bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      bg_tail: number,
    ): boolean;
    /** Set/clear the soft drop shadow on a text annotation; rebuilds its tile.
     *  on_box/on_text choose the silhouette; shared color/alpha/offset/blur. */
    /** Set a text annotation's reflow width in px (0 = don't wrap) and rebuild
     *  its tile. Returns false if `id` isn't on the active layer. v8.40.
     *
     *  ⚠️ Hand-synced shadow of the wasm-bindgen signature — this file
     *  ambiently SHADOWS pkg's generated types, so a drift here type-checks
     *  and dies at runtime. */
    set_text_wrap_width(id: number, wrap_width: number): boolean;
    /** Set a text annotation's BOX HEIGHT in px (0 = size the box to the text)
     *  and rebuild its tile. Returns false if `id` isn't on the active layer.
     *  The vertical twin of `set_text_wrap_width`. v8.41.
     *
     *  ⚠️ Same hand-sync warning as above — this file ambiently SHADOWS pkg's
     *  generated types, so a drift here type-checks and dies at runtime. */
    set_text_box_height(id: number, box_height: number): boolean;
    /** Set a text annotation's TYPEFACE and rebuild its tile. `""` restores the
     *  embedded Liberation Sans. Returns false if `id` isn't on the active
     *  layer. v8.76.
     *
     *  The face is NOT validated: an id this binary has no bytes for renders
     *  in the fallback but is STILL STORED, so the same document comes back
     *  correct once `ensureEngineFonts` has registered it. Check `has_font`
     *  before OFFERING a face, not before setting one.
     *
     *  ⚠️ Same hand-sync warning as above — this file ambiently SHADOWS pkg's
     *  generated types, so a drift here type-checks and dies at runtime. */
    set_text_font(id: number, font_id: string): boolean;
    /** Hand the engine a TTF/OTF face to rasterise with, under `font_id`.
     *  Throws (a string) on anything `ab_glyph` cannot read — a truncated
     *  download, a WOFF2 file, a hostile file. Idempotent: re-registering an
     *  id already present succeeds and changes nothing, which is what keeps
     *  `textMetricsCache` sound. v8.76. */
    register_font(font_id: string, bold: boolean, bytes: Uint8Array): void;
    /** Whether `font_id` at `bold` will actually be used rather than silently
     *  falling back to the embedded Liberation Sans. v8.76. */
    has_font(font_id: string, bold: boolean): boolean;
    /** CSS px of em per px of the engine's font size for a face and weight:
     *  `units_per_em / (ascent - descent)`, read off the rasterizer's own
     *  scale (`fonts::em_ratio`). The text preview's `font-size` is the
     *  tool's size times this (ADR-106). Reads no engine state. */
    text_em_ratio(font_id: string, bold: boolean): number;
    /** Set a text annotation's projective corner quad and rebuild its tile
     *  through it. `quad` is 8 floats, `[x0,y0,…,x3,y3]`, NORMALIZED 0..1
     *  across the tile, in TL/TR/BR/BL order. Returns false for a wrong-length
     *  quad or an id that isn't on the active layer. v8.42.
     *
     *  Normalized, not pixels — that is what keeps the warp attached to the
     *  text through an edit. See `perspective::warp_normalised` in the crate.
     *
     *  ⚠️ Same hand-sync warning as above — this file ambiently SHADOWS pkg's
     *  generated types, so a drift here type-checks and dies at runtime. */
    set_text_perspective(id: number, quad: Float32Array): boolean;
    /** A text annotation's current corner quad, flat (8 floats). EMPTY when the
     *  id isn't on the active layer — an empty result and an identity quad are
     *  different answers, so callers check `length`. v8.42.
     *
     *  ⚠️ Same hand-sync warning as above. */
    text_perspective_of(id: number): Float32Array;
    /** Perspective tool, DESTRUCTIVE half — lift the pixels in `(x,y,w,h)` off
     *  the active layer and resample them into `quad` (8 floats, ABSOLUTE
     *  canvas coords, TL/TR/BR/BL). Pushes one "Perspective" history step and
     *  records one op. Returns false, having changed nothing, for a degenerate
     *  or self-crossing quad. v8.42.
     *
     *  ⚠️ Same hand-sync warning as above. */
    perspective_warp_region(
      x: number,
      y: number,
      w: number,
      h: number,
      quad: Float32Array,
    ): boolean;
    /** Set a SHAPE's projective corner quad. `quad` is 8 floats,
     *  `[x0,y0,…,x3,y3]`, NORMALIZED 0..1 across the shape's own BBOX
     *  (`min(x0,x1), min(y0,y1)` → the opposite corner), in TL/TR/BR/BL order.
     *  Returns false for a wrong-length quad or an id that isn't on the active
     *  layer. Pushes one "Perspective" history step. v8.76.
     *
     *  The square/circle twin of `set_text_perspective`, and non-destructive in
     *  the same way: nothing is rasterised: the quad is stored on the
     *  annotation and applied at render time, so the shape stays a shape and
     *  can be recolored, moved, resized and re-warped afterwards.
     *
     *  ⚠️ The BASIS IS THE BBOX, mirrored in `lib/perspectiveTarget.ts`
     *  (`basisOfShape`) and `src/annotations.rs` (`shape_basis_rect`). The two
     *  must agree to the pixel or a committed warp lands somewhere other than
     *  where it was dragged.
     *
     *  ⚠️ Same hand-sync warning as above. */
    set_shape_perspective(id: number, quad: Float32Array): boolean;
    /** A shape's current corner quad, flat (8 floats). EMPTY when the id isn't
     *  on the active layer — an empty result and an identity quad are different
     *  answers, so callers check `length`. v8.76.
     *
     *  ⚠️ Same hand-sync warning as above. */
    shape_perspective_of(id: number): Float32Array;
    set_text_shadow(
      id: number,
      on_box: boolean,
      on_text: boolean,
      color_hex: string,
      alpha: number,
      dx: number,
      dy: number,
      blur: number,
    ): boolean;
    /** Outline the text's glyphs: `width` px (0 = none, clamped to 20) in
     *  `color_hex` at `alpha` (0-255). No-op — and no history step — when
     *  nothing visible changes, so commitText calls it on every commit. */
    set_text_stroke(id: number, width: number, color_hex: string, alpha: number): boolean;
    /** Where the text sits in its box: a 3×3 cell, `row * 3 + column`
     *  (column 0/1/2 left/center/right, row 0/1/2 top/middle/bottom; anything
     *  over 8 is top-left). No-op, and no history step, when unchanged
     *  (v16, ADR-104). */
    set_text_align(id: number, align: number): boolean;
    /** A border around the text's BOX: `width` px (0 = none, clamped to 20)
     *  in `color_hex` at `alpha` (0-255), drawn inside the box edge so nothing
     *  moves. Only visible with a background (rect or bubble). No-op, and no
     *  history step, when nothing visible changes (v17, ADR-109). */
    set_text_border(id: number, width: number, color_hex: string, alpha: number): boolean;
    /** The text color's ALPHA, 0-255 (255 opaque), applied once to the
     *  finished glyphs; r,g,b ride on add/update_text_annotation. No-op, and
     *  no history step, when unchanged; else "Text Color" (v18, ADR-114). */
    set_text_color_alpha(id: number, alpha: number): boolean;
    remove_text_annotation(id: number): boolean;
    get_text_annotations(): string;
    /** Returns the matching annotation id, or -1 if no hit. */
    text_annotation_at(x: number, y: number): number;
    render_with_annotations(): Uint8Array;
    /** Returns whether anything was flattened (ADR-024 Stage 2 — the
     *  verdict comes from the call that does the work, so no caller has to
     *  read state first). Reports the ACTIVE layer, text AND shapes. */
    flatten_text_annotations(): boolean;

    // ── Layers (Photoshop-style stack) ──
    /** Recompute the cached composite of all visible layers (call before reading data_ptr). */
    recomposite(): void;
    /** The PHOTO's bounds inside the document: `[x, y, w, h]` in image px.
     *
     *  NOT the document size. A default import is an artboard — a Canvas fill
     *  with the photo centered — so the document is `photo + 2 * canvasPadding`.
     *
     *  Decided STRUCTURALLY: a Canvas layer present means the photo is mounted
     *  and its own bounds are the answer; no Canvas means the document was
     *  flattened (or the Canvas removed) and the document IS the picture. A
     *  pixel-based rule gets the flatten case wrong — the default canvas fill
     *  is transparent, so the flattened layer's non-transparent box is still
     *  just the photo. Pinned by tests/photo_bounds.rs. */
    photo_bounds(): Uint32Array;
    /** Where the saved picture sits: `[x, y, w, h]`, the exact crop
     *  `capture_composite_excluding_background()` makes. The size to show,
     *  resize from and weigh; `photo_bounds` is the bottom layer's. */
    export_bounds(): Uint32Array;
    /** Where the opened file sits (ADR-127): `kind` 1 = an opened file, 2 = a
     *  New Canvas's page, 0 = none. No history step. A stack rebuild clears it. */
    set_frame(kind: number, x: number, y: number, w: number, h: number): void;
    /** `[kind, x, y, w, h]`, empty for none (or a box outside the document). */
    get_frame(): Uint32Array;
    /** The ACTIVE layer's pixel box `[x, y, w, h]` (tightest non-transparent
     *  rect), or EMPTY for a layer with no pixels — a text-only or shapes-only
     *  layer. The Perspective tool's layer scope unions it with the layer's
     *  objects; empty means "skip the pixel warp", never "warp the document".
     *  One alpha scan: call it once per seed, not per frame. */
    active_layer_content_bounds(): Uint32Array;
    /** Every layer in the stack, Canvas included — what the Layers panel shows. */
    layer_count(): number;
    /** True once an unrecorded edit desynced the op log — snapshot undo only,
     *  until the next image load.
     *
     *  ⚠️ OPTIONAL: `#[cfg(feature = "tiles")]`. The shipped wasm has it, but a
     *  FEATURELESS build has reached production before (v7.36–v7.45), so every
     *  caller must feature-detect rather than assume. */
    oplog_is_broken?(): boolean;
    /** Moves on every history change, recorded or not. Optional for the same
     *  reason as `oplog_is_broken`. */
    oplog_edit_revision?(): number;
    /** The runtime face a log's Smart strokes would replay without, or
     *  `""` (PARKING_LOT 12-19-2026). Asked before `oplog_restore_png`. */
    oplog_smart_stroke_missing_face?(base_annotations: Uint8Array, frames: Uint8Array): string;
    /** 0 = an edit is missing from the log, 1 = covered, 2 = an edit is open.
     *  A full document compare: per save, never per frame. */
    oplog_coverage?(): number;
    /** Copy look (src/look.rs): the tonal steps still in the history, in the
     *  order applied, as a flat wire: a kind code (1 Preset, 2 Levels, 3
     *  Adjustments), then that kind's values in its apply call's order. Empty
     *  when there are none. Decoded by `decodeLook` (lib/look.ts).
     *
     *  ⚠️ OPTIONAL: `#[cfg(feature = "tiles")]`, like every `oplog_*` export. */
    oplog_look?(): Float64Array;
    /** Real PIXEL layers: the Canvas fill does NOT count (ADR-016). A default
     *  document (Canvas + Photo) answers 1. This — not `layer_count()` — is what
     *  decides whether the op log can describe the document (`isLogTrustworthy`). */
    content_layer_count(): number;
    /** JSON array bottom→top:
     *  [{id,name,kind,visible,opacity,active,hasMask,overlay,textCount,shapeCount}].
     *  `kind` is "canvas" for the artboard fill, "content" otherwise.
     *  `overlay` is null or {color:"#rrggbb",opacity:0..1}.
     *  `textCount`/`shapeCount` are THIS layer's live annotation counts — they
     *  are `Vec::len()` reads, which is why they can ride on a struct this hot
     *  (see the engine-side note: #71's alpha scan must NOT follow them). */
    get_layers(): string;
    /** #71 — does the layer at this stack index (bottom→top, the order
     *  `get_layers()` emits) hold any non-transparent pixel? Out of range is
     *  `true`. Pure and early-exit: ~4 ms on the empty-layer worst case.
     *  Alpha only, and ignores the mask — a hiding mask makes a layer
     *  invisible, not empty. ⚠️ NOT a field on `get_layers()`: that runs
     *  inside `capture_ui_state` at 199 call sites including per-stroke
     *  paths. Ask it deliberately, for one layer. */
    layer_is_empty(index: number): boolean;
    /** Id of the active layer (receives all tool edits). */
    active_layer_id(): number;
    /** Add a transparent layer above the active one; it becomes active. Returns its id. */
    add_layer(name: string): number;
    /** Duplicate a layer (pixels + annotations) above it. Returns the new id (0 if not found). */
    duplicate_layer(id: number): number;
    /** Remove a layer (refuses the last one). Returns true if removed. */
    remove_layer(id: number): boolean;
    set_active_layer(id: number): boolean;
    set_layer_visible(id: number, visible: boolean): boolean;
    set_layer_opacity(id: number, opacity: number): boolean;
    rename_layer(id: number, name: string): boolean;
    /** Move a layer to a new stack index (0 = bottom). Returns true if moved. */
    move_layer(id: number, new_index: number): boolean;
    /** Merge a layer down onto the one below it. Returns true if merged. */
    merge_down(id: number): boolean;
    /** Flatten the whole stack into a single Background layer. */
    flatten_all(): void;

    // ── Layer masks (non-destructive grayscale alpha; 255 = reveal, 0 = hide) ──
    /** Add a fully-revealed (white) mask to a layer. False if not found / already masked. */
    add_layer_mask(id: number): boolean;
    /** Discard a layer's mask (reveal everything). False if it had none. */
    remove_layer_mask(id: number): boolean;
    /** Bake the mask into the layer's alpha permanently, then drop it. False if no mask. */
    apply_layer_mask(id: number): boolean;
    /** Invert the mask (reveal↔hide). False if it has none. */
    invert_layer_mask(id: number): boolean;
    /** Paint the active layer's mask with the brush engine. `value` 0=hide, 255=reveal;
     *  `opacity`/`hardness` are 0..1. Creates a white mask first if the layer has none. */
    mask_paint_down(
      x: number, y: number, size: number,
      value: number, opacity: number, hardness: number, stab: string,
    ): void;
    /** Continue the active mask stroke; true if it changed the mask (→ flush). */
    mask_paint_move(x: number, y: number): boolean;
    /** End the active mask stroke + free buffers; true if it changed the mask. */
    mask_paint_up(): boolean;

    // ── Layer color overlay (Photoshop's Color Overlay layer style) ──
    // A solid color tinting the layer's pixels at composite time, clipped to
    // the layer's alpha and sitting UNDER the mask. Non-destructive until
    // applied. Like masks, it is session-lived — `push_restored_layer` does not
    // carry it back across a reload.
    /** Set/update a layer's color overlay. `opacity` 0..1 (clamped). False if
     *  the layer isn't found. Snaps history ONLY on the first set, so a slider
     *  drag doesn't flood the undo stack. */
    set_layer_color_overlay(
      id: number, r: number, g: number, b: number, opacity: number,
    ): boolean;
    /** Discard the overlay (true colors back). False if it had none. */
    remove_layer_color_overlay(id: number): boolean;
    /** Bake the overlay into the layer's pixels permanently, then drop it.
     *  False if it had none. */
    apply_layer_color_overlay(id: number): boolean;
    has_layer_color_overlay(id: number): boolean;

    // ── Move tool (reposition the active layer's content) ──
    /** Live, non-destructive drag offset for the active layer; recomposite then
     *  renders it shifted by (dx,dy). (0,0) clears it. No history. */
    set_move_preview(dx: number, dy: number): void;
    /** Commit a move of the active layer's pixels + annotations by (dx,dy).
     *  Pushes one "Move Layer" snapshot; a zero delta is a no-op. */
    translate_active_layer(dx: number, dy: number): void;

    // ── Paste placement (movable/resizable bounding-box preview) ──
    /** Begin a placement preview for `pixels` (src_w × src_h RGBA), shown at
     *  (dest_x, dest_y, dest_w, dest_h). Transient — not part of undo history
     *  until `commit_paste_preview`. Replaces any prior preview. */
    begin_paste_preview(
      pixels: Uint8Array,
      src_w: number,
      src_h: number,
      dest_x: number,
      dest_y: number,
      dest_w: number,
      dest_h: number,
    ): void;
    /** Update the live placement rect (called every move/resize drag frame). */
    set_paste_preview_rect(
      dest_x: number,
      dest_y: number,
      dest_w: number,
      dest_h: number,
    ): void;
    /** Set the live placement's rotation about the box center, in radians
     *  (clockwise on screen). Baked on commit as a "Rotate Layer" step. */
    set_paste_preview_rotation(radians: number): void;
    /** Discard the in-progress preview without committing (Escape). No history. */
    cancel_paste_preview(): void;
    /** True while a placement preview is active. */
    has_paste_preview(): boolean;
    /** Bake the preview into the active layer at its current placement, resampled
     *  with `filter` (0=nearest, 1=bilinear, 2=catmull-rom, 3=lanczos3 — same
     *  convention as `resize_with_filter`). Pushes one "Paste" (or "Resize Layer",
     *  for a `begin_layer_resize_preview` preview) snapshot. */
    commit_paste_preview(filter: number): void;
    /** "Resize Layer" — begin a placement preview seeded from the ACTIVE layer's
     *  own current pixels, box hugging the layer's CONTENT BOUNDS (tightest
     *  non-transparent rect). Returns that rect as an Int32Array `[x, y, w, h]`
     *  so the caller seeds its overlay at the SAME rect — empty on no-op (no
     *  active layer, or fully transparent). v8.37: replaced the full-canvas
     *  seed + JS-side cosmetic inset that gave the engine and the overlay two
     *  different rects (the first drag then snapped the layer to the overlay's).
     *  Reuses the exact same set_paste_preview_rect/cancel_paste_preview/
     *  commit_paste_preview flow as paste placement; while live, the active
     *  layer is hidden from the composite (its own content is the drag preview)
     *  so nothing doubles up. */
    begin_layer_resize_preview(): Int32Array;

    // ── Layer persistence (serialize / restore) ──
    /** PNG of one layer's raw pixels (no compositing, no overlays). */
    get_layer_png(index: number): Uint8Array;
    /** PNG of one layer with its live shapes and text drawn in, as a flatten
     *  would burn them, without changing the document or its history (PSD
     *  export). No compositing, no overlay, no mask. Empty when out of range. */
    get_layer_png_with_annotations(index: number): Uint8Array;
    /** The composite as PNG with every live annotation drawn, the one being
     *  edited included (export_png leaves that to the live overlay). The merged
     *  picture of a layered export. Reads only. */
    export_png_with_annotations(): Uint8Array;
    /** ADR-117: layer `index`'s mask, one grayscale byte per pixel
     *  (255 = revealed). Empty when it has no mask. */
    get_layer_mask(index: number): Uint8Array;
    /** ADR-117: put a saved mask back on layer `index` with NO history step.
     *  False when the length is not width × height or the index is out of range. */
    restore_layer_mask(index: number, mask: Uint8Array): boolean;
    /** Put a saved Color Overlay back on layer `index`: a restore, so no
     *  history step. False when the index is out of range. */
    restore_layer_color_overlay(index: number, r: number, g: number, b: number, opacity: number): boolean;
    /** JSON of a specific layer's text annotations. */
    get_layer_text_annotations(index: number): string;
    /** JSON of a specific layer's shape annotations. */
    get_layer_shape_annotations(index: number): string;
    /** Begin rebuilding the stack from persisted data (empties stack + history). */
    begin_layer_restore(): void;
    /** ADR-112: `begin_layer_restore` WITHOUT clearing history, and without
     *  resetting the text/shape id counters (they only grow). */
    begin_layer_restore_keep_history(): void;
    /** Append a restored layer from raw RGBA; makes it active. Returns its id. */
    push_restored_layer(
      pixels: Uint8Array,
      w: number,
      h: number,
      name: string,
      visible: boolean,
      opacity: number,
    ): number;
    /** Restore a text annotation, with no history, onto the active layer or
     *  the snapshot `set_text_restore_target` named. Returns its id, or 0 when
     *  that snapshot doesn't exist. Call it through `restoreStoredText`. */
    restore_text_annotation(
      text: string,
      font_size: number,
      r: number, g: number, b: number,
      bold: boolean,
      x: number, y: number,
      rotation_deg: number,
      background_kind: number,
      bg_r: number, bg_g: number, bg_b: number, bg_a: number,
      bg_padding: number,
      bg_corner_radius: number,
      bg_tail: number,
      shadow_box: boolean,
      shadow_text: boolean,
      shadow_r: number, shadow_g: number, shadow_b: number, shadow_a: number,
      shadow_dx: number, shadow_dy: number, shadow_blur: number,
      font_id: string,
      /** Reflow width in px; 0 = size the box to the text. ADR-060. */
      wrap_width: number,
      /** Box height in px; 0 = size the box to the text. ADR-060. */
      box_height: number,
      /** Flat [x0,y0,x1,y1,x2,y2,x3,y3] normalized quad. Any length but 8 is
       *  read as the identity, which is what every pre-v8.81 archive means. */
      perspective: Float32Array,
      /** Text outline width in px (0 = none), then its RGBA. */
      stroke_width: number,
      stroke_r: number,
      stroke_g: number,
      stroke_b: number,
      stroke_a: number,
      /** Where the text sits in its box (v16): `row * 3 + column`, 0-8. */
      align: number,
      /** Box border width in px (0 = none), then its RGBA (v17, ADR-109). */
      border_width: number,
      border_r: number,
      border_g: number,
      border_b: number,
      border_a: number,
      /** The text color's alpha (v18, ADR-114), `"a"` in the JSON. Omitted
       *  (an archive written before it) = opaque. */
      a?: number,
    ): number;
    /** Finish a layer-restore: set active index + recomposite. */
    finish_layer_restore(active_index: number): void;

    // ── Live shape/arrow annotations (non-destructive, re-selectable) ──
    // kind: 0=rect, 1=circle, 2=line, 3=handCircle(legacy), 4=arrow, 5=pin,
    //       6=polyline, 7=bezier, 8=diamond, 9=star, 10=triangle.
    // star_points: star (9) only — 0 = the classic 5, else 3..=12.
    // rotation_deg: clockwise about the bbox center, (-180, 180]. The bbox
    //   x0..y1 stays the UNROTATED box. Honored by rect/circle/line/diamond/
    //   star/triangle; the UI turns a line by moving its endpoints instead.
    //   These two trailing params exist in Rust as `*_shape_annotation_full`,
    //   exported under the original names (the lib.rs line ratchet).
    // corner_radii: up to four radii in px (TL, TR, BR, BL on a rect; the
    //   star uses the first for every corner), stored canonical per kind;
    //   missing entries are 0. Rect/diamond/star/triangle only. ADR-082.
    // arrow_style (arrows only): 0=single, 1=double.
    shape_annotation_count(): number;
    /** Add a numbered callout pin (kind 5): circle bbox + label. Pushes "Add Pin". */
    add_pin_annotation(
      x0: number, y0: number, x1: number, y1: number,
      number: number,
      color_hex: string,
      label_kind: number,
    ): number;
    /** Drop a pin numbered `number`; the active layer's pins at or above it
     *  move up one (inserting a step). Pushes "Add Pin". tests/pin_steps.rs. */
    insert_pin_annotation(
      x0: number, y0: number, x1: number, y1: number,
      number: number,
      color_hex: string,
      label_kind: number,
    ): number;
    /** The next call that would push an undo step joins the one in progress
     *  instead (a Smart Callout's pin, label and leader are one step). The
     *  next recomposite clears it if nothing consumed it. */
    continue_step(): void;
    /** Delete pin `id`; the active layer's pins above it move down one.
     *  Pushes "Delete Pin"; false (no step) when `id` is not a pin there. */
    remove_pin_annotation(id: number): boolean;
    /** Renumber the active layer's pins 1, 2, 3… in numbered order. Returns
     *  how many changed; pushes "Renumber Pins" only when that is not 0. */
    renumber_pins(): number;
    /** Restore a persisted pin WITHOUT pushing history. Color is raw r,g,b. */
    restore_pin_annotation(
      x0: number, y0: number, x1: number, y1: number,
      number: number, r: number, g: number, b: number,
      label_kind: number,
      /** The disc's alpha (v18); omitted = opaque. */
      a?: number,
    ): number;
    /** Restore a persisted polyline WITHOUT pushing history. Color is raw r,g,b. */
    restore_polyline_annotation(
      points: Float64Array,
      r: number, g: number, b: number,
      stroke_width: number,
      /** The stroke's alpha (v18); omitted = opaque. */
      a?: number,
    ): number;
    /** Add a Bézier pen path (kind 7). Flat cubic control sequence + optional
     *  fill (fill_kind 0=none, 1=solid). Pushes "Add Pen Path". */
    add_bezier_annotation(
      points: Float64Array,
      color_hex: string,
      stroke_width: number,
      fill_kind: number,
      fill_color_hex: string,
    ): number;
    /** Restore a persisted Bézier path WITHOUT pushing history. Color is raw r,g,b. */
    restore_bezier_annotation(
      points: Float64Array,
      r: number, g: number, b: number,
      stroke_width: number,
      fill_kind: number,
      fill_r: number, fill_g: number, fill_b: number, fill_a: number,
      /** The stroke's alpha (v18); omitted = opaque. */
      a?: number,
    ): number;
    /** Commit a Bézier-path reshape + restyle: snapshot "Edit Pen Path", replace
     *  points, and apply stroke color/width + solid Background fill (fill_kind
     *  0 = none, 1 = solid fill_color_hex) so reselecting a path can fill it. */
    update_bezier_annotation(
      id: number,
      points: Float64Array,
      color_hex: string,
      stroke_width: number,
      fill_kind: number,
      fill_color_hex: string,
    ): void;
    /** Add a live shape/arrow. Pushes an "Add Shape"/"Add Arrow" history step. Returns the new id. */
    add_shape_annotation(
      kind: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color_hex: string,
      stroke_width: number,
      arrow_style: number,
      fill_kind: number,
      fill_hex: string,
      fill2_hex: string,
      fill_angle: number,
      fill_block: number,
      sloppiness: number,
      star_points: number,
      rotation_deg: number,
      corner_radii: Uint16Array,
    ): number;
    /** Restore a persisted shape WITHOUT pushing history (load path). Colors are raw bytes. */
    restore_shape_annotation(
      kind: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      r: number,
      g: number,
      b: number,
      stroke_width: number,
      arrow_style: number,
      fill_kind: number,
      fill_r: number,
      fill_g: number,
      fill_b: number,
      fill_a: number,
      fill2_r: number,
      fill2_g: number,
      fill2_b: number,
      fill2_a: number,
      fill_angle: number,
      fill_block: number,
      sloppiness: number,
      star_points: number,
      rotation_deg: number,
      corner_radii: Uint16Array,
      /** The stroke's alpha (v18, ADR-114), `"a"` in the JSON; omitted (a
       *  save from before it) = opaque. The add/update calls take it in
       *  `color_hex` as `#rrggbbaa` instead. */
      a?: number,
    ): number;
    /** Update a shape in full (geometry + style). Pushes an "Edit Shape" history step. */
    update_shape_annotation(
      id: number,
      kind: number,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      color_hex: string,
      stroke_width: number,
      arrow_style: number,
      fill_kind: number,
      fill_hex: string,
      fill2_hex: string,
      fill_angle: number,
      fill_block: number,
      sloppiness: number,
      star_points: number,
      rotation_deg: number,
      corner_radii: Uint16Array,
    ): boolean;
    /** Remove a shape. Pushes a "Delete Shape" history step. */
    remove_shape_annotation(id: number): boolean;
    /** Move a shape to index `to` in the active layer's draw order (0 = back;
     *  `to` saturates at the top, so `0xffffffff` means "to front"). Pushes a
     *  "Reorder Shape" history step; a no-op returns false and pushes nothing.
     *  Deliberately NOT op-logged — ADR-044. */
    move_shape_annotation(id: number, to: number): boolean;
    /** Align a committed text/shape annotation's bbox to a canvas edge/center.
     *  mode ∈ left|centerH|right|top|middleV|bottom. Caller flushes to re-render. */
    align_annotation(
      id: number,
      is_text: boolean,
      mode: string,
      canvas_w: number,
      canvas_h: number,
    ): boolean;
    /** Per-channel histogram of the current composite (computed in Rust from the
     *  authoritative buffer — no canvas sampling). Flat 1024-element array:
     *  [0,256)=R, [256,512)=G, [512,768)=B, [768,1024)=Luma. */
    calculate_histogram(): Uint32Array;
    // ── Selection Marker (magic-wand) ──
    /** Flood-select from (x,y) within per-channel `tolerance`; stores the mask,
     *  returns a canvas-sized RGBA overlay (selected pixels tinted). */
    magic_wand_select(x: number, y: number, tolerance: number): Uint8Array;
    /** Edge-aware wand: the same flood fill, but it won't cross a pixel whose
     *  Sobel edge strength exceeds `edge_threshold` (0..=255) — so a fill stops
     *  at the object outline instead of leaking through a soft gradient. Shares
     *  the edge core (src/edges.rs) with the magnetic lasso / Smart Brush. */
    magic_wand_select_edges(
      x: number,
      y: number,
      tolerance: number,
      edge_threshold: number,
    ): Uint8Array;
    /** Color Range (Photoshop's Select → Color Range): every pixel within
     *  `tolerance` of the clicked color, anywhere in the image — not just the
     *  connected blob the wand reaches. */
    color_range_select(x: number, y: number, tolerance: number): Uint8Array;
    /** Non-committing hover preview: the tinted FILLED overlay of the region a
     *  click-once kind WOULD grab from (x,y), computed with the same mask core
     *  as the committing producer so the two can't drift. Touches neither the
     *  stored selection nor history. `kind`: 0 wand, 1 edge-aware, 2 color
     *  range. `tint`: 1 add (green), 2 subtract (red), else neutral (blue).
     *  Empty when out of bounds or the region is empty. */
    selection_preview(
      x: number,
      y: number,
      kind: number,
      tolerance: number,
      edge_threshold: number,
      tint: number,
    ): Uint8Array;
    /** Rectangular marquee over the drag rect (any corner order, canvas px).
     *  Normalized, snapped outward (floor/ceil), clamped to the canvas; rides
     *  the same combine pipeline as every producer. A degenerate or fully
     *  off-canvas drag replaces with NO selection (Photoshop's empty-marquee
     *  deselect); under combine 1/2 it no-ops. Returns the overlay RGBA. */
    rect_select(x0: number, y0: number, x1: number, y1: number): Uint8Array;
    /** Elliptical marquee: the ellipse inscribed in the same drag rect. A
     *  pixel is in when its center satisfies (dx/rx)² + (dy/ry)² <= 1; a drag
     *  past the canvas edge keeps its shape and is cropped, not squashed.
     *  Same normalise/clamp/combine behavior as `rect_select`. */
    ellipse_select(x0: number, y0: number, x1: number, y1: number): Uint8Array;
    /** Select the whole canvas; returns the overlay RGBA. */
    select_all(): Uint8Array;
    /** Current selection as an RGBA overlay (empty if nothing selected). */
    selection_overlay(): Uint8Array;
    has_selection(): boolean;
    /** `[selected, total]` pixels — the "Selected 18.4% · 2.1 MP" readout.
     *  One count over the selection plane; `[0, w*h]` with nothing selected. */
    selection_coverage(): Uint32Array;
    /** Whether `selection_retune` would re-run anything: the last selection
     *  was a wand / edge-aware / color-range click and nothing has touched the
     *  history since. */
    selection_can_retune(): boolean;
    /** Re-run the last click-once selection from the same seed with a new
     *  tolerance (and edge threshold, for edge-aware) — the live Tolerance
     *  slider. Replaces that click's result in place: combines with the
     *  selection from BEFORE the click and pushes no undo step of its own.
     *  Returns the overlay RGBA; empty when the result selects nothing OR
     *  there was nothing to re-run — re-read `selection_overlay` to tell. */
    selection_retune(tolerance: number, edge_threshold: number): Uint8Array;
    /** Refine preview on a COPY (islands, holes, smooth radius, signed
     *  expand): the overlay the refined selection would draw. The selection
     *  and history are untouched. Empty when the result selects nothing. */
    selection_refine_preview(islands: number, holes: number, smooth: number, expand: number): Uint8Array;
    /** `[selected, total]` of the last refine preview — the readout while a
     *  Refine slider moves. */
    selection_refine_preview_coverage(): Uint32Array;
    /** Drop the refine preview copy. */
    selection_refine_cancel(): void;
    /** Apply the refine ops: ONE undo step ("Refine Selection"), recomputed
     *  from the parameters. Returns the overlay. */
    selection_refine_apply(islands: number, holes: number, smooth: number, expand: number): Uint8Array;
    /** Add a mask to layer `id` from `source`: 0 reveal all, 1 hide all,
     *  2 reveal the selection, 3 hide the selection. `feather` softens the
     *  selection's edge (2 and 3). One undo step. False if the layer is
     *  missing or already masked, or 2/3 with nothing selected. */
    add_layer_mask_from(id: number, source: number, feather: number): boolean;
    /** Deselect (no history). */
    clear_selection(): void;
    /** Delete selected pixels (transparent) on the active layer; deselects. */
    delete_selection(): boolean;
    /** Place the selected pixels of the ACTIVE layer on a new layer directly
     *  above it (Layer Via Copy / Layer Via Cut — Ctrl+J / Ctrl+Shift+J).
     *  `cut` additionally clears them from the source layer. One history step;
     *  deselects after. Returns the new layer id, or 0 when nothing is
     *  selected (no history, no mutation). */
    selection_to_new_layer(cut: boolean): number;
    /** Boolean selection ops (`ih_selection_bool`). `mask` is `&[u8]`
     *  (non-zero = covered); a length mismatch is a safe no-op. Returns
     *  whether anything is still selected afterwards.
     *  Union: OR `mask` into the current selection (no selection → the mask
     *  becomes it). Subtract: clear covered pixels; an all-false result reads
     *  back as NO selection (None), not a zero-area Some. */
    selection_union(mask: Uint8Array): boolean;
    selection_subtract(mask: Uint8Array): boolean;
    /** Combine mode for the NEXT producer call: 0 = replace, 1 = union,
     *  2 = subtract, 3 = intersect (clamped). The producers (wand / edge / color-range /
     *  lasso-close) route their mask through this so Shift/Alt-drag adds or
     *  subtracts instead of replacing. Reset to 0 after each use is the
     *  caller's job. */
    set_selection_combine(mode: number): void;

    // ── Magnetic lasso (live-wire) — always available ──
    // Path-finds along the SAME edge core the edge-aware wand uses, turned into
    // a cost map (strong edge = cheap to travel). Ends where every other
    // selection tool ends: one mask, one overlay RGBA.
    /** Start a lasso at the first anchor. Builds the edge cost map once for the
     *  whole session. False if the click is out of bounds / the image is empty. */
    lasso_begin(x: number, y: number): boolean;
    /** The live wire: minimum-cost path from the last anchor to the cursor, as
     *  flat [x0,y0,x1,y1,…] pairs. A preview — does not mutate the session.
     *  Empty when no lasso is running. */
    lasso_path_to(x: number, y: number): Int32Array;
    /** Freeze the live wire into the committed path and drop a new anchor.
     *  Returns the new anchor count (0 = no session). */
    lasso_commit(x: number, y: number): number;
    /** The committed path so far, as flat [x,y,…] pairs — for redrawing after a
     *  re-render without re-walking it. */
    lasso_committed_path(): Int32Array;
    /** Is a lasso session in progress? */
    lasso_active(): boolean;
    /** Close the loop (wire back to the first anchor), fill the enclosed region,
     *  and store it as THE selection. Returns the same canvas-sized overlay RGBA
     *  the wands return. Empty if there's no session or fewer than 3 anchors. */
    lasso_close(): Uint8Array;
    /** Abandon the session (Esc). Leaves any existing selection alone. */
    lasso_cancel(): void;

    /** Smart Brush: wall a stroke in with strong edges (`strength` 0..=255;
     *  higher = only the hardest edges contain it). Takes effect from the next
     *  stroke. OFF by default — with it off the brush is byte-for-byte the one
     *  that shipped. Behind the `ih_smart_edge` switch. */
    set_smart_brush(enabled: boolean, strength: number): void;
    /** Suppress one shape from render while its JS overlay preview is shown. Pass -1 to clear. */
    set_editing_shape(id: number): void;
    /** Suppress an in-edit text annotation's baked tile from the composite
     *  (so the JS textarea overlay isn't doubled). Pass -1 to clear. */
    set_editing_text(id: number): void;
    /** JSON array of all live shapes (id, kind, x0,y0,x1,y1, r,g,b, stroke_width, arrow_style, number, points). */
    get_shape_annotations(): string;
    /** Duplicate a shape annotation, offset by (dx, dy). Returns the NEW id,
     *  or -1 when `id` matches nothing. Offsets `points` alongside the
     *  endpoints so a polyline copy keeps its own path. Appends, so the copy
     *  lands on TOP of the draw order. One "Duplicate Shape" history entry. */
    duplicate_shape_annotation(id: number, dx: number, dy: number): number;
    /** Move a connector arrow's (kind 4) endpoints with NO history step of
     *  its own — it rides the box edit that just snapped, so one undo puts the
     *  box and its connectors back. False when `id` is not an arrow. */
    reroute_connector(id: number, x0: number, y0: number, x1: number, y1: number): boolean;
    // ── Several at once (multi-select). Each is ONE undo step, and one
    //    op-log gesture; shapes and texts are two id lists. ──
    /** Move every picked object by (dx, dy). False, no step, when nothing
     *  matches or the delta is under half a pixel. */
    move_annotations(shape_ids: Uint32Array, text_ids: Uint32Array, dx: number, dy: number): boolean;
    /** Align the picked GROUPS to the selection's bounds. Objects sharing a
     *  group key (a callout's three parts) move as one box. `edge` ∈ left,
     *  centerH, right, top, middleV, bottom. Rotated shapes use their rotated
     *  box. False, no step, below two groups or when already aligned. */
    align_annotations(
      shape_ids: Uint32Array,
      shape_groups: Uint32Array,
      text_ids: Uint32Array,
      text_groups: Uint32Array,
      edge: string,
    ): boolean;
    /** Equal GAPS between three or more groups' boxes along `axis` ("h" | "v");
     *  the first and last stay put. False, no step, below three groups. */
    distribute_annotations(
      shape_ids: Uint32Array,
      shape_groups: Uint32Array,
      text_ids: Uint32Array,
      text_groups: Uint32Array,
      axis: string,
    ): boolean;
    /** Delete the picked objects; the pins left close up once. Returns how
     *  many went (0 = no step). */
    remove_annotations(shape_ids: Uint32Array, text_ids: Uint32Array): number;
    /** Copy the picked objects offset together; pin copies number after the
     *  last pin. Returns the new shape ids, then the new text ids. */
    duplicate_annotations(shape_ids: Uint32Array, text_ids: Uint32Array, dx: number, dy: number): Uint32Array;
    /** Screenshot compare: diff photo A (RGBA `aw`×`ah`) against this
     *  document's PHOTO layer (annotations never count), over the top-left
     *  overlap. `[w, h, n, (x, y, w, h, px)×n, mask bits…]`: boxes in
     *  document px, the mask one bit per overlap pixel from the photo's
     *  top-left. Pushes nothing. */
    compare_photo(a: Uint8Array, aw: number, ah: number, tolerance: number, merge_px: number, min_area: number): Uint32Array;
    /** Box (`pad` px out) + numbered pin (diameter `pin`, continuing the
     *  layer's sequence) per x,y,w,h quad. ONE "Mark Changes" step. Returns
     *  rect id, pin id per region; empty (no step) when there is none. */
    mark_regions(regions: Uint32Array, color_hex: string, stroke_width: number, pad: number, pin: number): Uint32Array;
    /** Returns the matching shape id, or -1 if no hit. Newest-first. Lines,
     *  arrows and polylines hit near their stroke; an UNFILLED rect / circle /
     *  hand-circle hits on its outline RING only (the empty middle is a miss,
     *  so a shape can be drawn inside another); filled shapes, pins and bézier
     *  paths hit anywhere in their padded bounding box. */
    shape_annotation_at(x: number, y: number): number;
  }
}
