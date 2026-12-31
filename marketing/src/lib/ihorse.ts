/* The Image Horse project file (.ihorse) in the browser: read one and draw it.
 *
 * A .ihorse is a ZIP like a .ora (ADR-117 in the editor's docs): `mimetype`
 * (stored, first), `project.json`, `layers/<n>.png`, `masks/<n>.png`,
 * `mergedimage.png` and a thumbnail. The viewer on /ihorse reads it here, in
 * the tab, with nothing sent anywhere.
 *
 * NO WASM, as on /openraster (see lib/ora.ts). That has one cost a .ora does
 * not have: text, arrows and pins are objects in project.json, not pixels, and
 * only the editor's engine draws them exactly. This file draws them with the
 * canvas 2D API, close but not identical (fonts, anti-aliasing, the rarer
 * shape kinds), and the page says so. The exact picture is always one click
 * away: the file's own mergedimage.png, which the engine wrote.
 *
 * What it does draw exactly is the engine's layer order: pixels, then shapes,
 * then text, then the color overlay, then the mask, then the layer's opacity
 * (`render_layer` in src/layer.rs).
 *
 * The manifest is untrusted input. Every string reaches the page as React
 * text, never as markup, and every number is checked before it sizes a canvas.
 *
 * Everything that touches a canvas or a blob URL lives behind a function call.
 * The prerender imports this module under Node and never calls one.
 */

import { readZip, type OraDoc, type OraLayer } from "./ora";

export const IHORSE_MIMETYPE = "application/vnd.imagehorse.project";
const FORMAT = "imagehorse-project";
/** The newest manifest this viewer understands. */
const READER_VERSION = 1;
const MAX_SIDE = 16384;
const MAX_LAYERS = 500;

/** What this module can refuse a file for. The English is here because the home
 *  page shows it too; i18n/en-US/ihorse.ts takes these lines from this list. */
export const IHORSE_ERRORS = {
  "error.notZip": "This isn't a ZIP archive, so it can't be a .ihorse project.",
  "error.isOra": "That's an OpenRaster (.ora) file. Open it on the OpenRaster page.",
  "error.notProject": "Not an Image Horse project: there's no project mimetype inside.",
  "error.noManifest": "This project is missing project.json, its layer list.",
  "error.badJson": "project.json couldn't be read: the JSON is malformed.",
  "error.wrongManifest": "project.json doesn't describe an Image Horse project.",
  "error.newer": "A newer version of Image Horse made this project. Open it in the editor.",
  "error.size": "This project's size is out of range.",
  "error.noLayers": "This project has no layers.",
  "error.tooManyLayers": "This project has more than {max} layers.",
  "error.notLayer": "Layer {n} in project.json isn't a layer.",
  "error.layerPath": "Layer {n} points at a file this viewer won't read.",
  "error.layerPng": "Layer {n} isn't a PNG this browser can read.",
  "error.maskPath": "Layer {n}'s mask points at a file this viewer won't read.",
  "error.maskPng": "The mask of layer {n} isn't a PNG this browser can read.",
  "error.compression": "{file} uses a compression method this viewer can't read.",
  "error.encode": "The browser couldn't encode the PNG.",
} as const;
export type IhErrorId = keyof typeof IHORSE_ERRORS;
type Vars = Readonly<Record<string, string | number>>;

/** `id` and `vars` are for a page that says it in the reader's language;
 *  `message` is the English. */
export class IhorseError extends Error {
  readonly id: IhErrorId;
  readonly vars: Vars;
  constructor(id: IhErrorId, vars: Vars = {}) {
    super(
      IHORSE_ERRORS[id].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k])),
    );
    this.id = id;
    this.vars = vars;
  }
}

/** One text object, as much of it as the viewer draws and describes. */
export interface IhText {
  text: string;
  x: number;
  y: number;
  size: number;
  bold: boolean;
  color: string;
  rotation: number;
  align: number;
  wrap: number;
  box: { color: string; pad: number; radius: number } | null;
}

/** One shape object: an arrow, a pin, a rectangle… */
export interface IhShape {
  kind: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  width: number;
  rotation: number;
  number: number;
  letter: boolean;
  fill: string | null;
  points: number[];
}

export interface IhMask {
  /** The mask as the file stores it: white shows, black hides. */
  bmp: ImageBitmap;
  /** The same mask as alpha, ready for `destination-in`. */
  alpha: HTMLCanvasElement;
  url: string;
  /** Share of the layer the mask hides, 0..1. */
  hidden: number;
}

