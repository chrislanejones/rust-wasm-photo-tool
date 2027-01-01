// The Image Horse project file (.ihorse), version 1. ADR-117 is the decision;
// docs/21-Ihorse-Project-Format.md is the reader's guide.
//
// WHAT IT IS. A ZIP, like OpenRaster, so any unzip tool can open it:
//
//   mimetype                    first entry, STORED: application/vnd.imagehorse.project
//   project.json                this manifest
//   layers/<n>.png              each layer's own pixels, bottom layer = 0
//   masks/<n>.png               a layer's mask, grayscale in RGB, when it has one
//   mergedimage.png             the whole picture as it looks, for previews
//   Thumbnails/thumbnail.png    ≤ 256 px, for file browsers
//
// WHAT IT KEEPS THAT .ora DOES NOT. Text, shapes, arrows and pins stay live
// objects (the manifest carries them in the engine's own JSON, the same shape
// the autosave archive stores), and masks and color overlays stay
// non-destructive, as the autosave has kept them since capture v4. .ora
// flattens the first and drops the other two.
//
// WHAT IT LEAVES OUT ON PURPOSE. Undo history. A project is the document as
// it is now; the history would carry every earlier state, including anything
// the person painted over or deleted, and it would make the file many times
// larger. See ADR-117 §3.
//
// THE FILE IS UNTRUSTED INPUT. Somebody else may have made it. `parseManifest`
// checks every number before any of it reaches the engine, and refuses a file
// a newer Image Horse wrote in a way this one cannot read.
import { parseFrame, type DocFrame } from "@/lib/docFrame";
import type { PersistedAnnotation, PersistedShape } from "@/lib/editPersistence";
import { FileError, fileMessage, type FileMessage } from "@/lib/fileMessage";
import { t } from "@/lib/i18n";

export const IHORSE_MIMETYPE = "application/vnd.imagehorse.project";
export const IHORSE_EXTENSION = ".ihorse";
export const IHORSE_MANIFEST_PATH = "project.json";
export const IHORSE_MERGED_PATH = "mergedimage.png";
export const IHORSE_THUMBNAIL_PATH = "Thumbnails/thumbnail.png";
/** The format string in project.json, so a stray JSON file is not taken for one. */
export const IHORSE_FORMAT = "imagehorse-project";
/** The version this build writes. */
export const IHORSE_VERSION = 1;
/** The newest `minReaderVersion` this build can read. A file that says it
 *  needs a newer reader is refused with a message, not half-opened. */
const IHORSE_READER_VERSION = 1;

/** Limits on what a file may ask for. The editor's own export ceiling is
 *  16 384 px a side (exportRecipes.ts); a project cannot be larger. */
const IHORSE_MAX_SIDE = 16384;
const IHORSE_MAX_PIXELS = 16384 * 16384;
const IHORSE_MAX_LAYERS = 500;

export interface IhorseOverlay {
  /** `#rrggbb`. */
  color: string;
  /** 0..1 */
  opacity: number;
}

/** One layer in project.json. Bottom of the stack first. */
export interface IhorseLayer {
  name: string;
  /** "canvas" is the artboard backing fill; everything else is "content". */
  kind: "canvas" | "content";
  visible: boolean;
  /** 0..1 */
  opacity: number;
  /** Path of the layer's pixels inside the ZIP. */
  pixels: string;
  /** Path of the mask's PNG inside the ZIP, when the layer has a mask. */
  mask?: string;
  /** The layer's color overlay style, when it has one. */
  overlay?: IhorseOverlay;
  /** Live text objects, in the engine's JSON (what the autosave stores). */
  texts: PersistedAnnotation[];
  /** Live shapes, arrows, pins and pen paths, in the engine's JSON. */
  shapes: PersistedShape[];
}

