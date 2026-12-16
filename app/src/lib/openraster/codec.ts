// OpenRaster (.ora) as a layered codec: bytes ⇄ LayeredDocument, as lib/psd is
// for Photoshop. It never sees the engine: export reads the live document out
// through `captureLayeredDocument` (which leaves the photo, its history and
// its live text and shapes exactly as they were), and open rebuilds it through
// `importLayeredAsNewPhoto`, so .ora has the same capture guards, restore
// burst and gallery-full and race guards as PSD. Pixels are encoded and
// decoded by the caller's `PngEncode` / `PngDecode`: the engine's own in the app, the built
// pkg in tests.
//
// What a .ora carries (docs/07-OpenRaster.md):
//   - every layer at the canvas size, top-first in stack.xml, with name,
//     opacity, visibility and Image Horse's active-layer marker
//   - live text and shapes as pixels in their layer (the open photo keeps
//     them live)
//   - a layer's mask and Color Overlay twice over: drawn into the layer's
//     `src`, so Krita, GIMP and MyPaint show what Image Horse shows, and as
//     `imagehorse:` attributes naming the unstyled pixels, the mask PNG and
//     the overlay's color, so Image Horse opens the style editable again
//   - mergedimage.png and a thumbnail, as the spec asks
import type JSZip from "jszip";
import type { LayeredDocument, LayeredLayer, LayeredOverlay } from "@/lib/layered/document";
import { bakeLayerStyle, compositeLayers } from "@/lib/layered/document";
import { buildStackXml, parseStackXml } from "./stackXml";
import type { OraLayerMeta } from "./types";
import { ORA_MAX_LAYERS, ORA_MAX_SIDE, ORA_MEMORY_CAP, ORA_MIME, OraError } from "./format";

export type PngEncode = (rgba: Uint8Array, width: number, height: number) => Uint8Array | Promise<Uint8Array>;
export type PngDecode = (png: Uint8Array) => Promise<{ rgba: Uint8Array; w: number; h: number }>;

const THUMBNAIL_MAX_PX = 256;

