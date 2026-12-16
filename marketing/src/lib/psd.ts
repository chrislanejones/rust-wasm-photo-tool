/* Photoshop (.psd) in the browser: read one.
 *
 * The mirror of `encodePsd` in lib/ora.ts, a little wider: 8-bit RGB, layer
 * records with their names, opacity, visibility, blend mode and bounds, raw or
 * RLE (PackBits) channels, layer groups flattened into one stack, and the
 * file's own flattened picture, which stands in for the layers when a file
 * has none. That is what most PSDs are. What it does not read is said in
 * plain words: a 16-bit, CMYK or .psb file is refused with the reason, and a
 * file it can open but not draw exactly (adjustment layers, masks, layer
 * styles) opens with a note saying what is missing. Malformed input throws
 * an Error with a sentence for the page, never a crash.
 *
 * `readPsd` is pure (bytes in, pixels out) so it runs under Node for the
 * tests in scripts/psd.test.mjs. `psdToDoc` turns its result into the
 * viewer's document and is the only part that needs a canvas.
 *
 * The spec: Adobe Photoshop File Formats Specification, "Layer and Mask
 * Information Section". Big-endian throughout.
 */

import { PSD_BLEND, toPng, type OraDoc, type OraLayer } from "./ora.ts";

export interface PsdLayer {
  name: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** The layer's own opacity, 0–1. */
  opacity: number;
  /** The product of every enclosing group's opacity. */
  group: number;
  /** Shown, and every enclosing group shown too. */
  visible: boolean;
  /** The four-character PSD blend key, e.g. "norm", "mul ". */
  blend: string;
  /** Group nesting, 0 at the top level. */
  depth: number;
  /** Its place in the file's layer records, counted from the bottom, 1-based. */
  record: number;
  /** width × height RGBA, or null for an empty layer or one it could not read. */
  rgba: Uint8ClampedArray<ArrayBuffer> | null;
}

export interface PsdFile {
  width: number;
  height: number;
  /** Top layer first, as a layers panel lists them. */
  layers: PsdLayer[];
  /** The file's own flattened picture, width × height RGBA. */
  merged: Uint8ClampedArray<ArrayBuffer> | null;
  /** What was read but is not drawn exactly, one sentence each. */
  notes: string[];
}

const MAX_SIDE = 16384;
const MODES = ["Bitmap", "Grayscale", "Indexed", "RGB", "CMYK", "", "", "Multichannel", "Duotone", "Lab"];

/** PSD blend key → OpenRaster composite-op: `PSD_BLEND` the other way round. */
const OP_FOR: Record<string, string> = Object.fromEntries(Object.entries(PSD_BLEND).map(([op, key]) => [key, op]));
/** Photoshop's modes that have no canvas equivalent, by name for the note. */
const UNDRAWN: Record<string, string> = {
  diss: "Dissolve",
  lbrn: "Linear Burn",
  dkCl: "Darker Color",
  lgCl: "Lighter Color",
  vLit: "Vivid Light",
  lLit: "Linear Light",
  pLit: "Pin Light",
  hMix: "Hard Mix",
  fsub: "Subtract",
  fdiv: "Divide",
};
/** Tagged blocks that make a layer an adjustment or fill layer. */
const ADJUSTMENT = new Set([
  "levl", "curv", "brit", "hue ", "hue2", "blnc", "vibA", "expA", "mixr", "selc", "phfl", "thrs",
  "post", "nvrt", "grdm", "clrL", "blwh", "SoCo", "GdFl", "PtFl",
]);

class Reader {
  p = 0;
  readonly dv: DataView;
  readonly u8: Uint8Array;
  constructor(buf: ArrayBuffer) {
    this.dv = new DataView(buf);
    this.u8 = new Uint8Array(buf);
  }
  get size() {
    return this.u8.length;
  }
  u8at() {
    return this.dv.getUint8(this.p++);
  }
  u16() {
    const v = this.dv.getUint16(this.p);
    this.p += 2;
    return v;
  }
  i16() {
    const v = this.dv.getInt16(this.p);
    this.p += 2;
    return v;
  }
  u32() {
    const v = this.dv.getUint32(this.p);
    this.p += 4;
    return v;
  }
  i32() {
    const v = this.dv.getInt32(this.p);
    this.p += 4;
    return v;
  }
  str(n: number) {
    let s = "";
    for (let i = 0; i < n; i++) s += String.fromCharCode(this.u8at());
    return s;
  }
  /** Move to `to`, which must be inside the file. */
  seek(to: number) {
    if (to > this.size) throw new RangeError("past the end");
    this.p = to;
  }
}

