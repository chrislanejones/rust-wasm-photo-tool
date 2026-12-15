// Export recipes (Night 10-28, 229): a named size + format + quality + file
// name pattern that Download All applies to the ZIP. A recipe shapes the
// EXPORT only; the photos in the gallery are never changed by it.
//
// The built-ins live here, in code. Recipes a person saves live in
// Preferences (`exportRecipes`), so they travel with the prefs document:
// local when signed out, synced across devices when signed in (ADR-061).
import type { ExportFormat } from "@/lib/exportImage";
import type { CameraInfo } from "@/lib/exif/cameraInfo";
import { expandNameTokens } from "@/lib/nameTokens";

// A local copy, type-checked against ExportFormat: preferences.ts imports this
// module, and exportImage pulls in the engine, so a value import would drag
// the codec into every prefs reader.
const FORMATS: readonly ExportFormat[] = ["png", "jpeg", "webp", "avif"];
// Same reason: a type-checked local copy of lib/exif/cameraInfo's choices.
const CAMERA_INFO: readonly CameraInfo[] = ["keep", "location", "all"];

export type RecipeSize =
  /** Fill exactly W×H, cropping the overflow from the center. Upscales when
   *  the photo is smaller — "1080×1350" means every file is 1080×1350. */
  | { fit: "exact"; width: number; height: number }
  /** No wider (or no longer on the long edge) than `size`. Never upscales. */
  | { fit: "width" | "long"; size: number }
  | { fit: "keep" };

export interface ExportRecipe {
  id: string;
  name: string;
  size: RecipeSize;
  format: ExportFormat;
  /** 1..100. PNG below 100 reduces colors (v9.40). */
  quality: number;
  /** File name. Tokens are the shared rename set (lib/nameTokens.ts:
   *  {name} {original} {n} {date} {date:FORMAT} {width} {height} {ext}), where
   *  {width}/{height}/{ext} describe the OUTPUT file. {w} and {h}, the names
   *  before ticket 237, still work. The extension is added. */
  pattern: string;
  /** Camera info for this recipe's files (Night 11-21, 231, ADR-108). Absent
   *  = whatever the Download dialog says at export time; the built-ins are
   *  absent. A device older than this field drops it on its next save, which
   *  degrades to that same "use the dialog's choice". */
  cameraInfo?: CameraInfo;
}

export const BUILT_IN_RECIPES: readonly ExportRecipe[] = [
  // Examples to start from (Night 3): each keeps the photo's shape — no
  // forced crop and no promise about any one site. Edit makes a copy of one
  // under Saved; crop with Crop first for a set shape.
  {
    id: "builtin:article",
    name: "Article image",
    size: { fit: "width", size: 1200 },
    format: "webp",
    quality: 80,
    pattern: "{name}-article",
  },
  {
    id: "builtin:product",
    name: "Product photo",
    size: { fit: "long", size: 2000 },
    format: "jpeg",
    quality: 90,
    pattern: "{name}-product",
  },
  {
    id: "builtin:social",
    name: "Social card",
    size: { fit: "long", size: 1200 },
    format: "jpeg",
    quality: 85,
    pattern: "{name}-social",
  },
  {
    id: "builtin:instagram",
    name: "Instagram 1080×1350",
    size: { fit: "exact", width: 1080, height: 1350 },
    format: "jpeg",
    quality: 85,
    pattern: "{name}-instagram",
  },
  {
    id: "builtin:web-1600",
    name: "Web 1600",
    size: { fit: "long", size: 1600 },
    format: "webp",
    quality: 80,
    pattern: "{name}",
  },
  {
    id: "builtin:email-small",
    name: "Email small",
    size: { fit: "long", size: 1024 },
    format: "jpeg",
    quality: 70,
    pattern: "{name}-small",
  },
];

/** Saved recipes kept at most — the prefs document is one small blob. */
export const MAX_SAVED_RECIPES = 20;
/** The largest side a saved recipe may ask for; a bigger one is dropped on load. */
export const MAX_RECIPE_PX = 16384;

/** What a `w × h` photo becomes: the source rect to take, and the output
 *  size to scale it to. */