export interface IhorseManifest {
  format: typeof IHORSE_FORMAT;
  /** The version that wrote this file. */
  version: number;
  /** The oldest reader that can open it. */
  minReaderVersion: number;
  generator: string;
  /** ISO 8601. */
  savedAt: string;
  /** The photo's name, without an extension. */
  name: string;
  width: number;
  height: number;
  /** Where the opened file sits in the document (ADR-127). Optional: absent, or
   *  read by a version before it, the project exports trimmed to what is
   *  drawn. No version bump. */
  frame?: DocFrame;
  /** Index into `layers` of the layer that was selected. */
  activeLayer: number;
  /** The export quality the photo had (0..100), when it had one. */
  exportQuality?: number;
  layers: IhorseLayer[];
}

/** A file that is not a project, or not one this build can open. The message
 *  is written for a person: it is what the Open button shows. */
export class IhorseError extends FileError {
  constructor(said: FileMessage | string) {
    super(said);
    this.name = "IhorseError";
  }
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Paths inside the ZIP: no leading slash, no `..`, nothing odd. */
const SAFE_PATH = /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,200}$/;
const safePath = (v: unknown): v is string =>
  typeof v === "string" && SAFE_PATH.test(v) && !v.split("/").includes("..");

/** The fields the engine's restore calls need as numbers. Every other field
 *  is optional and the restore treats absent as its default. */
const TEXT_NUMBERS = ["x", "y", "font_size", "r", "g", "b", "rotation_deg"] as const;
const SHAPE_NUMBERS = ["kind", "x0", "y0", "x1", "y1", "r", "g", "b", "stroke_width", "arrow_style"] as const;

/** A pen path can be long; a crafted one must not be unbounded. */
const MAX_POINTS = 100_000;

/** An array the engine's JSON can hold: numbers (a quad, corner radii), or
 *  number pairs (a pen path's points). Checked by SHAPE, not by key: a list of
 *  allowed keys is an allowlist, and an allowlist is what dropped `wrap_width`
 *  and the shadow fields from the archive for releases (ADR-060, #22). A field
 *  the engine adds tomorrow rides through without an edit here. */
const numericArray = (v: unknown[]): boolean =>
  v.length <= MAX_POINTS &&
  (v.every(finite) || v.every((p) => Array.isArray(p) && p.length <= 4 && p.every(finite)));

/** Keep a stored object's scalars and numeric arrays; drop anything else a
 *  crafted file might carry (objects, null). A non-finite number makes the
 *  whole object unreadable: NaN reaching the engine is a bug, not a default. */
function cleanScalars(o: Record<string, unknown>): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "number") {
      if (!Number.isFinite(v)) return null;
      out[k] = v;
    } else if (typeof v === "string" || typeof v === "boolean") {
      out[k] = v;
    } else if (Array.isArray(v)) {
      if (!numericArray(v)) return null;
      out[k] = v;
    }
  }
  return out;
}

function parseText(v: unknown): PersistedAnnotation | null {
  if (!isObj(v)) return null;
  const t = cleanScalars(v);
  if (!t || typeof t.text !== "string") return null;
  if (!TEXT_NUMBERS.every((k) => finite(t[k]))) return null;
  if (typeof t.id !== "number") t.id = 0;
  if (typeof t.bold !== "boolean") t.bold = false;
  return t as unknown as PersistedAnnotation;
}

function parseShape(v: unknown): PersistedShape | null {
  if (!isObj(v)) return null;
  const s = cleanScalars(v);
  if (!s) return null;
  if (!SHAPE_NUMBERS.every((k) => finite(s[k]))) return null;
  return s as unknown as PersistedShape;
}