interface Channel {
  id: number;
  len: number;
}

interface LayerRecord {
  top: number;
  left: number;
  bottom: number;
  right: number;
  channels: Channel[];
  blend: string;
  opacity: number;
  clipped: boolean;
  hidden: boolean;
  name: string;
  /** lsct: 1 or 2 opens a group (above its children), 3 closes one. */
  divider: number;
  adjustment: boolean;
  text: boolean;
  effects: boolean;
  masked: boolean;
  rgba: Uint8ClampedArray<ArrayBuffer> | null;
  zip: boolean;
}

/** Undo PackBits into `dst` from `src[p, end)`, at most `n` bytes. Malformed
 *  runs are cut short rather than written past the row. */
function unpackBits(src: Uint8Array, p: number, end: number, dst: Uint8Array, d: number, n: number) {
  const stop = d + n;
  while (d < stop && p < end) {
    const h = src[p++];
    if (h < 128) {
      const c = Math.min(h + 1, stop - d, end - p);
      dst.set(src.subarray(p, p + c), d);
      p += h + 1;
      d += c;
    } else if (h > 128) {
      const c = Math.min(257 - h, stop - d);
      dst.fill(src[p++], d, d + c);
      d += c;
    }
  }
}

/** One plane of `w × h` bytes, raw (0) or RLE (1), starting at `r.p`. RLE
 *  planes that share one table of row lengths (the merged image) pass `rowLens`
 *  and `row0`. */
function readPlane(r: Reader, comp: number, w: number, h: number, end: number, rowLens?: number[], row0 = 0): Uint8Array {
  const out = new Uint8Array(w * h);
  if (comp === 0) {
    out.set(r.u8.subarray(r.p, Math.min(r.p + w * h, end)));
    r.p += w * h;
    return out;
  }
  let lens = rowLens;
  if (!lens) {
    lens = [];
    for (let y = 0; y < h; y++) lens.push(r.u16());
    row0 = 0;
  }
  for (let y = 0; y < h; y++) {
    const len = lens[row0 + y];
    unpackBits(r.u8, r.p, Math.min(r.p + len, end), out, y * w, w);
    r.p += len;
  }
  return out;
}

function readRecord(r: Reader): LayerRecord {
  const top = r.i32();
  const left = r.i32();
  const bottom = r.i32();
  const right = r.i32();
  const n = r.u16();
  const channels: Channel[] = [];
  for (let i = 0; i < n; i++) channels.push({ id: r.i16(), len: r.u32() });
  if (r.str(4) !== "8BIM") throw new Error("A layer record is damaged: its blend mode signature is missing.");
  const blend = r.str(4);
  const opacity = r.u8at() / 255;
  const clipped = r.u8at() === 1;
  const flags = r.u8at();
  r.u8at(); // filler
  const extraEnd = r.p + 4 + r.u32();
  const maskLen = r.u32();
  r.seek(r.p + maskLen);
  r.seek(r.p + 4 + r.u32()); // blending ranges
  const nameLen = r.u8at();
  let name = r.str(nameLen);
  r.seek(r.p + ((4 - ((nameLen + 1) % 4)) % 4));

  const rec: LayerRecord = {
    top,
    left,
    bottom,
    right,
    channels,
    blend,
    opacity,
    clipped,
    hidden: (flags & 2) !== 0,
    name,
    divider: 0,
    adjustment: false,
    text: false,
    effects: false,
    masked: maskLen > 0 && channels.some((c) => c.id < -1),
    rgba: null,
    zip: false,
  };
  // Tagged blocks: the Unicode name, the group markers, and what makes a layer
  // something other than pixels.
  while (r.p + 12 <= extraEnd) {
    const sig = r.str(4);
    if (sig !== "8BIM" && sig !== "8B64") break;
    const key = r.str(4);
    const len = r.u32();
    const start = r.p;
    if (key === "luni" && len >= 4) {
      const count = r.u32();
      let s = "";
      for (let i = 0; i < count && r.p + 2 <= start + len; i++) s += String.fromCharCode(r.u16());
      name = s.replace(/\0+$/, "");
    } else if ((key === "lsct" || key === "lsdk") && len >= 4) {
      rec.divider = r.u32();
    } else if (ADJUSTMENT.has(key)) {
      rec.adjustment = true;
    } else if (key === "TySh" || key === "tySh") {
      rec.text = true;
    } else if (key === "lfx2" || key === "lrFX") {
      rec.effects = true;
    }
    r.seek(start + len + (len % 2));
  }
  rec.name = name || "Layer";
  r.seek(extraEnd);
  return rec;
}