export interface IhLayer {
  /** Stable for the life of the document; the list's React key. */
  id: number;
  name: string;
  kind: "canvas" | "content";
  /** Where its PNG sits in the ZIP, e.g. `layers/3.png`. */
  path: string;
  visible: boolean;
  opacity: number;
  bmp: ImageBitmap | null;
  /** The layer's PNG, for the thumbnail and "save this layer". */
  url: string | null;
  bytes: number;
  mask: IhMask | null;
  overlay: { color: string; opacity: number } | null;
  texts: IhText[];
  shapes: IhShape[];
  active: boolean;
}

/** One line of the archive's check list. The viewer has the words. */
export interface IhCheck {
  id:
    | "check.mimetype"
    | "check.manifest"
    | "check.pngs"
    | "check.pngs.missing"
    | "check.objects"
    | "check.masks"
    | "check.merged"
    | "check.merged.none"
    | "check.thumbnail"
    | "check.thumbnail.none";
  ok: boolean;
  vars?: Vars;
}
export interface IhPrivacy {
  id: "privacy.hidden" | "privacy.faint" | "privacy.masks";
  count: number;
}

export interface IhDoc {
  fileName: string;
  size: number;
  name: string;
  w: number;
  h: number;
  generator: string;
  savedAt: string;
  /** Top layer first, as a layers panel lists them. */
  layers: IhLayer[];
  merged: { bmp: ImageBitmap; url: string } | null;
  checks: IhCheck[];
  /** What the file holds that its picture does not show. */
  privacy: IhPrivacy[];
}

/** Which object the side panel is pointing at, by layer id and position. */
export interface IhPick {
  layer: number;
  type: "text" | "shape";
  index: number;
}

/* ── reading ──────────────────────────────────────────────────────────── */

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json =>
  !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, d = 0) =>
  typeof v === "number" && Number.isFinite(v) ? v : d;
const byte = (v: unknown, d = 0) =>
  Math.max(0, Math.min(255, Math.round(num(v, d))));
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
/** A CSS color a person can read too: hex when opaque, rgba() when not. */
const rgba = (r: unknown, g: unknown, b: unknown, a: unknown = 255) => {
  const al = byte(a, 255);
  if (al === 255)
    return `#${[r, g, b].map((v) => byte(v).toString(16).padStart(2, "0")).join("")}`;
  return `rgba(${byte(r)}, ${byte(g)}, ${byte(b)}, ${(al / 255).toFixed(2)})`;
};
const HEX = /^#[0-9a-f]{6}$/i;
/** A path inside the archive the manifest may point at, and no other. */
const SAFE_PATH = /^(layers|masks)\/\d{1,4}\.png$/;

function readText(o: Json): IhText {
  const box = byte(o.background_kind) === 1 || byte(o.background_kind) === 2;
  return {
    text: str(o.text).slice(0, 5000),
    x: num(o.x),
    y: num(o.y),
    size: Math.max(1, Math.min(2000, num(o.font_size, 24))),
    bold: o.bold === true,
    color: rgba(o.r, o.g, o.b, o.a),
    rotation: num(o.rotation_deg),
    align: byte(o.align),
    wrap: Math.max(0, num(o.wrap_width)),
    box: box
      ? {
          color: rgba(o.bg_r, o.bg_g, o.bg_b, o.bg_a),
          pad: Math.max(0, Math.min(500, num(o.bg_padding))),
          radius: Math.max(0, Math.min(500, num(o.bg_corner_radius))),
        }
      : null,
  };
}

function readShape(o: Json): IhShape {
  const raw = Array.isArray(o.points) ? o.points : [];
  // Stored flat ([x, y, x, y…]) or as pairs; either way, flat here.
  const points = raw
    .flatMap((p) => (Array.isArray(p) ? p : [p]))
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n))
    .slice(0, 20000);
  const fk = byte(o.fill_kind);
  return {
    kind: byte(o.kind),
    x0: num(o.x0),
    y0: num(o.y0),
    x1: num(o.x1),
    y1: num(o.y1),
    color: rgba(o.r, o.g, o.b, o.a),
    width: Math.max(0, Math.min(500, num(o.stroke_width, 2))),
    rotation: num(o.rotation),
    number: Math.max(0, Math.round(num(o.number))),
    letter: byte(o.label_kind) === 1,
    fill:
      fk === 1 || fk === 2
        ? rgba(o.fill_r, o.fill_g, o.fill_b, o.fill_a)
        : null,
    points,
  };
}