function parseOverlay(v: unknown): IhorseOverlay | undefined {
  if (!isObj(v) || typeof v.color !== "string" || !/^#[0-9a-f]{6}$/i.test(v.color)) return undefined;
  return { color: v.color.toLowerCase(), opacity: finite(v.opacity) ? clamp01(v.opacity) : 1 };
}

function parseLayer(v: unknown, i: number): IhorseLayer {
  if (!isObj(v)) throw new IhorseError(fileMessage("files.project.layerUnreadable", { layer: i + 1 }));
  if (!safePath(v.pixels)) throw new IhorseError(fileMessage("files.project.layerNoPixels", { layer: i + 1 }));
  const list = (x: unknown) => (Array.isArray(x) ? x : []);
  return {
    name: typeof v.name === "string" ? v.name.slice(0, 200) : `Layer ${i + 1}`,
    kind: v.kind === "canvas" ? "canvas" : "content",
    visible: v.visible !== false,
    opacity: finite(v.opacity) ? clamp01(v.opacity) : 1,
    pixels: v.pixels,
    ...(safePath(v.mask) ? { mask: v.mask } : {}),
    ...(parseOverlay(v.overlay) ? { overlay: parseOverlay(v.overlay) } : {}),
    texts: list(v.texts).map(parseText).filter((t): t is PersistedAnnotation => t !== null),
    shapes: list(v.shapes).map(parseShape).filter((s): s is PersistedShape => s !== null),
  };
}

/** Read project.json's text into a manifest this build can act on, or throw an
 *  `IhorseError` that says why not. Unknown fields are ignored: a newer writer
 *  may add some, and `minReaderVersion` is how it says when that matters. */
export function parseManifest(raw: string): IhorseManifest {
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    throw new IhorseError(fileMessage("files.project.damagedManifest"));
  }
  if (!isObj(v) || v.format !== IHORSE_FORMAT) {
    throw new IhorseError(fileMessage("files.project.wrongManifest"));
  }
  const minReader = finite(v.minReaderVersion) ? v.minReaderVersion : finite(v.version) ? v.version : 1;
  if (minReader > IHORSE_READER_VERSION) {
    throw new IhorseError(fileMessage("files.project.newer"));
  }
  const { width, height } = v;
  if (
    !finite(width) || !finite(height) ||
    !Number.isInteger(width) || !Number.isInteger(height) ||
    width < 1 || height < 1 ||
    width > IHORSE_MAX_SIDE || height > IHORSE_MAX_SIDE ||
    width * height > IHORSE_MAX_PIXELS
  ) {
    throw new IhorseError(fileMessage("files.project.canvasSize"));
  }
  if (!Array.isArray(v.layers) || v.layers.length === 0) {
    throw new IhorseError(fileMessage("files.project.noLayers"));
  }
  if (v.layers.length > IHORSE_MAX_LAYERS) {
    throw new IhorseError(fileMessage("files.project.tooManyLayers", { max: IHORSE_MAX_LAYERS }));
  }
  const layers = v.layers.map(parseLayer);
  const active = finite(v.activeLayer) ? Math.trunc(v.activeLayer) : layers.length - 1;
  return {
    format: IHORSE_FORMAT,
    version: finite(v.version) ? v.version : 1,
    minReaderVersion: minReader,
    generator: typeof v.generator === "string" ? v.generator.slice(0, 100) : "",
    savedAt: typeof v.savedAt === "string" ? v.savedAt.slice(0, 40) : "",
    name: typeof v.name === "string" && v.name.trim() ? v.name.slice(0, 200) : "Project",
    width,
    height,
    ...(parseFrame(v.frame) ? { frame: parseFrame(v.frame) } : {}),
    activeLayer: Math.min(layers.length - 1, Math.max(0, active)),
    ...(finite(v.exportQuality) ? { exportQuality: Math.min(100, Math.max(0, Math.round(v.exportQuality))) } : {}),
    layers,
  };
}

/** What a saved project can still reveal that the picture does not show —
 *  the privacy note on Save (ADR-117 §4). Empty when there is nothing. */
export function projectPrivacyNotes(m: Pick<IhorseManifest, "layers">): string[] {
  const notes: string[] = [];
  const hidden = m.layers.filter((l) => !l.visible).length;
  const masked = m.layers.filter((l) => l.mask).length;
  const faint = m.layers.filter((l) => l.visible && l.opacity === 0).length;
  if (hidden) notes.push(t("toast.project.privacy.hidden", { count: hidden }));
  if (faint) notes.push(t("toast.project.privacy.faint", { count: faint }));
  if (masked) notes.push(t("toast.project.privacy.masks", { count: masked }));
  return notes;
}

/** A project file, by name. The browser gives a .ihorse no MIME type (or a
 *  zip one), so the extension is the only reliable sign. */
export function isIhorseFile(f: { name: string }): boolean {
  return /\.ihorse$/i.test(f.name);
}