function hex(o: LayeredOverlay): string {
  const b = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${b(o.r)}${b(o.g)}${b(o.b)}`;
}

/** The mask as RGBA for the PNG encoder: gray, opaque. Read back by its red channel. */
function maskAsRgba(mask: Uint8Array): Uint8Array {
  const out = new Uint8Array(mask.length * 4);
  for (let i = 0; i < mask.length; i++) {
    const m = mask[i];
    out[i * 4] = m;
    out[i * 4 + 1] = m;
    out[i * 4 + 2] = m;
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Box-averaged downscale so the long side is at most `max`, for Thumbnails/. */
export function thumbnailOf(
  rgba: Uint8Array,
  width: number,
  height: number,
  max = THUMBNAIL_MAX_PX,
): { rgba: Uint8Array; w: number; h: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const out = new Uint8Array(w * h * 4);
  for (let ty = 0; ty < h; ty++) {
    const y0 = Math.floor((ty * height) / h);
    const y1 = Math.max(y0 + 1, Math.floor(((ty + 1) * height) / h));
    for (let tx = 0; tx < w; tx++) {
      const x0 = Math.floor((tx * width) / w);
      const x1 = Math.max(x0 + 1, Math.floor(((tx + 1) * width) / w));
      // Alpha-weighted, so a transparent pixel does not darken its neighbours.
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * width + x) * 4;
          const pa = rgba[i + 3];
          r += rgba[i] * pa;
          g += rgba[i + 1] * pa;
          b += rgba[i + 2] * pa;
          a += pa;
          n++;
        }
      }
      const o = (ty * w + tx) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
      }
      out[o + 3] = Math.round(a / n);
    }
  }
  return { rgba: out, w, h };
}

/** Write `doc` as a .ora. Layers are written at the canvas size, x = y = 0. */
export async function encodeOra(doc: LayeredDocument, encode: PngEncode): Promise<Blob> {
  const { width, height } = doc;
  const plane = width * height;
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  // Must be the very first entry in the archive, uncompressed: OpenRaster
  // readers sniff it before parsing anything else.
  zip.file("mimetype", ORA_MIME, { compression: "STORE" });

  // stack.xml is top-first; file names keep the engine's bottom-first index
  // (the `src` attribute is what ties a <layer> to its PNG).
  const metas: OraLayerMeta[] = [];
  let activeTopFirst: number | null = null;
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const layer = doc.layers[i];
    const src = `data/layer${i}.png`;
    const meta: OraLayerMeta = { name: layer.name, opacity: layer.opacity, visible: layer.visible, src, x: 0, y: 0 };
    const mask = layer.mask && layer.mask.length === plane ? layer.mask : null;
    const overlay = layer.overlay ?? null;
    if (mask || overlay) {
      meta.raw = `data/layer${i}-raw.png`;
      zip.file(meta.raw, await encode(layer.rgba, width, height));
      if (mask) {
        meta.mask = `data/layer${i}-mask.png`;
        zip.file(meta.mask, await encode(maskAsRgba(mask), width, height));
      }
      if (overlay) {
        meta.overlay = hex(overlay);
        meta.overlayOpacity = overlay.opacity;
      }
    }
    zip.file(src, await encode(bakeLayerStyle(layer, plane), width, height));
    if (doc.activeIndex === i) activeTopFirst = metas.length;
    metas.push(meta);
  }
  zip.file("stack.xml", buildStackXml({ width, height, layers: metas, activeIndex: activeTopFirst }));

  const merged = doc.composite ?? compositeLayers(doc);
  zip.file("mergedimage.png", await encode(merged, width, height));
  const thumb = thumbnailOf(merged, width, height);
  zip.file("Thumbnails/thumbnail.png", await encode(thumb.rgba, thumb.w, thumb.h));

  return zip.generateAsync({ type: "blob", mimeType: ORA_MIME });
}

/** `rgba` (w×h) placed at (x, y) on a transparent canvas, clipped to it. */
function placeOnCanvas(
  rgba: Uint8Array,
  w: number,
  h: number,
  x: number,
  y: number,
  width: number,
  height: number,
): Uint8Array {
  if (x === 0 && y === 0 && w === width && h === height) return rgba;
  const out = new Uint8Array(width * height * 4);
  const left = Math.max(0, x);
  const right = Math.min(width, x + w);
  if (right <= left) return out;
  for (let row = Math.max(0, y); row < Math.min(height, y + h); row++) {
    const from = ((row - y) * w + (left - x)) * 4;
    out.set(rgba.subarray(from, from + (right - left) * 4), (row * width + left) * 4);
  }
  return out;
}

async function readPng(zip: JSZip, path: string | undefined, decode: PngDecode) {
  const entry = path ? zip.file(path) : null;
  if (!entry) return null;
  try {
    return await decode(await entry.async("uint8array"));
  } catch {
    return null;
  }
}

/**
 * The layer's editable style, when Image Horse wrote one and every part of it
 * reads at the canvas size; else null, and the caller keeps the styled `src`.
 * All or nothing: unstyled pixels without their mask would show what the mask
 * hid.
 */
async function readStyle(
  zip: JSZip,
  meta: OraLayerMeta,
  width: number,
  height: number,
  decode: PngDecode,
): Promise<Pick<LayeredLayer, "rgba" | "mask" | "overlay"> | null | "broken"> {
  if (!meta.raw) return null;
  const raw = await readPng(zip, meta.raw, decode);
  if (!raw || raw.w !== width || raw.h !== height) return "broken";
  let mask: Uint8Array | null = null;
  if (meta.mask) {
    const m = await readPng(zip, meta.mask, decode);
    if (!m || m.w !== width || m.h !== height) return "broken";
    mask = new Uint8Array(width * height);
    for (let i = 0; i < mask.length; i++) mask[i] = m.rgba[i * 4];
  }
  let overlay: LayeredOverlay | null = null;
  if (meta.overlay) {
    const byte = (k: number) => parseInt(meta.overlay!.slice(k, k + 2), 16);
    overlay = { r: byte(1), g: byte(3), b: byte(5), opacity: meta.overlayOpacity ?? 1 };
  }
  return { rgba: raw.rgba, mask, overlay };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Read a .ora into a LayeredDocument. Throws `OraError` for a file it refuses. */
export async function decodeOra(file: Blob | Uint8Array, decode: PngDecode): Promise<LayeredDocument> {
  const { default: JSZip } = await import("jszip");
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new OraError("It is not a .ora file (not a zip archive).");
  }
  const mimetype = (await zip.file("mimetype")?.async("string"))?.trim();
  if (mimetype !== ORA_MIME) {
    throw new OraError(mimetype ? `It is not a .ora file (its type is "${mimetype}").` : "It is not a .ora file (no mimetype entry).");
  }
  const stackXml = await zip.file("stack.xml")?.async("string");
  if (!stackXml) throw new OraError("The file has no stack.xml.");
  let stack;
  try {
    stack = parseStackXml(stackXml);
  } catch (err) {
    throw new OraError(err instanceof Error ? err.message : "Its stack.xml can't be read.");
  }
  const { width, height } = stack;
  if (!(width > 0 && height > 0)) throw new OraError("Its stack.xml gives no canvas size.");
  if (width > ORA_MAX_SIDE || height > ORA_MAX_SIDE) {
    throw new OraError(`It is ${width}×${height}. Image Horse opens up to ${ORA_MAX_SIDE.toLocaleString("en-US")} px a side.`);
  }
  if (stack.layers.length > ORA_MAX_LAYERS) {
    throw new OraError(`It has ${stack.layers.length} layers. Image Horse opens up to ${ORA_MAX_LAYERS}.`);
  }
  // Each layer is a full-canvas plane here and again in the engine, styled
  // layers twice over, plus the merged image.
  const planes = stack.layers.reduce((n, l) => n + (l.raw ? 2 : 1), 1);
  if (planes * width * height * 4 > ORA_MEMORY_CAP) {
    throw new OraError("It is too large to open here: its layers would not fit in memory.");
  }

  const notes: string[] = [];
  let missing = 0;
  let unstyled = 0;
  const layers: LayeredLayer[] = [];
  let activeIndex: number | null = null;
  // stack.xml is top-first; a LayeredDocument is bottom-first.
  for (let t = stack.layers.length - 1; t >= 0; t--) {
    const meta = stack.layers[t];
    const pixels = await readPng(zip, meta.src, decode);
    const style = await readStyle(zip, meta, width, height, decode);
    if (!pixels && (style === null || style === "broken")) {
      missing++;
      continue;
    }
    if (style === "broken") unstyled++;
    if (stack.activeIndex === t) activeIndex = layers.length;
    const base = { name: meta.name, visible: meta.visible, opacity: Math.min(1, Math.max(0, meta.opacity)) };
    if (style && style !== "broken") {
      layers.push({ ...base, ...style });
    } else {
      layers.push({ ...base, rgba: placeOnCanvas(pixels!.rgba, pixels!.w, pixels!.h, meta.x, meta.y, width, height) });
    }
  }
  if (missing) notes.push(`${plural(missing, "layer")} could not be read and ${missing === 1 ? "was" : "were"} left out.`);
  if (unstyled) {
    notes.push(`${plural(unstyled, "layer")} came in as ${unstyled === 1 ? "it looks" : "they look"}: ${unstyled === 1 ? "its" : "their"} mask or Color Overlay could not be read back as editable.`);
  }
  if (stack.blendModes) {
    notes.push(`${plural(stack.blendModes, "layer")} lost ${stack.blendModes === 1 ? "its blend mode" : "their blend modes"} and ${stack.blendModes === 1 ? "is" : "are"} blended as Normal.`);
  }
  if (stack.groups) notes.push(`${plural(stack.groups, "layer group")} ${stack.groups === 1 ? "was" : "were"} left out: Image Horse opens top-level layers only.`);

  const merged = await readPng(zip, "mergedimage.png", decode);
  const composite = merged && merged.w === width && merged.h === height ? merged.rgba : null;
  return { width, height, layers, activeIndex, composite, notes, changedLook: missing + stack.groups + stack.blendModes > 0 };
}