export function recipeGeometry(
  w: number,
  h: number,
  size: RecipeSize,
): { crop: { x: number; y: number; width: number; height: number }; width: number; height: number } {
  const whole = { x: 0, y: 0, width: w, height: h };
  switch (size.fit) {
    case "keep":
      return { crop: whole, width: w, height: h };
    case "width":
    case "long": {
      const axis = size.fit === "width" ? w : Math.max(w, h);
      if (axis <= size.size) return { crop: whole, width: w, height: h };
      const s = size.size / axis;
      return { crop: whole, width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
    }
    case "exact": {
      // Cover: the largest centered rect of the target's shape.
      const target = size.width / size.height;
      let cw = w;
      let ch = Math.round(w / target);
      if (ch > h) {
        ch = h;
        cw = Math.round(h * target);
      }
      cw = Math.min(w, Math.max(1, cw));
      ch = Math.min(h, Math.max(1, ch));
      const x = Math.floor((w - cw) / 2);
      const y = Math.floor((h - ch) / 2);
      return { crop: { x, y, width: cw, height: ch }, width: size.width, height: size.height };
    }
  }
}

/** What `recipeFileStem` needs about one output file. */
export interface RecipeStemInput {
  /** The photo's gallery name. */
  name: string;
  /** Its position in the ZIP, from 1. */
  n: number;
  /** The output size. */
  w: number;
  h: number;
  /** The output file type without the dot, e.g. `jpg`. */
  ext?: string;
  /** From lib/photoNameFacts.ts, when the pattern uses them. */
  original?: string;
  dateTaken?: string;
  fileDate?: number;
}

/** Fill the pattern through the shared formatter (lib/nameTokens.ts). Then
 *  characters a file system refuses, including any the person typed, become
 *  "-"; an empty result falls back to the photo's name. No extension — the
 *  caller adds it. */
export function recipeFileStem(pattern: string, t: RecipeStemInput): string {
  const filled = expandNameTokens(
    pattern,
    {
      name: t.name,
      original: t.original,
      n: String(t.n),
      width: t.w,
      height: t.h,
      ext: t.ext ?? "",
      dateTaken: t.dateTaken,
      fileDate: t.fileDate,
    },
    { w: String(t.w), h: String(t.h) },
  );
  const safe = [...filled]
    .map((c) => (c.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(c) ? "-" : c))
    .join("")
    .trim();
  return safe || t.name || "image";
}

/** The recipe for an id, from the built-ins and the saved ones. */
export function findRecipe(id: string | null, saved: readonly ExportRecipe[]): ExportRecipe | null {
  if (!id) return null;
  return BUILT_IN_RECIPES.find((r) => r.id === id) ?? saved.find((r) => r.id === id) ?? null;
}

const px = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 1 && v <= MAX_RECIPE_PX ? Math.round(v) : null;

function normalizeSize(v: unknown): RecipeSize | null {
  if (!v || typeof v !== "object") return null;
  const s = v as Record<string, unknown>;
  if (s.fit === "keep") return { fit: "keep" };
  if (s.fit === "width" || s.fit === "long") {
    const size = px(s.size);
    return size === null ? null : { fit: s.fit, size };
  }
  if (s.fit === "exact") {
    const width = px(s.width);
    const height = px(s.height);
    return width === null || height === null ? null : { fit: "exact", width, height };
  }
  return null;
}

/** Validate saved recipes from storage or another device. A bad entry is
 *  dropped rather than clamped into something the person never saved. */
export function normalizeRecipes(v: unknown): ExportRecipe[] {
  if (!Array.isArray(v)) return [];
  const out: ExportRecipe[] = [];
  const ids = new Set<string>();
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const size = normalizeSize(r.size);
    if (
      typeof r.id !== "string" ||
      !r.id ||
      r.id.startsWith("builtin:") ||
      ids.has(r.id) ||
      typeof r.name !== "string" ||
      !r.name.trim() ||
      !size ||
      !FORMATS.includes(r.format as ExportFormat) ||
      typeof r.quality !== "number" ||
      !Number.isFinite(r.quality) ||
      typeof r.pattern !== "string"
    ) {
      continue;
    }
    ids.add(r.id);
    out.push({
      id: r.id,
      name: r.name.trim().slice(0, 60),
      size,
      format: r.format as ExportFormat,
      quality: Math.min(100, Math.max(1, Math.round(r.quality))),
      pattern: r.pattern.slice(0, 120) || "{name}",
      ...(CAMERA_INFO.includes(r.cameraInfo as CameraInfo) ? { cameraInfo: r.cameraInfo as CameraInfo } : {}),
    });
    if (out.length === MAX_SAVED_RECIPES) break;
  }
  return out;
}

