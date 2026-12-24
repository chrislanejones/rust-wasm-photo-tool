// What an export recipe says on screen, in the reader's language. Apart from
// lib/exportRecipes.ts because preferences.ts imports that module and i18n
// imports preferences: a `t` there would be an import cycle.
import type { ExportFormat } from "@/lib/exportImage";
import { recipeGeometry, type ExportRecipe, type RecipeSize } from "@/lib/exportRecipes";
import { t, type MessageKey } from "@/lib/i18n";

const BUILT_IN_NAME: Readonly<Record<string, MessageKey>> = {
  "builtin:article": "files.recipe.article",
  "builtin:product": "files.recipe.product",
  "builtin:social": "files.recipe.social",
  "builtin:web-1600": "files.recipe.web",
  "builtin:email-small": "files.recipe.email",
};

/** A built-in recipe's name in the reader's language; a saved one's as the
 *  person typed it. */
export function recipeName(r: ExportRecipe): string {
  const key = BUILT_IN_NAME[r.id];
  return key ? (t as (key: MessageKey) => string)(key) : r.name;
}

/** "1080×1350 JPEG" — what a recipe writes, for the dialog's line. */
export function describeRecipe(r: ExportRecipe): string {
  const format = r.format.toUpperCase();
  switch (r.size.fit) {
    case "exact":
      return `${r.size.width}×${r.size.height} ${format}`;
    case "width":
      return t("files.recipe.writes.width", { size: r.size.size, format });
    case "long":
      return t("files.recipe.writes.long", { size: r.size.size, format });
    case "keep":
      return t("files.recipe.writes.keep", { format });
  }
}

const FORMAT_LABEL: Record<ExportFormat, string> = { png: "PNG", jpeg: "JPEG", webp: "WebP", avif: "AVIF" };

/** A recipe's size, in words: "1600 px long edge". */
function sizeWords(size: RecipeSize): string {
  switch (size.fit) {
    case "exact":
      return `${size.width}×${size.height}`;
    case "width":
      return t("files.recipe.size.width", { size: size.size });
    case "long":
      return t("files.recipe.size.long", { size: size.size });
    case "keep":
      return t("recipe.size.original");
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

  pair(t("files.recipe.term.format"), FORMAT_LABEL[current.format], FORMAT_LABEL[recipe.format]);

  const photo = current.photo && current.photo.w > 0 && current.photo.h > 0 ? current.photo : null;
  if (photo) {
    const g = recipeGeometry(photo.w, photo.h, recipe.size);
    pair(t("recipe.size"), `${photo.w}×${photo.h}`, `${g.width}×${g.height}`);
    const c = crops(photo.w, photo.h);
    if (c) rows.push({ term: t("files.recipe.term.crop"), value: t("files.recipe.crop.one", { width: c.crop.width, height: c.crop.height }), changed: true });
  } else {
    rows.push({ term: t("recipe.size"), value: sizeWords(recipe.size), changed: recipe.size.fit !== "keep" });
    const shapes = (current.shapes ?? []).filter((s) => s.w > 0 && s.h > 0);
    const cropped = shapes.filter((s) => crops(s.w, s.h)).length;
    if (cropped) rows.push({ term: t("files.recipe.term.crop"), value: t("files.recipe.crop.all", { cropped, total: shapes.length }), changed: true });
  }

  pair(t("files.recipe.term.quality"), String(current.quality), String(recipe.quality));
  return rows;
}
