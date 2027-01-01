// Export › Responsive set: one edited photo at several widths and formats, as
// one ZIP, with an optional HTML example. The pure parts; the dialog is
// components/ResponsiveSet.tsx.
//
// A file is a recipe's work (lib/applyRecipe: geometry, Lanczos3, encode)
// with a recipe built for that one file and never saved. Every file starts
// from the same full capture, never from another size.
import { applyRecipe } from "@/lib/applyRecipe";
import { EXT, MIME, formatFromMime, type ExportFormat } from "@/lib/exportImage";
import type { CameraInfo } from "@/lib/exif/cameraInfo";
import { recipeFileStem, recipeGeometry } from "@/lib/exportRecipes";
import { WrongFormatError } from "@/lib/qualityProof";

const SET_WIDTHS: readonly number[] = [480, 768, 1200, 1920];
export const SET_FORMATS = ["webp", "avif", "jpeg"] as const satisfies readonly ExportFormat[];
export type SetFormat = (typeof SET_FORMATS)[number];

export interface SetRow {
  width: number;
  /** What the height comes to; null when the image is narrower than `width`. */
  height: number | null;
  /** The image's own width, offered when even the smallest size is too wide. */
  native: boolean;
}

export interface SetCell {
  width: number;
  format: SetFormat;
}

export interface SetFile extends SetCell {
  name: string;
  height: number;
  blob: Blob;
}

/** One capture of the edited image, and the camera info its files get. */
export interface SetSource {
  width: number;
  height: number;
  rgba: Uint8Array;
  finalize: (blob: Blob, format: ExportFormat, width: number, height: number) => Promise<Blob>;
}
export type PrepareResponsiveSet = (choice: CameraInfo) => Promise<SetSource | null>;

export const cellId = (c: SetCell) => `${c.width}.${c.format}`;

/** The sizes for a `w`×`h` image. Nothing is ever enlarged: a wider size is
 *  listed without a height, so the dialog can say why it is off. */
export function setRows(w: number, h: number): SetRow[] {
  const rows = SET_WIDTHS.map((width) => ({
    width,
    height: width <= w ? recipeGeometry(w, h, { fit: "width", size: width }).height : null,
    native: false,
  }));
  return w < SET_WIDTHS[0]! ? [{ width: w, height: h, native: true }, ...rows] : rows;
}

/** Ticked to start with: WebP and AVIF at every size that fits, and JPEG at
 *  the large ones (or the only one), for browsers that read neither. */
export function defaultCells(rows: readonly SetRow[]): SetCell[] {
  return rows
    .filter((r) => r.height !== null)
    .flatMap((r) =>
      SET_FORMATS.filter((f) => f !== "jpeg" || r.native || r.width >= 1200).map((format) => ({ width: r.width, format })),
    );
}

/** `naji-480.webp`. Width and format differ in every cell, so names never
 *  collide. The stem goes through the recipes' own name rules. */
export function setFileName(stem: string, cell: SetCell, height: number): string {
  return `${recipeFileStem("{name}-{width}", { name: stem, n: 1, w: cell.width, h: height })}${EXT[cell.format]}`;
}

/** Make one file. Throws rather than pass off another format's bytes. */
export async function makeSetFile(source: SetSource, cell: SetCell, quality: number, stem: string): Promise<SetFile> {
  const made = await applyRecipe(source.rgba, source.width, source.height, {
    id: "",
    name: "",
    size: { fit: "width", size: cell.width },
    format: cell.format,
    quality,
    pattern: "",
  });
  if (formatFromMime(made.blob.type) !== cell.format) throw new WrongFormatError(made.blob.type);
  return {
    ...cell,
    height: made.height,
    name: setFileName(stem, cell, made.height),
    blob: await source.finalize(made.blob, cell.format, made.width, made.height),
  };
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Smallest modern format first; a browser takes the first it can read. */
const PREFERENCE: readonly SetFormat[] = ["avif", "webp", "jpeg"];

/** A page with a working `<picture>` over exactly these files. */
export function responsiveHtml(
  files: readonly Omit<SetFile, "blob">[],
  text: { lang: string; title: string; alt: string; sizesNote: string },
): string {
  const groups = PREFERENCE.map((format) => ({
    format,
    files: files.filter((f) => f.format === format).sort((a, b) => a.width - b.width),
  })).filter((g) => g.files.length > 0);
  // The last format is the one every other is a better version of: it is the
  // <img>, which a browser that knows no <source> shows.
  const fallback = groups[groups.length - 1];
  if (!fallback) throw new Error("no files");
  // Encoded: a space or a comma in a name would end a srcset entry.
  const url = (name: string) => escapeHtml(encodeURIComponent(name));
  const srcset = (list: typeof files) => list.map((f) => `${url(f.name)} ${f.width}w`).join(", ");
  const largest = fallback.files[fallback.files.length - 1]!;
  return [
    "<!doctype html>",
    `<html lang="${escapeHtml(text.lang)}">`,
    "<head>",
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    `  <title>${escapeHtml(text.title)}</title>`,
    "</head>",
    "<body>",
    `  <!-- ${escapeHtml(text.sizesNote)} -->`,
    "  <picture>",
    ...groups
      .slice(0, -1)
      .map((g) => `    <source type="${MIME[g.format]}" srcset="${srcset(g.files)}" sizes="100vw">`),
    "    <img",
    `      src="${url(largest.name)}"`,
    `      srcset="${srcset(fallback.files)}"`,
    '      sizes="100vw"',
    `      width="${largest.width}"`,
    `      height="${largest.height}"`,
    `      alt="${escapeHtml(text.alt)}"`,
    '      style="max-width: 100%; height: auto"',
    "    >",
    "  </picture>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}

export async function zipSet(files: readonly SetFile[], html: string | null): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.blob);
  if (html !== null) zip.file("index.html", html);
  return zip.generateAsync({ type: "blob" });
}
