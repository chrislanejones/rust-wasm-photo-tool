// Spoken crop, resize, quality and export settings (docs/19 Day 5): "crop to
// 16 by 9", "take 100 pixels off the left", "resize to 1920 wide", "export as
// WebP at 80 percent quality". The same rules as voiceCanvas.ts: every word
// known, never a guess, and each label reads back as the same command.
//
// "Resize to 1920" names no side, so it runs nothing: `sizeChoices` offers
// wide and tall.
import type { CropSide, PhotoSize, SizingCommand } from "@/lib/canvasCommands";
import type { ExportFormat } from "@/lib/exportImage";
import { normalizeTranscript } from "./normalizeTranscript";
import type { VoiceCanvasMatch } from "./voiceCanvas";
import { parseNumber } from "./voiceNumbers";
import { CELL_OF, CELL_TAIL, cellWord } from "./voicePlaces";

type Made = { command: SizingCommand; label: string };

/** "16:9", "1920x1080" and "1,920" lose their sense to the normalizer, which
 *  drops marks; say them as words first. "This" is filler there, "it" here. */
const words = (raw: string) =>
  normalizeTranscript(
    raw
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/(\d)\s*(?:[:×/]|x)\s*(?=\d)/gi, "$1 by ")
      .replace(/(\d)\s*%/g, "$1 percent")
      .replace(/(\d)\s*px\b/gi, "$1 pixels")
      .replace(/\bthis(?: one)?\b/gi, "it"),
  ).replace(/ for me$/, "");

/** A size in pixels: past the 1000 `parseNumber` stops at, and the way sizes
 *  are said: "nineteen twenty", "ten eighty", "two thousand forty eight". */
export function parseSize(s: string): number | null {
  const plain = parseNumber(s);
  if (plain !== null) return plain;
  const thousands = /^(?:(.+) )?thousand(?: (?:and )?(.+))?$/.exec(s);
  if (thousands) {
    const [n, rest] = [thousands[1] ? parseNumber(thousands[1]) : 1, thousands[2] ? parseNumber(thousands[2]) : 0];
    return n && n < 100 && rest !== null && rest < 1000 ? n * 1000 + rest : null;
  }
  const parts = s.split(" ");
  // "nineteen twenty", "twelve eighty", "nineteen hundred".
  for (let i = 1; i < parts.length; i++) {
    const [a, b] = [parts.slice(0, i).join(" "), parts.slice(i).join(" ")];
    if (/\d/.test(s)) return null;
    const [x, y] = [parseNumber(a), b === "hundred" ? 0 : parseNumber(b)];
    if (x !== null && y !== null && x >= 10 && x < 100 && ((y >= 10 && y < 100) || b === "hundred")) return x * 100 + y;
  }
  return null;
}

const PHOTO = "(?:whole )?(?:photo|picture|image)";
const OBJ = `(it|${PHOTO})`;
const N = "([a-z0-9 ]+?)";
const PX = "(?: pixels?| px)?";

// ── Crop ────────────────────────────────────────────────────────────────────

const SHAPES: Record<string, [number, number]> = { square: [1, 1], widescreen: [16, 9] };
const SHAPE = `(?:(square|widescreen)(?: shape)?|${N} by ${N}( pixels)?(?: ratio| shape)?)`;
const CROP = new RegExp(`^(?:crop|trim|cut)(?: ${OBJ})?(?: down)?(?: (?:to|into))? ${SHAPE}(?: (?:from|at|in|on|keep|keeping|toward|towards) ${CELL_TAIL})?$`);
const CROP_MAKE = new RegExp(`^(?:(square) crop|make ${PHOTO} (square|widescreen))$`);
const UNIT = "(pixels?|px|percent)";
const SIDES: Record<string, CropSide> = {
  left: "left", right: "right", top: "top", bottom: "bottom",
  "every side": "every", "each side": "every", "all sides": "every", "all four sides": "every", edges: "every",
};
const SIDE = `(?:(left|right|top|bottom)(?: (?:hand )?(?:side|edge))?|(${Object.keys(SIDES).slice(4).join("|")}))(?: of ${PHOTO})?`;
const CUT_OFF = new RegExp(`^(?:crop|trim|cut|take|shave) ${N} ${UNIT} (?:off|from|off of) ${SIDE}$`);
const CUT_SIDE = new RegExp(`^(?:crop|trim|cut) ${SIDE} (?:by |in )?${N} ${UNIT}$`);
const CROP_BOX = new RegExp(`^(?:(?:apply|finish|do) crop|crop (?:it|${PHOTO}|here)|crop to (?:box|selection))$`);

