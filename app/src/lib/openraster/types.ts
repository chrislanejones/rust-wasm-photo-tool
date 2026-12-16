// Shared types for the OpenRaster (.ora) codec. See docs/07-OpenRaster.md for
// the format. Text and shapes are drawn into the layer pixels in the file (the
// open photo keeps them live); masks and Color Overlay travel in Image Horse's
// own attributes (below), and the layer's `src` is drawn WITH them, so every
// other editor shows the picture the way Image Horse does.

/** One <layer> entry as it appears in (or is about to be written to) stack.xml. */
export interface OraLayerMeta {
  name: string;
  /** 0..1, matches the engine's LayerInfo.opacity. */
  opacity: number;
  visible: boolean;
  /** Zip-relative path to this layer's PNG, e.g. "data/layer0.png". */
  src: string;
  /** Where the PNG's top-left sits on the canvas. Ours are always 0, 0 (every
   *  layer is written at the canvas size); other editors crop to content. */
  x: number;
  y: number;
  /**
   * Image Horse's style extension (`imagehorse:raw`, `imagehorse:mask`,
   * `imagehorse:overlay`, `imagehorse:overlay-opacity`), present only on a
   * layer with a mask or a Color Overlay. `src` is then the layer as it LOOKS
   * (overlay, then mask, drawn in), for other editors; `raw` is its pixels
   * before either, so Image Horse can open the style editable again.
   */
  raw?: string;
  /** Zip path of the mask, a full-canvas PNG whose red channel is the mask. */
  mask?: string;
  /** `#rrggbb`. */
  overlay?: string;
  /** 0..1. */
  overlayOpacity?: number;
  /** The style attributes are there but don't parse (a color that isn't
   *  `#rrggbb`, an opacity that isn't 0..1): open the layer as `src`, as it
   *  looks, rather than its unstyled pixels with half a style. */
  styleBroken?: boolean;
}

/**
 * The parsed/about-to-be-built shape of stack.xml.
 *
 * `layers` is TOP-FIRST (index 0 = topmost) — the real OpenRaster convention
 * for <stack> child order, and what Krita/GIMP/MyPaint expect. The engine's
 * own layer stack (`get_layers()`, `push_restored_layer`) is bottom-first, so
 * the codec does one reversal each way (codec.ts).
 */
export interface OraStack {
  width: number;
  height: number;
  layers: OraLayerMeta[];
  /**
   * Index into `layers` (top-first) marking Image Horse's active layer, or
   * null if none was marked. This is a non-standard extension
   * (`imagehorse:active="true"` on the <layer> element) — real OpenRaster has
   * no notion of an "active" layer, so foreign .ora files will always parse
   * this as null and import falls back to the topmost layer.
   */
  activeIndex: number | null;
  /** Nested <stack> groups at the top level. Their contents are not read. */
  groups: number;
  /** Layers with a `composite-op` other than Normal (`svg:src-over`): the
   *  engine blends every layer Normal, so they are named in the open's toast. */
  blendModes: number;
}
