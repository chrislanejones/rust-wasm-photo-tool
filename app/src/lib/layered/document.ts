// The one shape a layered format speaks: a layered document as plain bytes.
//
// A layered codec (the built-in PSD in lib/psd, or a format plugin in
// lib/plugins) never sees the engine. It turns a file
// into THIS and this into a file, and `bridge.ts` is the only code that moves
// a LayeredDocument in and out of the wasm engine. So a new format is a pure
// codec — testable in node with a Uint8Array, no wasm, no React — and the
// engine's restore API has exactly one caller per direction whatever the
// number of formats grows to.
//
// Everything is full-canvas RGBA, bottom-first, opacity 0..1 — the engine's
// own conventions (`push_restored_layer`, `get_layers()`), chosen so the
// bridge does no reordering. A format whose layers carry offsets (PSD does)
// resolves them into the canvas on the way IN; on the way OUT every layer is
// written at the canvas size.

import type { FileMessage } from "@/lib/fileMessage";

/** A Color Overlay layer style: the layer's pixels (and its drawn-in shapes
 *  and text) tinted toward one color, under the mask. The engine's
 *  `set_layer_color_overlay`, and Photoshop's Color Overlay in Normal mode. */
export interface LayeredOverlay {
  /** 0..255. */
  r: number;
  g: number;
  b: number;
  /** 0..1. */
  opacity: number;
}

/** One layer, as the engine holds it: a full-canvas RGBA plane. */
export interface LayeredLayer {
  name: string;
  visible: boolean;
  /** 0..1. */
  opacity: number;
  /** `width * height * 4` bytes, straight RGBA, un-premultiplied. */
  rgba: Uint8Array;
  /** The layer mask, full canvas: `width * height` bytes, 255 = revealed,
   *  0 = hidden. Absent or null: no mask. Optional, so a codec that knows no
   *  masks (a plugin written before them) still type-checks. */
  mask?: Uint8Array | null;
  /** The layer's Color Overlay style. Absent or null: none. */
  overlay?: LayeredOverlay | null;
}

export interface LayeredDocument {
  width: number;
  height: number;
  /** BOTTOM-FIRST, index 0 is the bottom of the stack. */
  layers: LayeredLayer[];
  /** Index into `layers` of the active layer, or null when the format has no
   *  such notion (PSD does not). The bridge falls back to the top layer. */
  activeIndex: number | null;
  /** The file's own flattened image, full-canvas RGBA, when it carried one.
   *  Null means "compose it yourself" (`compositeLayers`). */
  composite: Uint8Array | null;
  /** What did not survive, in words the toast can show: a blend mode the app
   *  lacks, a group flattened, a mask dropped. Empty when nothing was lost.
   *  A built-in codec gives a message to put in the reader's language; a
   *  plugin gives plain text, shown as it is. */
  notes: (FileMessage | string)[];
  /** True when something that changes how the picture LOOKS was lost (a blend
   *  mode, a layer style, a clipped layer...), as opposed to something that
   *  only changes how it is built (a folder, editable text). With a
   *  `composite`, the open offers the file's own merged image instead. */
  changedLook?: boolean;
}

/**
 * Source-over composite of the visible layers, bottom to top, each at its
 * opacity — the fallback when a file has no merged image of its own. Deliberately
 * the plainest possible compositor: Normal blend only, un-premultiplied in and
 * out. It is a preview for the gallery tile and the first flat layer; the
 * engine re-composites the real stack the moment the layers are restored.
 */
export function compositeLayers(doc: LayeredDocument): Uint8Array {
  const n = doc.width * doc.height;
  // Premultiplied float accumulators keep the math exact-enough across many
  // layers; converted back once at the end.
  const pr = new Float32Array(n);
  const pg = new Float32Array(n);
  const pb = new Float32Array(n);
  const pa = new Float32Array(n);
  for (const layer of doc.layers) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const src = layer.rgba;
    const op = Math.min(1, layer.opacity);
    // The engine's order (render_layer): overlay on the pixels, then the mask.
    const ov = layer.overlay;
    const ow = ov ? Math.min(1, Math.max(0, ov.opacity)) : 0;
    const mask = layer.mask && layer.mask.length === n ? layer.mask : null;
    for (let i = 0; i < n; i++) {
      const a = (src[i * 4 + 3] / 255) * op * (mask ? mask[i] / 255 : 1);
      if (a === 0) continue;
      let r = src[i * 4];
      let g = src[i * 4 + 1];
      let b = src[i * 4 + 2];
      if (ov && ow > 0) {
        r = r * (1 - ow) + ov.r * ow;
        g = g * (1 - ow) + ov.g * ow;
        b = b * (1 - ow) + ov.b * ow;
      }
      const inv = 1 - a;
      pr[i] = r * a + pr[i] * inv;
      pg[i] = g * a + pg[i] * inv;
      pb[i] = b * a + pb[i] * inv;
      pa[i] = a + pa[i] * inv;
    }
  }
  const out = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = pa[i];
    if (a === 0) continue;
    out[i * 4] = Math.round(pr[i] / a);
    out[i * 4 + 1] = Math.round(pg[i] / a);
    out[i * 4 + 2] = Math.round(pb[i] / a);
    out[i * 4 + 3] = Math.round(a * 255);
  }
  return out;
}

/**
 * The layer as it LOOKS: its Color Overlay, then its mask, drawn into a copy
 * of its pixels. The engine's own order and integer math (`apply_color_overlay`
 * and the mask step of `render_layer`, src/layer.rs), so a format with no
 * styles of its own (OpenRaster) shows the same pixels the engine composites.
 * The same buffer back when the layer has neither.
 */
export function bakeLayerStyle(layer: LayeredLayer, plane: number): Uint8Array {
  const ov = layer.overlay;
  const ow = ov ? Math.round(Math.min(1, Math.max(0, ov.opacity)) * 255) : 0;
  const mask = layer.mask && layer.mask.length === plane ? layer.mask : null;
  if (ow === 0 && !mask) return layer.rgba;
  const out = layer.rgba.slice();
  if (ov && ow > 0) {
    const inv = 255 - ow;
    const src = [ov.r * ow, ov.g * ow, ov.b * ow];
    for (let i = 0; i < out.length; i += 4) {
      if (out[i + 3] === 0) continue;
      for (let c = 0; c < 3; c++) out[i + c] = Math.floor((out[i + c] * inv + src[c] + 127) / 255);
    }
  }
  if (mask) {
    for (let i = 0; i < plane; i++) out[i * 4 + 3] = Math.floor((out[i * 4 + 3] * mask[i] + 127) / 255);
  }
  return out;
}

/** Every buffer a document's planes live in, once each: the transfer list
 *  when a document crosses to or from a worker (workers/psd.worker.ts). A
 *  transfer DETACHES them on the sending side. */
export function documentBuffers(doc: LayeredDocument): ArrayBuffer[] {
  const seen = new Set<ArrayBuffer>();
  const add = (a: Uint8Array | null | undefined) => {
    if (a && a.buffer instanceof ArrayBuffer) seen.add(a.buffer);
  };
  for (const l of doc.layers) {
    add(l.rgba);
    add(l.mask);
  }
  add(doc.composite);
  return [...seen];
}