function parseCrop(s: string): Made | null {
  if (CROP_BOX.test(s)) return { command: { do: "crop-box" }, label: "Apply the crop" };
  const off = CUT_OFF.exec(s);
  const side = off ? null : CUT_SIDE.exec(s);
  if (off || side) {
    const [n, unit, at] = off ? [off[1]!, off[2]!, off[3] ?? off[4]!] : [side![3]!, side![4]!, side![1] ?? side![2]!];
    const by = parseSize(n);
    const percent = unit === "percent";
    if (!by || (percent && by >= 100)) return null;
    const cut = SIDES[at]!;
    return {
      command: { do: "crop-side", side: cut, by, unit: percent ? "percent" : "pixels" },
      label: `Crop ${by} ${percent ? "percent" : "pixels"} off ${cut === "every" ? "every side" : `the ${cut}`}`,
    };
  }
  const made = CROP_MAKE.exec(s);
  const m = made ? null : CROP.exec(s);
  if (!made && !m) return null;
  const keep = m?.[6] ? CELL_OF.get(m[6])! : "center";
  const from = keep === "center" ? "" : ` from the ${cellWord(keep)}`;
  const named = made?.[1] ?? made?.[2] ?? m?.[2];
  if (named) return { command: { do: "crop", ratio: SHAPES[named]!, keep }, label: `Crop to ${named === "square" ? "a square" : named}${from}` };
  const [w, h] = [parseSize(m![3]!), parseSize(m![4]!)];
  if (!w || !h) return null;
  // "16 by 9" is a shape and "800 by 600" is a size. In between it is
  // neither for sure, unless "pixels" was said.
  if (!m![5] && Math.max(w, h) <= 32) return { command: { do: "crop", ratio: [w, h], keep }, label: `Crop to ${w} by ${h}${from}` };
  if (!m![5] && Math.min(w, h) < 100) return null;
  return { command: { do: "crop", px: [w, h], keep }, label: `Crop to ${w} by ${h} pixels${from}` };
}

// ── Resize ──────────────────────────────────────────────────────────────────

const TO = `(?:resize|scale|shrink|enlarge)(?: ${OBJ})?(?: (?:down|up))?(?: to)?`;
const WIDE = new RegExp(`^(?:${TO}|make ${OBJ}) ${N}${PX} (wide|across|tall|high)$`);
const WIDTH = new RegExp(`^${TO} (width|height)(?: of)? ${N}${PX}$`);
const EXACT = new RegExp(`^${TO} ${N} by ${N}${PX}$`);
const PERCENT = new RegExp(`^${TO} ${N} percent(?: (?:of )?(?:its |original )?size)?$`);
const BY_PERCENT = new RegExp(`^(shrink|reduce|enlarge)(?: ${OBJ})? by ${N} percent$`);
const TIMES = new RegExp(`^(?:make (${PHOTO})|resize(?: ${OBJ})?(?: to)?) (half|twice|double)(?: (?:as big|(?:its )?size))?$`);
const BARE = new RegExp(`^(?:resize|scale)(?: ${OBJ})?(?: down| up)? to ${N}${PX}$`);

function sizeWords(to: PhotoSize): string {
  if ("percent" in to) return `${to.percent} percent`;
  if ("w" in to && "h" in to) return `${to.w} by ${to.h}`;
  return "w" in to ? `${to.w} wide` : `${to.h} tall`;
}

function parseResize(s: string): Made | null {
  const made = (to: PhotoSize | null, obj: string | undefined): Made | null => {
    if (!to || Object.values(to).some((n) => !n || n < 1)) return null;
    const it = obj === "it";
    return { command: { do: "resize", to, ...(it && { it }) }, label: `Resize ${it ? "it " : ""}to ${sizeWords(to)}` };
  };
  const side = (across: boolean, n: string): PhotoSize | null => {
    const v = parseSize(n);
    return v ? (across ? { w: v } : { h: v }) : null;
  };
  let m = WIDE.exec(s);
  if (m) return made(side(m[4] === "wide" || m[4] === "across", m[3]!), m[1] ?? m[2]);
  if ((m = WIDTH.exec(s))) return made(side(m[2] === "width", m[3]!), m[1]);
  // Before EXACT, which would read “photo by 20 percent” as two sizes.
  if ((m = BY_PERCENT.exec(s))) {
    const by = parseNumber(m[3]!);
    return made(by ? { percent: m[1] === "enlarge" ? 100 + by : 100 - by } : null, m[2]);
  }
  if ((m = EXACT.exec(s))) {
    const [w, h] = [parseSize(m[2]!), parseSize(m[3]!)];
    return made(w && h ? { w, h } : null, m[1]);
  }
  if ((m = PERCENT.exec(s))) {
    const percent = parseNumber(m[2]!);
    return made(percent ? { percent } : null, m[1]);
  }
  if ((m = TIMES.exec(s))) return made({ percent: m[3] === "half" ? 50 : 200 }, m[2]);
  return null;
}