/** Null when the browser can't read it as a PNG. */
async function bitmap(
  bytes: Uint8Array<ArrayBuffer>,
): Promise<{ bmp: ImageBitmap; url: string } | null> {
  const blob = new Blob([bytes], { type: "image/png" });
  try {
    return {
      bmp: await createImageBitmap(blob),
      url: URL.createObjectURL(blob),
    };
  } catch {
    return null;
  }
}

/** The stored grayscale mask turned into an alpha mask, and what it hides. */
function maskAlpha(
  bmp: ImageBitmap,
  w: number,
  h: number,
): { alpha: HTMLCanvasElement; hidden: number } {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  let hidden = 0;
  for (let i = 0; i < d.length; i += 4) {
    const m = d[i];
    if (m < 255) hidden += 1 - m / 255;
    d[i] = d[i + 1] = d[i + 2] = 0;
    d[i + 3] = m;
  }
  g.putImageData(img, 0, 0);
  return { alpha: c, hidden: hidden / (w * h) };
}

/** Open a .ihorse. Throws an IhorseError when the file is not a project this
 *  viewer can read. `layerName` names a layer the file left without one. */
export async function parseIhorse(
  buf: ArrayBuffer,
  fileName: string,
  size: number,
  layerName = (n: number) => `Layer ${n}`,
): Promise<IhDoc> {
  let z: ReturnType<typeof readZip>;
  try {
    z = readZip(buf);
  } catch {
    throw new IhorseError("error.notZip");
  }
  const read = (name: string) => {
    const entry = z.entries.find((x) => x.name === name);
    if (entry && entry.method !== 0 && entry.method !== 8)
      throw new IhorseError("error.compression", { file: name });
    return z.read(name);
  };
  const dec = new TextDecoder();
  const first = [...z.entries].sort((a, b) => a.lo - b.lo)[0];

  const mtBytes = await read("mimetype");
  const mt = mtBytes ? dec.decode(mtBytes).trim() : null;
  if (mt !== IHORSE_MIMETYPE) {
    throw new IhorseError(
      mt === "image/openraster" ? "error.isOra" : "error.notProject",
    );
  }
  const mb = await read("project.json");
  if (!mb) throw new IhorseError("error.noManifest");
  let m: unknown;
  try {
    m = JSON.parse(dec.decode(mb));
  } catch {
    throw new IhorseError("error.badJson");
  }
  if (!isObj(m) || m.format !== FORMAT)
    throw new IhorseError("error.wrongManifest");
  if (num(m.minReaderVersion, 1) > READER_VERSION) {
    throw new IhorseError("error.newer");
  }
  const w = num(m.width);
  const h = num(m.height);
  if (
    !Number.isInteger(w) ||
    !Number.isInteger(h) ||
    w < 1 ||
    h < 1 ||
    w > MAX_SIDE ||
    h > MAX_SIDE
  ) {
    throw new IhorseError("error.size");
  }
  const raw = Array.isArray(m.layers) ? m.layers : null;
  if (!raw || raw.length === 0) throw new IhorseError("error.noLayers");
  if (raw.length > MAX_LAYERS)
    throw new IhorseError("error.tooManyLayers", { max: MAX_LAYERS });
  const activeLayer = num(m.activeLayer, -1);

  const layers: IhLayer[] = [];
  const opened: ImageBitmap[] = [];
  const urls: string[] = [];
  try {
    for (let i = 0; i < raw.length; i++) {
      const l = raw[i];
      if (!isObj(l)) throw new IhorseError("error.notLayer", { n: i + 1 });
      const pixels = str(l.pixels);
      if (!SAFE_PATH.test(pixels))
        throw new IhorseError("error.layerPath", { n: i + 1 });
      const bytes = await read(pixels);
      let bmp: ImageBitmap | null = null;
      let url: string | null = null;
      if (bytes) {
        const b = await bitmap(bytes);
        if (!b) throw new IhorseError("error.layerPng", { n: i + 1 });
        bmp = b.bmp;
        url = b.url;
        opened.push(bmp);
        urls.push(url);
      }
      let mask: IhMask | null = null;
      const maskPath =
        l.mask === undefined || l.mask === null ? null : str(l.mask);
      if (maskPath !== null) {
        if (!SAFE_PATH.test(maskPath))
          throw new IhorseError("error.maskPath", { n: i + 1 });
        const mbytes = await read(maskPath);
        if (mbytes) {
          const b = await bitmap(mbytes);
          if (!b) throw new IhorseError("error.maskPng", { n: i + 1 });
          opened.push(b.bmp);
          urls.push(b.url);
          mask = { bmp: b.bmp, url: b.url, ...maskAlpha(b.bmp, w, h) };
        }
      }
      const ov = isObj(l.overlay) ? l.overlay : null;
      const overlay =
        ov && HEX.test(str(ov.color))
          ? {
              color: str(ov.color),
              opacity: Math.max(0, Math.min(1, num(ov.opacity))),
            }
          : null;
      layers.push({
        id: i,
        name: str(l.name).slice(0, 200) || layerName(i + 1),
        kind: l.kind === "canvas" ? "canvas" : "content",
        path: pixels,
        visible: l.visible !== false,
        opacity: Math.max(0, Math.min(1, num(l.opacity, 1))),
        bmp,
        url,
        bytes: bytes ? bytes.length : 0,
        mask,
        overlay,
        texts: (Array.isArray(l.texts) ? l.texts : [])
          .filter(isObj)
          .map(readText),
        shapes: (Array.isArray(l.shapes) ? l.shapes : [])
          .filter(isObj)
          .map(readShape),
        active: i === activeLayer,
      });
    }
  } catch (e) {
    for (const b of opened) b.close();
    for (const u of urls) URL.revokeObjectURL(u);
    throw e;
  }

  const mergedBytes = await read("mergedimage.png");
  const merged = mergedBytes ? await bitmap(mergedBytes) : null;

  const missing = layers.filter((l) => !l.bmp).length;
  const masks = layers.filter((l) => l.mask).length;
  const objects = layers.reduce(
    (n, l) => n + l.texts.length + l.shapes.length,
    0,
  );
  const thumbnail = z.has("Thumbnails/thumbnail.png");
  const checks: IhCheck[] = [
    {
      id: "check.mimetype",
      ok: first?.name === "mimetype" && first.method === 0,
    },
    {
      id: "check.manifest",
      ok: true,
      vars: { version: num(m.version, 1) },
    },
    missing
      ? {
          id: "check.pngs.missing",
          ok: false,
          vars: { missing, count: layers.length },
        }
      : { id: "check.pngs", ok: true, vars: { count: layers.length } },
    { id: "check.objects", ok: true, vars: { count: objects } },
    { id: "check.masks", ok: true, vars: { count: masks } },
    { id: merged ? "check.merged" : "check.merged.none", ok: !!merged },
    {
      id: thumbnail ? "check.thumbnail" : "check.thumbnail.none",
      ok: thumbnail,
    },
  ];

  return {
    fileName,
    size,
    name: str(m.name).slice(0, 200) || fileName.replace(/\.ihorse$/i, ""),
    w,
    h,
    generator: str(m.generator).slice(0, 200),
    savedAt: str(m.savedAt).slice(0, 40),
    layers: layers.reverse(),
    merged,
    checks,
    privacy: privacyNotes(layers),
  };
}

