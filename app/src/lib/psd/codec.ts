// Photoshop PSD ⇄ LayeredDocument, on top of ag-psd. Ported from the PSD
// plugin (chrislanejones/psd-import-export-plugin, src/psd.ts) when PSD was
// built in; docs/22-Native-PSD-Plan.md is the plan.
//
// A pure codec: bytes in, plain data out, no engine, no DOM, no canvas.
// `useImageData` keeps ag-psd away from the canvas element entirely, which
// matters because the canvas would premultiply alpha and change pixels on the
// way through. ag-psd loads on first use (`await import`), so the app's first
// load does not carry it.
//
// Layer order needs no work. The PSD format stores layer records bottom-first,
// and ag-psd's reader builds `children` so that `children[0]` is the first
// record, the bottom (psdReader.js, readLayerInfo). That is the app's own order.
//
// What Image Horse cannot hold is reported, never dropped quietly: every note
// below ends up as a sentence in the import toast.
//
// A PSD IS UNTRUSTED INPUT. `readPsdDocument` reads it twice. The first pass
// reads only the structure (sizes, layer records, bounds), and `psdBudget`
// adds up what the full read and the restore would allocate. A file over
// the cap is refused with the numbers before a single layer is decoded. The
// second pass decodes pixels with ag-psd's own `totalMemoryLimit` set to the
// same cap, as a backstop.
import type { Layer, PixelData, Psd, ReadOptions } from "ag-psd";
import {
  compositeLayers,
  type LayeredDocument,
  type LayeredLayer,
  type LayeredOverlay,
} from "@/lib/layered/document";
import {
  PSD_MAX_LAYERS,
  PSD_MAX_SIDE,
  PSD_MEMORY_CAP,
  PsdError,
  formatMB,
} from "./format";

type AgPsd = typeof import("ag-psd");
let agPsd: Promise<AgPsd> | null = null;

/** ag-psd, loaded once. It asks for a canvas only to ALLOCATE an empty RGBA
 *  buffer (one place in the reader, one in the writer's trim), and for paths
 *  this codec never takes: thumbnails, JPEG previews, `canvas` fields. So it
 *  gets a plain-array allocator, and a createCanvas that refuses in words. */
function loadAgPsd(): Promise<AgPsd> {
  agPsd ??= import("ag-psd").then((m) => {
    m.initializeCanvas(
      () => {
        throw new PsdError("This PSD needs a feature Image Horse doesn't read (it asked for a canvas).");
      },
      (width: number, height: number) =>
        ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) as unknown as ImageData,
    );
    return m;
  });
  return agPsd;
}

const SIGNATURE = [0x38, 0x42, 0x50, 0x53]; // "8BPS"

// ag-psd's ColorMode is a const enum in a .d.ts, which isolatedModules cannot
// inline, so the values used here are spelled out.
const COLOR_MODE_RGB = 3;
const COLOR_MODE_CMYK = 4;
/** What ag-psd 31.0.2 reads (its `supportedColorModes`): bitmap, grayscale,
 *  indexed, RGB. Bitmap is 1-bit, so `checkStructure` refuses it too. */
const READABLE_COLOR_MODES = new Set([0, 1, 2, 3]);
const COLOR_MODE_NAMES: Record<number, string> = {
  0: "bitmap",
  1: "grayscale",
  2: "indexed color",
  4: "CMYK",
  7: "multichannel",
  8: "duotone",
  9: "Lab",
};