/** The layer info block: the count, the records, then every channel's pixels. */
function readLayerInfo(r: Reader, end: number): { recs: LayerRecord[]; mergedAlpha: boolean } {
  const count = r.i16();
  const recs: LayerRecord[] = [];
  for (let i = 0; i < Math.abs(count); i++) recs.push(readRecord(r));
  for (const rec of recs) {
    const w = rec.right - rec.left;
    const h = rec.bottom - rec.top;
    const planes = new Map<number, Uint8Array>();
    for (const ch of rec.channels) {
      const start = r.p;
      const stop = Math.min(start + ch.len, end);
      if (ch.len >= 2 && w > 0 && h > 0 && ch.id >= -1 && ch.id <= 2) {
        const comp = r.u16();
        if (comp === 0 || comp === 1) planes.set(ch.id, readPlane(r, comp, w, h, stop));
        else rec.zip = true;
      }
      r.seek(Math.min(start + ch.len, r.size));
    }
    if (w > 0 && h > 0 && !rec.zip && planes.has(0)) {
      if (w > MAX_SIDE || h > MAX_SIDE) throw new Error(`The layer "${rec.name}" is ${w} × ${h}, more than a browser canvas holds.`);
      const px = new Uint8ClampedArray(w * h * 4);
      const [cr, cg, cb, ca] = [0, 1, 2, -1].map((id) => planes.get(id));
      for (let p = 0, i = 0; p < w * h; p++, i += 4) {
        px[i] = cr![p];
        px[i + 1] = cg?.[p] ?? cr![p];
        px[i + 2] = cb?.[p] ?? cr![p];
        px[i + 3] = ca ? ca[p] : 255;
      }
      rec.rgba = px;
    }
  }
  return { recs, mergedAlpha: count < 0 };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const list = (a: string[]) =>
  a.length > 3 ? `${a.slice(0, 3).join(", ")} and ${a.length - 3} more` : a.join(", ");

/** Read a .psd. Throws an Error whose message is a sentence for the page. */
export function readPsd(buf: ArrayBuffer): PsdFile {
  try {
    return read(new Reader(buf));
  } catch (e) {
    if (e instanceof RangeError) throw new Error("The file ends too early. It may have been cut off while downloading.", { cause: e });
    throw e;
  }
}

function read(r: Reader): PsdFile {
  if (r.size < 26 || r.str(4) !== "8BPS") throw new Error("This isn't a Photoshop file: a .psd starts with 8BPS, and this one doesn't.");
  const version = r.u16();
  if (version === 2) throw new Error("This is a .psb, Photoshop's large-document format. The viewer reads .psd files only.");
  if (version !== 1) throw new Error(`This PSD says it is version ${version}, which the viewer doesn't know.`);
  r.seek(r.p + 6);
  const channels = r.u16();
  const height = r.u32();
  const width = r.u32();
  const depth = r.u16();
  const mode = r.u16();
  if (depth !== 8) {
    throw new Error(
      `This PSD uses ${depth} bit${depth === 1 ? "" : "s"} per channel. The viewer reads 8-bit files only: in Photoshop, Image › Mode › 8 Bits/Channel, then save a copy.`,
    );
  }
  if (mode !== 3) {
    throw new Error(
      `This PSD is in ${MODES[mode] || "an unknown"} color. The viewer reads RGB files only: in Photoshop, Image › Mode › RGB Color, then save a copy.`,
    );
  }
  if (!width || !height) throw new Error("This PSD says its canvas is empty.");
  if (width > MAX_SIDE || height > MAX_SIDE) throw new Error(`This PSD is ${width} × ${height}, more than a browser canvas holds.`);

  r.seek(r.p + 4 + r.u32()); // color mode data
  r.seek(r.p + 4 + r.u32()); // image resources

  const lmLen = r.u32();
  const lmEnd = r.p + lmLen;
  let recs: LayerRecord[] = [];
  let mergedAlpha = false;
  if (lmLen) {
    const liLen = r.u32();
    const liEnd = r.p + liLen;
    if (liLen) ({ recs, mergedAlpha } = readLayerInfo(r, liEnd));
    r.seek(liEnd);
    if (r.p + 4 <= lmEnd) r.seek(r.p + 4 + r.u32()); // global layer mask
    // Some writers put the layer info in a tagged block instead.
    while (!recs.length && r.p + 12 <= lmEnd) {
      if (r.str(4) !== "8BIM") break;
      const key = r.str(4);
      const len = r.u32();
      const start = r.p;
      if (key === "Layr") ({ recs, mergedAlpha } = readLayerInfo(r, start + len));
      r.seek(Math.min(start + len + ((4 - (len % 4)) % 4), lmEnd));
    }
  }
  r.seek(lmEnd);

  const notes: string[] = [];
  const merged = readMerged(r, width, height, channels, mergedAlpha, notes);

  // Records are bottom first. Walk them top first, so a group's own record
  // comes before its children and its closing marker after them.
  const layers: PsdLayer[] = [];
  const groups: { visible: boolean; opacity: number }[] = [];
  const adjustments: string[] = [];
  const undrawn = new Map<string, string[]>();
  const masked: string[] = [];
  const clipped: string[] = [];
  const styled: string[] = [];
  const zipped: string[] = [];
  let text = 0;
  let groupCount = 0;
  for (let i = recs.length - 1; i >= 0; i--) {
    const rec = recs[i];
    const outer = groups[groups.length - 1] ?? { visible: true, opacity: 1 };
    if (rec.divider === 1 || rec.divider === 2) {
      groupCount++;
      groups.push({ visible: outer.visible && !rec.hidden, opacity: outer.opacity * rec.opacity });
      continue;
    }
    if (rec.divider === 3) {
      groups.pop();
      continue;
    }
    if (rec.adjustment) {
      adjustments.push(rec.name);
      continue;
    }
    if (UNDRAWN[rec.blend]) undrawn.set(UNDRAWN[rec.blend], [...(undrawn.get(UNDRAWN[rec.blend]) ?? []), rec.name]);
    if (rec.masked) masked.push(rec.name);
    if (rec.clipped) clipped.push(rec.name);
    if (rec.effects) styled.push(rec.name);
    if (rec.zip) zipped.push(rec.name);
    if (rec.text) text++;
    layers.push({
      name: rec.name,
      left: rec.left,
      top: rec.top,
      width: Math.max(0, rec.right - rec.left),
      height: Math.max(0, rec.bottom - rec.top),
      opacity: rec.opacity,
      group: outer.opacity,
      visible: outer.visible && !rec.hidden,
      blend: rec.blend,
      depth: groups.length,
      record: i + 1,
      rgba: rec.rgba,
    });
  }

  if (!layers.length) {
    if (!merged) throw new Error("Nothing in this PSD could be read: it has no layers this viewer can open and no flattened picture.");
    if (!recs.length) notes.push("This PSD has no layers, only its flattened picture, so that is shown as one layer.");
    layers.push({ name: "Background", left: 0, top: 0, width, height, opacity: 1, group: 1, visible: true, blend: "norm", depth: 0, record: 0, rgba: merged });
  }

  if (groupCount) {
    notes.push(
      `This file has ${groupCount} layer ${plural(groupCount, "group", "groups")}. ${plural(groupCount, "It is", "They are")} shown flattened into one stack, each layer at its group's opacity and visibility.`,
    );
  }
  if (adjustments.length) {
    notes.push(
      `${list(adjustments)} ${plural(adjustments.length, "is an adjustment or fill layer", "are adjustment or fill layers")}, which this viewer doesn't apply. As saved shows the picture with ${plural(adjustments.length, "it", "them")}.`,
    );
  }
  for (const [mode, names] of undrawn) {
    notes.push(`${list(names)} ${plural(names.length, "uses", "use")} ${mode}, a blend mode the browser can't draw, so ${plural(names.length, "it is", "they are")} drawn as Normal.`);
  }
  if (masked.length) notes.push(`Layer masks on ${list(masked)} aren't applied here.`);
  if (clipped.length) notes.push(`${list(clipped)} ${plural(clipped.length, "is a clipping mask", "are clipping masks")}, drawn here without the clipping.`);
  if (styled.length) notes.push(`Layer styles (shadows, strokes, glows) on ${list(styled)} aren't drawn here. As saved shows them.`);
  if (text) notes.push(`Text layers are shown as the pixels Photoshop saved for them, so ${plural(text, "it isn't", "they aren't")} editable here.`);
  if (zipped.length) notes.push(`${list(zipped)} ${plural(zipped.length, "is", "are")} ZIP-compressed, which this viewer doesn't read, so ${plural(zipped.length, "it is", "they are")} left empty.`);

  return { width, height, layers, merged, notes };
}

/** The image data section: the flattened picture, every channel at canvas size. */
function readMerged(r: Reader, w: number, h: number, channels: number, alpha: boolean, notes: string[]): Uint8ClampedArray<ArrayBuffer> | null {
  if (r.p + 2 > r.size) return null;
  const comp = r.u16();
  if (comp !== 0 && comp !== 1) {
    notes.push("The file's flattened picture is ZIP-compressed, which this viewer doesn't read, so As saved is unavailable.");
    return null;
  }
  const n = Math.min(channels, 4);
  let lens: number[] | undefined;
  if (comp === 1) {
    lens = [];
    for (let i = 0; i < channels * h; i++) lens.push(r.u16());
  }
  const planes = [];
  for (let c = 0; c < n; c++) planes.push(readPlane(r, comp, w, h, r.size, lens, c * h));
  const px = new Uint8ClampedArray(w * h * 4);
  for (let p = 0, i = 0; p < w * h; p++, i += 4) {
    px[i] = planes[0][p];
    px[i + 1] = planes[1]?.[p] ?? planes[0][p];
    px[i + 2] = planes[2]?.[p] ?? planes[0][p];
    px[i + 3] = alpha && planes[3] ? planes[3][p] : 255;
  }
  return px;
}

/* ── into the viewer ──────────────────────────────────────────────────── */

const canvasOf = (rgba: Uint8ClampedArray<ArrayBuffer>, w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.putImageData(new ImageData(rgba, w, h), 0, 0);
  return c;
};

/** Read a .psd into the viewer's document: each layer's pixels become a
 *  bitmap to draw and a PNG to save, so a PSD saves as .ora or a layers zip
 *  the same way a .ora does. */
export async function parsePsd(buf: ArrayBuffer, fileName: string, size: number): Promise<OraDoc> {
  const f = readPsd(buf);
  const layers: OraLayer[] = await Promise.all(
    f.layers.map(async (l, i): Promise<OraLayer> => {
      const layer: OraLayer = {
        id: i,
        name: l.name,
        src: l.record ? `Layer record ${l.record}` : "The flattened picture",
        x: l.left,
        y: l.top,
        opacity: l.opacity,
        group: l.group,
        visible: l.visible,
        op: OP_FOR[l.blend] ?? "svg:src-over",
        selected: false,
        depth: l.depth,
      };
      if (!l.rgba) return layer;
      const c = canvasOf(l.rgba, l.width, l.height);
      const [bmp, png] = await Promise.all([createImageBitmap(c), toPng(c)]);
      return { ...layer, bmp, png, bytes: png.length, url: URL.createObjectURL(new Blob([png], { type: "image/png" })) };
    }),
  );
  let merged: OraDoc["merged"] = null;
  if (f.merged) {
    const c = canvasOf(f.merged, f.width, f.height);
    const [bmp, png] = await Promise.all([createImageBitmap(c), toPng(c)]);
    merged = { bmp, url: URL.createObjectURL(new Blob([png], { type: "image/png" })) };
  }
  return {
    kind: "psd",
    fileName,
    size,
    w: f.width,
    h: f.height,
    layers,
    merged,
    version: "1",
    warnings: f.notes,
    checks: [
      { label: "8BPS, version 1", ok: true },
      { label: `8-bit RGB, ${f.width} × ${f.height}`, ok: true },
      { label: f.merged ? "Flattened picture" : "No flattened picture", ok: !!f.merged },
    ],
  };
}