/** What a project holds that its picture does not show. The editor says the
 *  same when it saves one (projectPrivacyNotes in app/src/lib/ihorse). */
export function privacyNotes(layers: readonly IhLayer[]): IhPrivacy[] {
  const count = (test: (l: IhLayer) => unknown) => layers.filter(test).length;
  const notes: IhPrivacy[] = [
    { id: "privacy.hidden", count: count((l) => !l.visible) },
    { id: "privacy.faint", count: count((l) => l.visible && l.opacity === 0) },
    { id: "privacy.masks", count: count((l) => l.mask && l.mask.hidden > 0) },
  ];
  return notes.filter((n) => n.count > 0);
}

/** Let go of every bitmap and blob URL a document holds. */
export function releaseIhorse(doc: IhDoc | null) {
  if (!doc) return;
  for (const l of doc.layers) {
    l.bmp?.close();
    if (l.url) URL.revokeObjectURL(l.url);
    if (l.mask) {
      l.mask.bmp.close();
      URL.revokeObjectURL(l.mask.url);
    }
  }
  if (doc.merged) {
    doc.merged.bmp.close();
    URL.revokeObjectURL(doc.merged.url);
  }
}

/* ── naming ───────────────────────────────────────────────────────────── */

/** By the engine's number for the kind; the viewer has the words. */
const SHAPE_IDS = {
  0: "shape.rectangle",
  1: "shape.circle",
  2: "shape.line",
  3: "shape.drawnCircle",
  4: "shape.arrow",
  5: "shape.pin",
  6: "shape.penLine",
  7: "shape.penPath",
  8: "shape.diamond",
  9: "shape.star",
  10: "shape.triangle",
  41: "shape.oval",
} as const;
export type IhShapeId =
  | (typeof SHAPE_IDS)[keyof typeof SHAPE_IDS]
  | "shape.diagram"
  | "shape.other";