// ── the memory budget ───────────────────────────────────────────────────────
//
// What ag-psd 31.0.2 allocates per pixel while decoding, read from its
// psdReader.js. RECHECK THESE ON ANY ag-psd UPGRADE.
//
// - An RGB, grayscale or indexed layer: one 4-byte RGBA buffer the size of
//   the layer's own rectangle, checked against `totalMemoryLimit`.
// - A CMYK layer: a 5-byte CMYKA buffer, then a 4-byte RGBA one for the
//   conversion, both alive at the peak, and NEITHER checked against
//   `totalMemoryLimit` (getDataFromLayer). So 9, and only this budget
//   stops a huge one. ag-psd 31.0.2 refuses CMYK files at the header
//   (`supportedColorModes`, and its README says so), and `refuseColorMode`
//   says so first, so this path is closed today. The factor stays so an
//   upgrade that opens it is already budgeted.
// - A layer mask (user or vector-derived "real" mask): 4 bytes per pixel of
//   the mask's own rectangle, checked.
// - The merged image: 4 bytes per canvas pixel, checked; for CMYK another
//   unchecked 5-byte buffer.
// - A pattern (the document's or a layer's): 4 bytes per pixel of its own
//   bounds, checked. ag-psd keeps each decoded pattern on the object that
//   holds it, so it is still alive when the codec allocates its planes.
// - A 16-bit file: every layer, mask and merged buffer above is a
//   Uint16Array, so twice the bytes (`createImageDataBitDepth`). Patterns
//   stay 8-bit.
const LAYER_BYTES = 4;
const CMYK_LAYER_BYTES = 9;
const MASK_BYTES = 4;
const PATTERN_BYTES = 4;
const MERGED_BYTES = 4;
const CMYK_MERGED_EXTRA_BYTES = 5;
/** One full-canvas RGBA plane: what each layer becomes, in JS and in wasm. */
const PLANE_BYTES = 4;
/** One full-canvas mask: what each kept mask becomes, in JS and in wasm. */
const MASK_PLANE_BYTES = 1;

type Bounds = { top?: number; left?: number; bottom?: number; right?: number };
const area = (b: Bounds | undefined) =>
  b ? Math.max(0, (b.right ?? 0) - (b.left ?? 0)) * Math.max(0, (b.bottom ?? 0) - (b.top ?? 0)) : 0;
/** Bytes of the decoded patterns an object holds (the document, or a layer). */
const patternBytes = (holder: { patterns?: { bounds: { w: number; h: number } }[] }) =>
  (holder.patterns ?? []).reduce((sum, p) => sum + Math.max(0, p.bounds.w) * Math.max(0, p.bounds.h) * PATTERN_BYTES, 0);

interface PsdBudget {
  /** Layers the app would hold (groups and adjustment layers are not layers). */
  layers: number;
  /** Peak bytes on the JS side: ag-psd's decoded buffers, then the codec's
   *  full-canvas planes and the composite copy beside them. */
  jsBytes: number;
  /** Bytes the engine holds for the restored stack: one plane per layer. */
  engineBytes: number;
}

/**
 * What opening this PSD would allocate, from a structure-only read (layer
 * records and bounds, no pixels). Every layer and mask rectangle is counted at
 * its own size, which can be far larger than the canvas: ag-psd decodes the
 * whole rectangle before the codec clips it to the canvas.
 */
export function psdBudget(psd: Psd): PsdBudget {
  const canvas = psd.width * psd.height;
  const cmyk = psd.colorMode === COLOR_MODE_CMYK;
  // Bytes per sample: 2 for a 16-bit file, whose buffers are Uint16Arrays.
  const depth = psd.bitsPerChannel === 16 ? 2 : 1;
  let decode = canvas * (MERGED_BYTES * depth + (cmyk ? CMYK_MERGED_EXTRA_BYTES : 0)) + patternBytes(psd);
  let layers = 0;
  let masks = 0;
  const walk = (nodes: Layer[]) => {
    for (const n of nodes) {
      decode += area(n) * (cmyk ? CMYK_LAYER_BYTES : LAYER_BYTES * depth);
      decode += (area(n.mask) + area(n.realMask)) * MASK_BYTES * depth;
      decode += patternBytes(n);
      if (n.children) walk(n.children);
      else if (!n.adjustment) {
        layers++;
        if (userMask(n)) masks++;
      }
    }
  };
  walk(psd.children ?? []);
  // A flat PSD still opens, as one layer made from its merged image.
  const planes = Math.max(1, layers);
  const maskPlanes = masks * canvas * MASK_PLANE_BYTES;
  return {
    layers,
    // + 1 plane: the composite copy the document keeps for the gallery photo.
    jsBytes: decode + (planes + 1) * canvas * PLANE_BYTES + maskPlanes,
    engineBytes: planes * canvas * PLANE_BYTES + maskPlanes,
  };
}