/** "1080×1350 JPEG" — what a recipe writes, for the dialog's line. */
export function describeRecipe(r: ExportRecipe): string {
  const fmt = r.format.toUpperCase();
  switch (r.size.fit) {
    case "exact":
      return `${r.size.width}×${r.size.height} ${fmt}`;
    case "width":
      return `${r.size.size} px wide ${fmt}`;
    case "long":
      return `${r.size.size} px long edge ${fmt}`;
    case "keep":
      return `same size ${fmt}`;
  }
}

const FORMAT_LABEL: Record<ExportFormat, string> = { png: "PNG", jpeg: "JPEG", webp: "WebP", avif: "AVIF" };

/** A recipe's size, in words: "1600 px long edge". */
function sizeWords(size: RecipeSize): string {
  switch (size.fit) {
    case "exact":
      return `${size.width}×${size.height}`;
    case "width":
      return `${size.size} px wide`;
    case "long":
      return `${size.size} px long edge`;
    case "keep":
      return "Original size";
  }
}

/** One row of the "what this recipe changes" list. `changed` rows read
 *  "before → after"; the rest name the value that stays. */
export interface RecipeChangeRow {
  term: string;
  value: string;
  changed: boolean;
}

/** What picking `recipe` changes, before anything is written (Night 3:
 *  "show which settings will change before applying"). `current` is the
 *  dialog as it stands: its format and quality, and either
 *  - `photo`: the one photo a Selected download writes, at the size the
 *    export starts from — the size row is then exact, "4000×3000 → 1200×900";
 *  - `shapes`: every photo a ZIP covers. A ZIP takes an edited photo from its
 *    edit and an untouched one from its full-size file, which the dialog
 *    can't know without loading each, so only the SHAPE is trusted: the size
 *    row gives the rule, and an exact size says how many it crops.
 *  Pure: the numbers come from the export's own geometry (recipeGeometry). */
export function recipeChangeRows(
  recipe: ExportRecipe,
  current: {
    format: ExportFormat;
    quality: number;
    photo?: { w: number; h: number } | null;
    shapes?: readonly { w: number; h: number }[];
  },
): RecipeChangeRow[] {
  const rows: RecipeChangeRow[] = [];
  const pair = (term: string, from: string, to: string) =>
    rows.push(from === to ? { term, value: to, changed: false } : { term, value: `${from} → ${to}`, changed: true });
  // A crop of a pixel or less is rounding, not a crop.
  const crops = (w: number, h: number) => {
    const g = recipeGeometry(w, h, recipe.size);
    return w - g.crop.width > 1 || h - g.crop.height > 1 ? g : null;
  };

  pair("Format", FORMAT_LABEL[current.format], FORMAT_LABEL[recipe.format]);

  const photo = current.photo && current.photo.w > 0 && current.photo.h > 0 ? current.photo : null;
  if (photo) {
    const g = recipeGeometry(photo.w, photo.h, recipe.size);
    pair("Size", `${photo.w}×${photo.h}`, `${g.width}×${g.height}`);
    const c = crops(photo.w, photo.h);
    if (c) rows.push({ term: "Crop", value: `${c.crop.width}×${c.crop.height} from the center`, changed: true });
  } else {
    rows.push({ term: "Size", value: sizeWords(recipe.size), changed: recipe.size.fit !== "keep" });
    const shapes = (current.shapes ?? []).filter((s) => s.w > 0 && s.h > 0);
    const cropped = shapes.filter((s) => crops(s.w, s.h)).length;
    if (cropped) rows.push({ term: "Crop", value: `${cropped} of ${shapes.length}, from the center`, changed: true });
  }

  pair("Quality", String(current.quality), String(recipe.quality));
  return rows;
}