export const pinLabel = (s: IhShape) =>
  s.letter
    ? String.fromCharCode(64 + Math.min(26, Math.max(1, s.number)))
    : String(s.number);

export const shapeId = (s: IhShape): IhShapeId =>
  (SHAPE_IDS as Record<number, IhShapeId>)[s.kind] ??
  (s.kind >= 11 && s.kind <= 40 ? "shape.diagram" : "shape.other");

/* ── drawing ──────────────────────────────────────────────────────────── */

export type IhView = "layers" | "merged" | "mask";

export interface DrawOptions {
  view: IhView;
  /** The layer whose mask the Mask view shows. */
  maskLayer?: number | null;
  /** An object to outline on top of the picture. */
  pick?: IhPick | null;
}

const FONT = '"Liberation Sans", Arial, Helvetica, sans-serif';
/** Liberation Sans's ascent, as a share of the font size. */
const ASCENT = 0.905;

function lines(g: CanvasRenderingContext2D, t: IhText): string[] {
  const out: string[] = [];
  for (const para of t.text.split("\n")) {
    if (!t.wrap) {
      out.push(para);
      continue;
    }
    let line = "";
    for (const word of para.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && g.measureText(next).width > t.wrap) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Where a text object sits: the box when it has one, else the text block. */
function textBounds(g: CanvasRenderingContext2D, t: IhText) {
  g.font = `${t.bold ? 700 : 400} ${t.size}px ${FONT}`;
  const ls = lines(g, t);
  const inner = Math.ceil(t.size * 0.25);
  const pad = t.box?.pad ?? 0;
  const lineH = t.size * 1.3;
  const textW = Math.max(t.wrap, ...ls.map((l) => g.measureText(l).width));
  const w = textW + 2 * (inner + pad);
  const h = ls.length * lineH + 2 * (inner + pad);
  return { ls, inner, pad, lineH, textW, x: t.x, y: t.y, w, h };
}

/** A text object, the way the editor lays it out (src/text.rs): the block's
 *  top-left at (x, y), a quarter of the font size of padding inside, lines
 *  1.3 font sizes apart, a box growing outward by its own padding. */
function drawText(g: CanvasRenderingContext2D, t: IhText) {
  const b = textBounds(g, t);
  g.save();
  if (t.rotation) {
    g.translate(b.x + b.w / 2, b.y + b.h / 2);
    g.rotate((t.rotation * Math.PI) / 180);
    g.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
  }
  if (t.box) {
    g.fillStyle = t.box.color;
    g.beginPath();
    g.roundRect(b.x, b.y, b.w, b.h, Math.min(t.box.radius, b.h / 2, b.w / 2));
    g.fill();
  }
  g.fillStyle = t.color;
  g.textBaseline = "alphabetic";
  b.ls.forEach((line, i) => {
    const lw = g.measureText(line).width;
    const inset =
      t.align === 1 ? (b.textW - lw) / 2 : t.align === 2 ? b.textW - lw : 0;
    g.fillText(
      line,
      b.x + b.pad + b.inner + inset,
      b.y + b.pad + b.inner + i * b.lineH + t.size * ASCENT,
    );
  });
  g.restore();
}

function polygon(g: CanvasRenderingContext2D, pts: [number, number][]) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

/** A shape object, close to the engine's own drawing. The diagram shapes and
 *  pen paths are drawn as their outline box: the page says it approximates. */
function drawShape(g: CanvasRenderingContext2D, s: IhShape) {
  const x = Math.min(s.x0, s.x1);
  const y = Math.min(s.y0, s.y1);
  const w = Math.abs(s.x1 - s.x0);
  const h = Math.abs(s.y1 - s.y0);
  const cx = x + w / 2;
  const cy = y + h / 2;
  g.save();
  g.lineWidth = Math.max(1, s.width);
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = s.color;
  g.fillStyle = s.fill ?? s.color;
  if (s.rotation && [0, 1, 2, 8, 9, 10, 41].includes(s.kind)) {
    g.translate(cx, cy);
    g.rotate((s.rotation * Math.PI) / 180);
    g.translate(-cx, -cy);
  }
  const finish = () => {
    if (s.fill) g.fill();
    if (s.width > 0) g.stroke();
  };
  switch (s.kind) {
    case 0:
      g.beginPath();
      g.rect(x, y, w, h);
      finish();
      break;
    case 1:
      g.beginPath();
      g.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2);
      finish();
      break;
    case 3:
    case 41:
      g.beginPath();
      g.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      finish();
      break;
    case 2:
    case 4: {
      g.beginPath();
      g.moveTo(s.x0, s.y0);
      g.lineTo(s.x1, s.y1);
      g.stroke();
      if (s.kind === 4) {
        const a = Math.atan2(s.y1 - s.y0, s.x1 - s.x0);
        const len = Math.max(12, g.lineWidth * 3);
        g.beginPath();
        g.moveTo(s.x1, s.y1);
        g.lineTo(
          s.x1 - len * Math.cos(a - 0.45),
          s.y1 - len * Math.sin(a - 0.45),
        );
        g.lineTo(
          s.x1 - len * Math.cos(a + 0.45),
          s.y1 - len * Math.sin(a + 0.45),
        );
        g.closePath();
        g.fillStyle = s.color;
        g.fill();
      }
      break;
    }
    case 5: {
      const r = Math.min(w, h) / 2;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = s.color;
      g.fill();
      g.fillStyle = "#fff";
      g.font = `700 ${Math.round(r * 1.05)}px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(pinLabel(s), cx, cy + r * 0.05);
      break;
    }
    case 6:
      if (s.points.length >= 4) {
        g.beginPath();
        for (let i = 0; i + 1 < s.points.length; i += 2) {
          if (i) g.lineTo(s.points[i], s.points[i + 1]);
          else g.moveTo(s.points[i], s.points[i + 1]);
        }
        g.stroke();
      }
      break;
    case 8:
      polygon(g, [
        [cx, y],
        [x + w, cy],
        [cx, y + h],
        [x, cy],
      ]);
      finish();
      break;
    case 10:
      polygon(g, [
        [cx, y],
        [x + w, y + h],
        [x, y + h],
      ]);
      finish();
      break;
    case 9: {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const k = i % 2 ? 0.45 : 1;
        pts.push([
          cx + (Math.cos(a) * w * k) / 2,
          cy + (Math.sin(a) * h * k) / 2,
        ]);
      }
      polygon(g, pts);
      finish();
      break;
    }
    default:
      g.setLineDash([8, 6]);
      g.strokeRect(x, y, w, h);
  }
  g.restore();
}

/** Rendered layers, keyed by the layer's own object list. Hiding, moving or
 *  fading a layer copies the layer but keeps that list, so an opacity drag
 *  composites cached canvases instead of redrawing every object. */
const rendered = new WeakMap<IhText[], HTMLCanvasElement>();

/** One layer as the engine renders it: pixels, shapes, text, the overlay,
 *  the mask. Opacity is the caller's, at composite time. */
function renderLayer(l: IhLayer, w: number, h: number): HTMLCanvasElement {
  const hit = rendered.get(l.texts);
  if (hit && hit.width === w && hit.height === h) return hit;
  const c = document.createElement("canvas");
  rendered.set(l.texts, c);
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  if (l.bmp) g.drawImage(l.bmp, 0, 0, w, h);
  for (const s of l.shapes) drawShape(g, s);
  for (const t of l.texts) drawText(g, t);
  if (l.overlay && l.overlay.opacity > 0) {
    // source-atop at the overlay's alpha is a per-pixel lerp toward its color
    // that keeps the layer's own alpha: the engine's apply_color_overlay.
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = l.overlay.opacity;
    g.fillStyle = l.overlay.color;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }
  if (l.mask) {
    g.globalCompositeOperation = "destination-in";
    g.drawImage(l.mask.alpha, 0, 0);
  }
  g.globalCompositeOperation = "source-over";
  return c;
}

/** The outline of one object, in the page's accent, over the picture. */
function outline(g: CanvasRenderingContext2D, d: IhDoc, p: IhPick) {
  const l = d.layers.find((x) => x.id === p.layer);
  const o = p.type === "text" ? l?.texts[p.index] : l?.shapes[p.index];
  if (!o) return;
  let r: { x: number; y: number; w: number; h: number };
  if (p.type === "text") {
    const b = textBounds(g, o as IhText);
    r = { x: b.x, y: b.y, w: b.w, h: b.h };
  } else {
    const s = o as IhShape;
    r = {
      x: Math.min(s.x0, s.x1),
      y: Math.min(s.y0, s.y1),
      w: Math.abs(s.x1 - s.x0),
      h: Math.abs(s.y1 - s.y0),
    };
  }
  const k = Math.max(1, d.w / 800);
  g.save();
  g.lineWidth = 3 * k;
  g.setLineDash([10 * k, 7 * k]);
  g.strokeStyle = "#ff7a3d";
  g.strokeRect(r.x - 6 * k, r.y - 6 * k, r.w + 12 * k, r.h + 12 * k);
  g.restore();
}

/** Draw the document into a canvas: the layer stack drawn here, the file's
 *  own flattened copy, or one layer's mask. Bottom layer first. */
export function drawIhorse(c: HTMLCanvasElement, d: IhDoc, o: DrawOptions) {
  if (c.width !== d.w) c.width = d.w;
  if (c.height !== d.h) c.height = d.h;
  const g = c.getContext("2d");
  if (!g) return;
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, d.w, d.h);
  if (o.view === "merged" && d.merged) {
    g.drawImage(d.merged.bmp, 0, 0, d.w, d.h);
    return;
  }
  if (o.view === "mask") {
    const l = d.layers.find((x) => x.id === o.maskLayer);
    if (l?.mask) {
      g.drawImage(l.mask.bmp, 0, 0, d.w, d.h);
      return;
    }
  }
  for (let i = d.layers.length - 1; i >= 0; i--) {
    const l = d.layers[i];
    if (!l.visible || l.opacity === 0) continue;
    g.globalAlpha = l.opacity;
    g.drawImage(renderLayer(l, d.w, d.h), 0, 0);
  }
  g.globalAlpha = 1;
  if (o.pick) outline(g, d, o.pick);
}

/** One layer on its own, at its opacity, for the pulled-apart view. */
export function drawLayer(c: HTMLCanvasElement, d: IhDoc, l: IhLayer) {
  if (c.width !== d.w) c.width = d.w;
  if (c.height !== d.h) c.height = d.h;
  const g = c.getContext("2d");
  if (!g) return;
  g.clearRect(0, 0, d.w, d.h);
  g.globalAlpha = l.opacity;
  g.drawImage(renderLayer(l, d.w, d.h), 0, 0);
  g.globalAlpha = 1;
}

/** The project as a .ora document, so lib/ora's .ora and PSD writers can save
 *  it. Each layer is flattened the way the engine draws it: its text, shapes,
 *  overlay and mask become paint. The caller releases it with releaseOra. */
export async function toOraDoc(d: IhDoc): Promise<OraDoc> {
  const layers: OraLayer[] = [];
  try {
    for (const l of d.layers) {
      const c = renderLayer(l, d.w, d.h);
      const blob = await new Promise<Blob | null>((r) =>
        c.toBlob(r, "image/png"),
      );
      if (!blob) throw new IhorseError("error.encode");
      layers.push({
        id: l.id,
        name: l.name,
        src: l.path,
        x: 0,
        y: 0,
        opacity: l.opacity,
        group: 1,
        visible: l.visible,
        op: "svg:src-over",
        selected: l.active,
        depth: 0,
        bmp: await createImageBitmap(c),
        bytes: blob.size,
        png: new Uint8Array(await blob.arrayBuffer()),
      });
    }
  } catch (e) {
    for (const l of layers) l.bmp?.close();
    throw e;
  }
  return {
    kind: "ora",
    fileName: d.fileName,
    size: d.size,
    w: d.w,
    h: d.h,
    layers,
    merged: null,
    version: "0.0.3",
    warnings: [],
    checks: [],
  };
}