/** Refuse a PSD the app should not try to open, from its structure alone. */
function checkStructure(psd: Psd, cap: number): void {
  const bits = psd.bitsPerChannel ?? 8;
  if (bits === 1) {
    throw new PsdError(
      "This PSD is a 1-bit bitmap. Image Horse reads 8-bit PSDs: in Photoshop, Image › Mode › Grayscale, then save a copy.",
    );
  }
  if (bits !== 8 && bits !== 16) {
    throw new PsdError(
      `This PSD is ${bits}-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy.`,
    );
  }
  if (!psd.width || !psd.height) throw new PsdError("This PSD has no size.");
  if (psd.width > PSD_MAX_SIDE || psd.height > PSD_MAX_SIDE) {
    throw new PsdError(
      `This PSD is ${psd.width}×${psd.height}. Image Horse opens up to ${PSD_MAX_SIDE.toLocaleString("en-US")} px a side.`,
    );
  }
  const budget = psdBudget(psd);
  if (budget.layers > PSD_MAX_LAYERS) {
    throw new PsdError(`This PSD has ${budget.layers} layers. Image Horse opens up to ${PSD_MAX_LAYERS}.`);
  }
  const need = Math.max(budget.jsBytes, budget.engineBytes);
  if (need > cap) {
    throw new PsdError(
      `This PSD is too large to open: ${psd.width}×${psd.height}, ${budget.layers} layers, ` +
        `about ${formatMB(need)} to open, and the limit is ${formatMB(cap)}.`,
    );
  }
}

/** Counts of what a read had to give up, turned into sentences at the end. */
interface Losses {
  groups: number;
  blendModes: Set<string>;
  /** Masks on groups: a group comes in as plain layers, so its mask goes. */
  groupMasks: number;
  vectorMasks: number;
  disabledMasks: number;
  /** Kept masks whose density or feather Image Horse does not apply. */
  softMasks: number;
  /** Layer styles the engine has no equivalent for, by name. */
  styles: Set<string>;
  clipped: number;
  adjustments: number;
  text: number;
  smartObjects: number;
  /** A group's opacity was pushed into its layers, which differs from
   *  Photoshop's wherever two of them overlap. */
  groupOpacity: number;
}

/** Whether a loss changes how the picture LOOKS, not only how it is built:
 *  the cue to offer the file's own merged image (`changedLook`). Folders,
 *  editable text and smart objects come in as the same pixels. */