/** "Resize to 1920": two ways to mean it, so both are offered. */
export function sizeChoices(raw: string): string[] {
  const m = BARE.exec(words(raw));
  const n = m && parseSize(m[2]!);
  if (!m || !n) return [];
  const to = `Resize ${m[1] === "it" ? "it " : ""}to ${n}`;
  return [`${to} wide`, `${to} tall`];
}

// ── Quality and export ──────────────────────────────────────────────────────

const QUALITY = /^(?:(?:set|change|make) )?(?:(?:export|photo|picture|image) )?quality(?: (?:to|at|of))? ([a-z0-9 ]+?)(?: percent)?$/;

/** A crop, a resize or the quality, or null. */
export function parseSizing(raw: string): Made | null {
  const s = words(raw);
  const q = QUALITY.exec(s);
  const value = q && parseNumber(q[1]!);
  if (value) return { command: { do: "quality", value }, label: `Quality ${value} percent` };
  return parseCrop(s) ?? parseResize(s);
}

/** Opens Export with these picked. Nothing downloads until the window's own
 *  button. It can end a run of canvas edits ("crop to a square and export as
 *  WebP", matchVoiceCommand.ts), and nothing can follow it. */
export interface VoiceExportMatch {
  kind: "export";
  format?: ExportFormat;
  quality?: number;
  label: string;
  /** The edits said before it, run first. */
  first?: VoiceCanvasMatch;
}

const FORMATS: Record<string, ExportFormat> = {
  jpeg: "jpeg", jpg: "jpeg", "jay peg": "jpeg", "j peg": "jpeg",
  png: "png", "p n g": "png",
  webp: "webp", "web p": "webp",
  avif: "avif",
};
const FORMAT_NAME: Record<ExportFormat, string> = { jpeg: "JPEG", png: "PNG", webp: "WebP", avif: "AVIF" };
const FORMAT = `(${Object.keys(FORMATS).join("|")})(?: (?:file|image|photo|format))?`;
const EXPORT = new RegExp(
  `^(?:export|save|download|convert)(?: ${OBJ})?(?:(?: (?:as|to|in|into))? ${FORMAT})?(?: (?:at|with|in)(?: quality)?(?: of)? ${N}(?: percent)?( quality)?)?$`,
);

const EXPORT_BARE = new RegExp(`^(?:export|save|download)(?: ${OBJ})?$`);

/** `joined`: it ends a run of edits, where "and export it" is enough. */
export function matchVoiceExport(raw: string, joined = false): VoiceExportMatch | null {
  const s = words(raw);
  const m = EXPORT.exec(s);
  if (joined && EXPORT_BARE.test(s)) return { kind: "export", label: "Export" };
  if (!m || (!m[2] && !m[3])) return null;
  const format = m[2] ? FORMATS[m[2]] : undefined;
  let quality: number | undefined;
  if (m[3]) {
    const n = parseNumber(m[3]);
    // "at 80" alone could be a size.
    if (n === null || !/\b(?:quality|percent)\b/.test(s)) return null;
    quality = n;
  }
  const label = `Export${format ? ` as ${FORMAT_NAME[format]}` : ""}${quality !== undefined ? ` at ${quality} percent quality` : ""}`;
  return { kind: "export", ...(format && { format }), ...(quality !== undefined && { quality }), label };
}

/** For the help sheet; voiceSize.test.ts says every one to the matcher. */
export const SIZE_PATTERNS: { say: string[]; does: string }[] = [
  { say: ["crop to a square", "crop to 16 by 9"], does: "Any shape, from the middle" },
  { say: ["crop to a square from the top"], does: "Choose which part to keep" },
  { say: ["crop 100 pixels off the left", "trim every side by 5 percent"], does: "Cut from one side, or all of them" },
  { say: ["apply the crop"], does: "Crop to the box you drew" },
  { say: ["resize to 1920 wide", "resize to 1080 tall"], does: "The other side follows" },
  { say: ["resize to 50 percent", "make the photo half the size"], does: "By how much" },
  { say: ["crop to a square and resize to 1080 wide"], does: "Both, in order" },
  { say: ["crop to a square and export as WebP"], does: "Edit, then open Export" },
  { say: ["quality 80"], does: "How much a JPEG, WebP or AVIF keeps" },
  { say: ["export as WebP", "export as JPEG at 80 percent quality"], does: "Opens Export with that picked" },
];

export const SIZE_VOCABULARY: readonly string[] = [
  "crop to a square", "crop to 16 by 9", "apply the crop", "resize to 1920 wide", "resize to 50 percent", "export as WebP", "export as JPEG", "export as PNG",
];