function looksDifferent(l: Losses): boolean {
  return (
    l.blendModes.size > 0 ||
    l.groupMasks > 0 ||
    l.vectorMasks > 0 ||
    l.softMasks > 0 ||
    l.styles.size > 0 ||
    l.clipped > 0 ||
    l.adjustments > 0 ||
    l.groupOpacity > 0
  );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function lossNotes(l: Losses): string[] {
  const notes: string[] = [];
  if (l.groups) notes.push(`${plural(l.groups, "layer group")} came in as plain layers; the folders are gone.`);
  if (l.blendModes.size) {
    const modes = [...l.blendModes].sort().join(", ");
    notes.push(`Some layers use blend modes Image Horse doesn't have (${modes}). They came in as Normal, so they may look different.`);
  }
  if (l.groupMasks) {
    notes.push(
      `${plural(l.groupMasks, "group mask")} ${l.groupMasks === 1 ? "was" : "were"} dropped. The layers in the group came in unmasked.`,
    );
  }
  if (l.vectorMasks) {
    notes.push(
      `${plural(l.vectorMasks, "vector mask")} ${l.vectorMasks === 1 ? "was" : "were"} dropped. Image Horse keeps pixel masks only.`,
    );
  }
  if (l.disabledMasks) {
    notes.push(`${plural(l.disabledMasks, "turned-off layer mask")} ${l.disabledMasks === 1 ? "was" : "were"} dropped.`);
  }
  if (l.softMasks) {
    notes.push(
      `${plural(l.softMasks, "layer mask")} ${l.softMasks === 1 ? "uses" : "use"} Density or Feather, which Image Horse doesn't apply. The ${l.softMasks === 1 ? "mask came" : "masks came"} in at full strength with hard edges, so those layers may look different.`,
    );
  }
  if (l.styles.size) {
    const names = [...l.styles].sort().join(", ");
    notes.push(`Some layer styles aren't in Image Horse (${names}). They were dropped, so those layers may look different.`);
  }
  if (l.groupOpacity) {
    notes.push(
      `${plural(l.groupOpacity, "group")} had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter.`,
    );
  }
  if (l.clipped) notes.push(`${plural(l.clipped, "clipped layer")} came in unclipped.`);
  if (l.adjustments) notes.push(`${plural(l.adjustments, "adjustment layer")} ${l.adjustments === 1 ? "was" : "were"} dropped; they hold settings, not pixels.`);
  if (l.text) notes.push(`${plural(l.text, "text layer")} came in as pixels, so the text can't be edited.`);
  if (l.smartObjects) notes.push(`${plural(l.smartObjects, "smart object")} came in as pixels.`);
  return notes;
}

/** 16-bit sample → 8-bit, rounded: 65535 / 257 = 255 exactly. */
const to8 = (v: number) => Math.round(v / 257);

/** A PixelData from ag-psd as straight 8-bit RGBA: the same bytes for an 8-bit
 *  file, a rounded copy for a 16-bit one. 32-bit is refused before this is
 *  reached (see `checkStructure`). */
function rgba8(p: PixelData): Uint8Array {
  const d = p.data;
  if (d instanceof Uint8Array || d instanceof Uint8ClampedArray) {
    return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  }
  if (d instanceof Uint16Array) {
    const out = new Uint8Array(d.length);
    for (let i = 0; i < d.length; i++) out[i] = to8(d[i]);
    return out;
  }
  throw new PsdError("This PSD's pixels aren't 8-bit or 16-bit, and Image Horse reads only those.");
}

/** Put a layer's pixels into a full-canvas plane at its offset, clipped to the
 *  canvas. PSD layers carry offsets and can hang off the edge; the app's
 *  layers are full-canvas. */
function placeOnCanvas(width: number, height: number, layer: Layer): Uint8Array {
  const out = new Uint8Array(width * height * 4);
  const img = layer.imageData;
  if (!img || img.width === 0 || img.height === 0) return out;
  const left = layer.left ?? 0;
  const top = layer.top ?? 0;
  const x0 = Math.max(0, left);
  const y0 = Math.max(0, top);
  const x1 = Math.min(width, left + img.width);
  const y1 = Math.min(height, top + img.height);
  if (x1 <= x0 || y1 <= y0) return out;
  const rowSamples = (x1 - x0) * 4;
  const d16 = img.data instanceof Uint16Array ? img.data : null;
  // An 8-bit layer is copied row by row; a 16-bit one is rounded as it is
  // placed, so no 8-bit copy of the whole rectangle is made first.
  const src = d16 ? null : rgba8(img);
  for (let y = y0; y < y1; y++) {
    const s = ((y - top) * img.width + (x0 - left)) * 4;
    const d = (y * width + x0) * 4;
    if (src) out.set(src.subarray(s, s + rowSamples), d);
    else for (let k = 0; k < rowSamples; k++) out[d + k] = to8(d16![s + k]);
  }
  return out;
}

/** The mask a layer keeps: its user mask, if it has one and it is on. In a
 *  layer with a vector mask as well, ag-psd's `mask` is the RENDERED vector
 *  mask (`fromVectorData`) and the user mask is `realMask`. A mask with an
 *  empty rectangle is all `defaultColor`: kept when that hides the layer
 *  (Photoshop's "Hide All"), skipped when it reveals everything. */
function userMask(node: Layer) {
  const m = node.mask?.fromVectorData ? node.realMask : node.mask;
  if (!m || m.disabled) return null;
  return area(m) > 0 || (m.defaultColor ?? 0) < 128 ? m : null;
}

/** Density below 100% or a feather, set in Photoshop's Properties panel. ag-psd
 *  reads both but does not apply them to the samples, and neither does the
 *  engine: the mask comes in at full strength with hard edges. (The values
 *  sit on `mask` even when the user mask is `realMask`.) */
function softMask(node: Layer): boolean {
  return (node.mask?.userMaskDensity ?? 1) < 1 || (node.mask?.userMaskFeather ?? 0) > 0;
}

/** A layer mask as a full-canvas plane, one byte per pixel (255 = revealed).
 *  Outside its own rectangle a PSD mask is its `defaultColor` (0 or 255); an
 *  empty rectangle is that color everywhere. Its rectangle is in canvas
 *  coordinates unless the mask is flagged "position relative to layer", when
 *  it is offset by the layer's own corner. The mask is gray, so its first
 *  channel is the value. */
function maskOnCanvas(
  width: number,
  height: number,
  m: NonNullable<ReturnType<typeof userMask>>,
  layer: { left?: number; top?: number },
): Uint8Array | null {
  const fill = (m.defaultColor ?? 0) >= 128 ? 255 : 0;
  const img = m.imageData;
  if (!img || img.width === 0 || img.height === 0) return fill === 0 ? new Uint8Array(width * height) : null;
  const out = new Uint8Array(width * height).fill(fill);
  const left = (m.left ?? 0) + (m.positionRelativeToLayer ? (layer.left ?? 0) : 0);
  const top = (m.top ?? 0) + (m.positionRelativeToLayer ? (layer.top ?? 0) : 0);
  const x0 = Math.max(0, left);
  const y0 = Math.max(0, top);
  const x1 = Math.min(width, left + img.width);
  const y1 = Math.min(height, top + img.height);
  const d = img.data;
  const wide = d instanceof Uint16Array;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const v = d[((y - top) * img.width + (x - left)) * 4];
      out[y * width + x] = wide ? to8(v) : v;
    }
  }
  return out;
}

/** The names Photoshop gives the styles in its Layer Style dialog. */
const STYLE_NAMES: Record<string, string> = {
  dropShadow: "Drop Shadow",
  innerShadow: "Inner Shadow",
  outerGlow: "Outer Glow",
  innerGlow: "Inner Glow",
  bevel: "Bevel & Emboss",
  satin: "Satin",
  stroke: "Stroke",
  gradientOverlay: "Gradient Overlay",
  patternOverlay: "Pattern Overlay",
};

const isOn = (e: { enabled?: boolean } | undefined) => Boolean(e) && e!.enabled !== false;

/**
 * The layer's Color Overlay, when the engine can hold it: exactly one, on, in
 * Normal mode, in RGB. Every other style that is on is named in `losses`, and
 * so is a Color Overlay the engine can't hold.
 */
function overlayOf(node: Layer, losses: Losses): LayeredOverlay | null {
  const fx = node.effects;
  if (!fx || fx.disabled) return null;
  for (const [key, name] of Object.entries(STYLE_NAMES)) {
    const v = fx[key as keyof typeof fx];
    const list = Array.isArray(v) ? v : v && typeof v === "object" ? [v] : [];
    if (list.some((e) => isOn(e as { enabled?: boolean }))) losses.styles.add(name);
  }
  const fills = (fx.solidFill ?? []).filter(isOn);
  if (fills.length === 0) return null;
  const [fill] = fills;
  const c = fill.color as { r?: number; g?: number; b?: number; fr?: number; fg?: number; fb?: number } | undefined;
  const rgb =
    c && c.r !== undefined && c.g !== undefined && c.b !== undefined
      ? [c.r, c.g, c.b]
      : c && c.fr !== undefined && c.fg !== undefined && c.fb !== undefined
        ? [c.fr * 255, c.fg * 255, c.fb * 255]
        : null;
  const normal = !fill.blendMode || fill.blendMode === "normal";
  if (fills.length > 1 || !normal || !rgb) {
    losses.styles.add(normal ? "Color Overlay" : `Color Overlay in ${fill.blendMode} mode`);
    return null;
  }
  const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
  return { r: byte(rgb[0]), g: byte(rgb[1]), b: byte(rgb[2]), opacity: clamp01(fill.opacity ?? 1) };
}

/** Walk the layer tree bottom-first and flatten it into the app's stack.
 *  A hidden group hides everything in it, and a group's opacity multiplies
 *  into its children's: the closest a flat stack gets to what the folder did.
 *  Empty layers are KEPT: they count toward the budget like any other, and a
 *  PSD with a layer always has something to restore. */
function flatten(
  nodes: Layer[],
  psd: Psd,
  losses: Losses,
  out: LayeredLayer[],
  parentVisible: boolean,
  parentOpacity: number,
): void {
  for (const node of nodes) {
    const visible = parentVisible && !node.hidden;
    const opacity = parentOpacity * clamp01(node.opacity ?? 1);
    if (node.children) {
      losses.groups++;
      // A group's mask and styles are dropped with the folder: its children
      // come in unmasked and unstyled. Counted before moving on to them.
      if (hasMask(node)) losses.groupMasks++;
      if (node.opacity !== undefined && node.opacity < 1 && visible) losses.groupOpacity++;
      // A group's styles go too. overlayOf names every one it can't keep; a
      // Color Overlay it COULD keep on a layer is named here instead.
      if (overlayOf(node, losses)) losses.styles.add("Color Overlay on a group");
      if (node.blendMode && node.blendMode !== "pass through" && node.blendMode !== "normal") {
        losses.blendModes.add(node.blendMode);
      }
      flatten(node.children, psd, losses, out, visible, opacity);
      continue;
    }
    if (node.adjustment) {
      losses.adjustments++;
      continue;
    }
    if (node.blendMode && node.blendMode !== "normal") losses.blendModes.add(node.blendMode);
    if (node.vectorMask || node.mask?.fromVectorData) losses.vectorMasks++;
    const um = node.mask?.fromVectorData ? node.realMask : node.mask;
    if (um?.disabled && um.imageData) losses.disabledMasks++;
    if (node.clipping) losses.clipped++;
    if (node.text) losses.text++;
    if (node.placedLayer) losses.smartObjects++;
    const kept = userMask(node);
    if (kept && softMask(node)) losses.softMasks++;
    out.push({
      name: node.name?.trim() || `Layer ${out.length + 1}`,
      visible,
      opacity,
      rgba: placeOnCanvas(psd.width, psd.height, node),
      mask: kept ? maskOnCanvas(psd.width, psd.height, kept, node) : null,
      overlay: overlayOf(node, losses),
    });
    // The decoded rectangles are copied into the planes; let them go now
    // rather than at the end of the read.
    node.imageData = undefined;
    if (node.mask) node.mask.imageData = undefined;
    if (node.realMask) node.realMask.imageData = undefined;
  }
}

/** Any mask the stack cannot keep: raster, the vector-derived real one, or vector. */
function hasMask(node: Layer): boolean {
  return Boolean(node.mask?.imageData || node.realMask?.imageData || node.vectorMask);
}

function clamp01(x: number): number {
  return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 1;
}

function hasSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && SIGNATURE.every((b, i) => bytes[i] === b);
}

/** A color mode ag-psd cannot read gets a sentence that says what to do,
 *  not ag-psd's "Color mode not supported". Read from the header itself
 *  (bytes 24..25), before ag-psd sees the file. */
function refuseColorMode(bytes: Uint8Array): void {
  if (bytes.length < 26) return; // too short: ag-psd says it couldn't be read
  const mode = (bytes[24] << 8) | bytes[25];
  if (READABLE_COLOR_MODES.has(mode)) return;
  const name = COLOR_MODE_NAMES[mode] ?? `color mode ${mode}`;
  throw new PsdError(
    `This PSD is ${name}. Image Horse reads RGB and grayscale PSDs: in Photoshop, Image › Mode › RGB Color, then save a copy.`,
  );
}

/** ag-psd's own errors, as one sentence. Its limit error becomes "too large". */
function readOrRefuse(ag: AgPsd, bytes: Uint8Array, opts: ReadOptions): Psd {
  try {
    return ag.readPsd(bytes, opts);
  } catch (e) {
    if (e instanceof PsdError) throw e;
    const why = e instanceof Error ? e.message : String(e);
    if (/memory limit/i.test(why)) {
      throw new PsdError(`This PSD is too large to open: it needs more than ${formatMB(opts.totalMemoryLimit ?? 0)}.`);
    }
    throw new PsdError(`This PSD couldn't be read: ${why}`);
  }
}

interface ReadPsdOptions {
  /** Bytes; defaults to PSD_MEMORY_CAP. Tests pass a small one. */
  memoryCap?: number;
}

export async function readPsdDocument(bytes: Uint8Array, opts: ReadPsdOptions = {}): Promise<LayeredDocument> {
  if (!hasSignature(bytes)) {
    throw new PsdError("Not a Photoshop file. A .psd starts with “8BPS”, and this one doesn't.");
  }
  refuseColorMode(bytes);
  const cap = opts.memoryCap ?? PSD_MEMORY_CAP;
  const ag = await loadAgPsd();
  const base: ReadOptions = {
    useImageData: true,
    skipThumbnail: true,
    skipLinkedFilesData: true,
    // ag-psd's default is 2 GB. Pattern blocks that pass it are skipped by
    // ag-psd (as long as `throwForMissingFeatures` stays off, which it must:
    // on, it would refuse every file using a feature ag-psd doesn't read).
    totalMemoryLimit: cap,
  };

  // Pass 1: structure only. Not pixel-free (pattern blocks still decode), but
  // the decoder limit above bounds it.
  const structure = readOrRefuse(ag, bytes, {
    ...base,
    skipLayerImageData: true,
    skipCompositeImageData: true,
  });
  checkStructure(structure, cap);

  // Pass 2: the pixels. ag-psd 31.0.2 can't take the white matte off a
  // 16-bit merged image that has its own transparency ("bitsPerChannel Not
  // supproted", psdReader.js readImageData): such a file is read again
  // without the merged image, and the layers stand in for it.
  const sixteen = structure.bitsPerChannel === 16;
  let psd: Psd;
  try {
    psd = readOrRefuse(ag, bytes, base);
  } catch (e) {
    if (!sixteen || !(e instanceof PsdError) || !/bitsPerChannel/.test(e.message)) throw e;
    psd = readOrRefuse(ag, bytes, { ...base, skipCompositeImageData: true });
  }

  const notes: string[] = [];
  if (sixteen) notes.push("This PSD is 16-bit. It was opened as 8-bit, so very smooth gradients may show steps.");
  const mode = psd.colorMode ?? COLOR_MODE_RGB;
  if (mode !== COLOR_MODE_RGB) {
    notes.push(`This PSD is ${COLOR_MODE_NAMES[mode] ?? "not RGB"}. It was converted to RGB, so colors may shift.`);
  }

  const losses: Losses = {
    groups: 0,
    blendModes: new Set(),
    groupMasks: 0,
    vectorMasks: 0,
    disabledMasks: 0,
    softMasks: 0,
    styles: new Set(),
    clipped: 0,
    adjustments: 0,
    text: 0,
    smartObjects: 0,
    groupOpacity: 0,
  };
  const layers: LayeredLayer[] = [];
  flatten(psd.children ?? [], psd, losses, layers, true, 1);

  // `rgba8` is a view for 8-bit (copied here, the decoded buffer is ag-psd's)
  // and already a copy for 16-bit.
  const composite =
    psd.imageData && psd.imageData.width === psd.width && psd.imageData.height === psd.height
      ? sixteen
        ? rgba8(psd.imageData)
        : rgba8(psd.imageData).slice()
      : null;

  // A flat PSD (saved with no layers, or "Flatten Image") is just its merged
  // image. It still opens: as one layer.
  if (layers.length === 0) {
    if (!composite) throw new PsdError("This PSD has no layers and no image Image Horse can read.");
    layers.push({ name: "Background", visible: true, opacity: 1, rgba: composite.slice() });
  }

  notes.push(...lossNotes(losses));
  return {
    width: psd.width,
    height: psd.height,
    layers,
    activeIndex: null,
    composite,
    notes,
    changedLook: looksDifferent(losses),
  };
}

/** A full-canvas mask as the gray RGBA ag-psd writes from (it reads the first
 *  channel). Covers the whole canvas with 255 outside, so every reader sees
 *  exactly the engine's mask. */
function maskForWrite(mask: Uint8Array, width: number, height: number): Layer["mask"] {
  const data = new Uint8ClampedArray(mask.length * 4);
  for (let i = 0; i < mask.length; i++) {
    const v = mask[i];
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  return { top: 0, left: 0, bottom: height, right: width, defaultColor: 255, imageData: { width, height, data } };
}

/** The engine's Color Overlay as Photoshop's: one Solid Fill effect, on, Normal. */
function overlayForWrite(o: LayeredOverlay): Layer["effects"] {
  return {
    solidFill: [
      {
        present: true,
        showInDialog: true,
        enabled: true,
        blendMode: "normal",
        color: { r: o.r, g: o.g, b: o.b },
        opacity: clamp01(o.opacity),
      },
    ],
  };
}

export async function writePsdDocument(doc: LayeredDocument): Promise<Uint8Array> {
  const { width, height } = doc;
  const plane = width * height * 4;
  for (const l of doc.layers) {
    if (l.rgba.length !== plane) throw new PsdError(`Layer “${l.name}” is not ${width}×${height}.`);
    if (l.mask && l.mask.length !== width * height) {
      throw new PsdError(`Layer “${l.name}” has a mask that is not ${width}×${height}.`);
    }
  }
  const ag = await loadAgPsd();
  const asPixels = (rgba: Uint8Array): PixelData => ({
    width,
    height,
    data: new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength),
  });
  const psd: Psd = {
    width,
    height,
    channels: 3,
    bitsPerChannel: 8,
    colorMode: COLOR_MODE_RGB,
    // Bottom-first in, bottom-first out: the same order ag-psd reads back.
    children: doc.layers.map((l) => ({
      name: l.name,
      hidden: !l.visible,
      opacity: clamp01(l.opacity),
      blendMode: "normal",
      left: 0,
      top: 0,
      imageData: asPixels(l.rgba),
      ...(l.mask ? { mask: maskForWrite(l.mask, width, height) } : {}),
      ...(l.overlay ? { effects: overlayForWrite(l.overlay) } : {}),
    })),
    // Photoshop and every other reader show this merged image first, and some
    // show only it, so it must match what Image Horse shows.
    imageData: asPixels(doc.composite ?? compositeLayers(doc)),
  };
  return ag.writePsdUint8Array(psd, {
    generateThumbnail: false,
    // Each layer is written as the box its pixels occupy, not the whole canvas.
    trimImageData: true,
    // Keep the bottom layer a layer. Without this an opaque bottom layer is
    // written as Photoshop's locked "Background".
    noBackground: true,
  });
}
