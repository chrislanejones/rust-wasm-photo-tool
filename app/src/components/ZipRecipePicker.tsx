// Export › All images › Recipe (Night 10-28, 229). Pick a recipe for the next
// ZIP, or save the current choices as one. A recipe shapes the export only;
// it never changes a photo in the gallery (lib/exportRecipes.ts).
//
// Shown on both panes (Chris, 11-24-2026: "can single image have recipe too"):
// on Selected image it sits under the File Name field and shapes that one
// file; on All images it shapes every file in the ZIP. Under the menu, the
// settings list spells out what you will get — size, quality, naming (All
// only: on Selected the name field above is the name), camera info — term on
// the left, value on the right.
//
// Saved recipes are Preferences, so they stay on this device when signed out
// and follow a signed-in person to their other devices (ADR-061).
//
// Night 3 (export recipes): the built-ins open with three examples — Article
// image, Product photo, Social card — that keep each photo's shape. Edit
// opens the form filled from the picked recipe: a saved one is updated in
// place, a built-in is saved as a copy under Saved. With a recipe picked the
// settings list says what it CHANGES, "JPEG → WebP", "4000×3000 → 1200×900",
// worked out by the export's own geometry before anything is written. A
// recipe holds settings only: no pixels, no thumbnail, no photo id.
import { useEffect, useId, useRef, useState } from "react";
import { Pencil, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ControlRow } from "@/components/ui/control-row";
import { SelectField } from "@/components/ui/select-field";
import { NumberField, TextField } from "@/components/ui/number-field";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { cameraInfoOf, type CameraInfo } from "@/lib/exif/cameraInfo";
import { useT, type MessageKey } from "@/lib/i18n";
import { PANEL_DIVIDER } from "@/lib/styles";
import { usePreferences } from "@/lib/preferences";
import {
  BUILT_IN_RECIPES,
  MAX_RECIPE_PX,
  MAX_SAVED_RECIPES,
  findRecipe,
  type ExportRecipe,
  type RecipeSize,
} from "@/lib/exportRecipes";
import { describeRecipe, recipeChangeRows, recipeName } from "@/lib/recipeText";
import type { ExportFormat } from "@/lib/exportImage";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { NAME_TOKENS } from "@/lib/nameTokens";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";
import { useToolStore } from "@/stores/useToolStore";
import { useGalleryStore } from "@/stores/useGalleryStore";

const FIT_OPTIONS = [
  { id: "exact", label: "recipe.fit.exact" },
  { id: "long", label: "recipe.fit.long" },
  { id: "width", label: "recipe.fit.width" },
  { id: "keep", label: "recipe.fit.keep" },
] as const;
type Fit = (typeof FIT_OPTIONS)[number]["id"];

const FORMAT_OPTIONS = [
  { id: "jpeg", label: "JPEG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
  { id: "avif", label: "AVIF" },
] as const satisfies readonly { id: ExportFormat; label: string }[];

const CAMERA_INFO = {
  keep: "camera.keep",
  location: "camera.location",
  all: "camera.all",
} as const satisfies Record<CameraInfo, MessageKey>;

const isBuiltIn = (r: ExportRecipe) => r.id.startsWith("builtin:");

export function ZipRecipePicker({
  zipFormat,
  scope = "all",
  size,
  zipPhotos,
}: {
  zipFormat: ExportFormat;
  /** `selected` — one file, named by the field above. `all` — the ZIP. */
  scope?: "selected" | "all";
  /** Selected: the size the export writes from now, edits included. Without
   *  it, the open photo's gallery size (which an unsaved crop has not reached
   *  yet). */
  size?: { width: number; height: number };
  /** The photos in the ZIP; every photo without it. */
  zipPhotos?: PhotoEntry[];
}) {
  const t = useT();
  const [prefs, applyPrefs] = usePreferences();
  const recipeId = useZipRecipeStore((s) => s.recipeId);
  const setRecipeId = useZipRecipeStore((s) => s.setRecipeId);
  const quality = useToolStore((s) => s.quality);
  const photos = useGalleryStore((s) => s.photos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const recipe = findRecipe(recipeId, prefs.exportRecipes);
  const saved = prefs.exportRecipes;
  const selectId = useId();

  const [saving, setSaving] = useState(false);
  // The recipe the form was opened from by Edit; null for a new one.
  const [editing, setEditing] = useState<ExportRecipe | null>(null);
  const [name, setName] = useState("");
  const [fit, setFit] = useState<Fit>("long");
  const [w, setW] = useState(1600);
  const [h, setH] = useState(1600);
  const [q, setQ] = useState(quality);
  const [fmt, setFmt] = useState<ExportFormat>(zipFormat);
  const [pattern, setPattern] = useState("{name}");
  // Edit and Save recipe put the keyboard in the form's first field, on every
  // open (the form may already be showing when Edit is pressed again).
  const formRef = useRef<HTMLFormElement>(null);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    if (opened) formRef.current?.querySelector("input")?.focus();
  }, [opened]);

  // Updating in place: a saved recipe opened by Edit. A built-in opened by
  // Edit is saved as a new recipe, so it counts against the cap like one.
  const inPlace = editing !== null && !isBuiltIn(editing);
  const sizeOf = (): RecipeSize =>
    fit === "keep" ? { fit } : fit === "exact" ? { fit, width: w, height: h } : { fit, size: w };
  // The same bounds the saved list is loaded with: a side it would drop must
  // not be saved, or an update in place would delete the recipe it replaces.
  const sideOk = (v: number) => Number.isFinite(v) && v >= 1 && v <= MAX_RECIPE_PX;
  const canSave =
    name.trim().length > 0 &&
    (fit === "keep" || sideOk(w)) &&
    (fit !== "exact" || sideOk(h)) &&
    (inPlace || saved.length < MAX_SAVED_RECIPES);
  // Camera info: an edited recipe keeps its own; a new one (or a copy of a
  // built-in, which has none) takes the dialog's choice right now.
  const formCameraInfo = (inPlace ? editing?.cameraInfo : undefined) ?? cameraInfoOf(prefs);

  const openNew = () => {
    setEditing(null);
    setName("");
    setFit("long");
    setW(1600);
    setH(1600);
    setQ(quality);
    setFmt(zipFormat);
    setPattern("{name}");
    setSaving(true);
    setOpened((n) => n + 1);
  };

  const openEdit = (r: ExportRecipe) => {
    setEditing(r);
    setName(isBuiltIn(r) ? t("files.recipe.copyName", { name: recipeName(r) }) : r.name);
    setFit(r.size.fit);
    setW(r.size.fit === "exact" ? r.size.width : r.size.fit === "keep" ? 1600 : r.size.size);
    setH(r.size.fit === "exact" ? r.size.height : 1600);
    setQ(r.quality);
    setFmt(r.format);
    setPattern(r.pattern);
    setSaving(true);
    setOpened((n) => n + 1);
  };

  const save = () => {
    if (!canSave) return;
    const r: ExportRecipe = {
      id: inPlace && editing ? editing.id : `r-${Date.now().toString(36)}`,
      name: name.trim(),
      size: sizeOf(),
      format: fmt,
      quality: Math.min(100, Math.max(1, Math.round(q))),
      pattern: pattern.trim() || "{name}",
      cameraInfo: formCameraInfo,
    };
    applyPrefs({
      ...prefs,
      exportRecipes: inPlace ? saved.map((x) => (x.id === r.id ? r : x)) : [...saved, r],
    });
    setRecipeId(r.id);
    setSaving(false);
    setEditing(null);
    setName("");
  };

  // What the picked recipe changes. Selected writes the open photo from its
  // working size (the size the editor holds, which the export captures); a
  // ZIP's sizes are only known as shapes (see recipeChangeRows).
  const dims = (p: (typeof photos)[number]) => ({
    w: p.workingWidth || p.origWidth,
    h: p.workingHeight || p.origHeight,
  });
  const active = photos.find((p) => p.id === activePhotoId);
  const selectedSize =
    size && size.width > 0 && size.height > 0 ? { w: size.width, h: size.height } : active ? dims(active) : null;
  const changes = recipe
    ? recipeChangeRows(
        recipe,
        scope === "selected"
          ? { format: zipFormat, quality, photo: selectedSize }
          : { format: zipFormat, quality, shapes: (zipPhotos ?? photos).map(dims) },
      )
    : null;

  const remove = (id: string) => {
    applyPrefs({ ...prefs, exportRecipes: saved.filter((r) => r.id !== id) });
    if (recipeId === id) setRecipeId(null);
    // Its edit form has nothing left to update.
    if (editing?.id === id) {
      setSaving(false);
      setEditing(null);
      setName("");
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={selectId} className="block text-xs font-semibold text-text-muted">
        {t("recipe.label")}
      </label>
      {/* The menu takes three quarters of the row and Save the last quarter
          (Chris, 11-23-2026). Delete sits inside the menu's share, beside it,
          only while a saved recipe is picked. */}
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-[3] items-center gap-2">
          <div className="min-w-0 flex-1">
          <SelectField
            id={selectId}
            value={recipeId ?? ""}
            onChange={(e) => setRecipeId(e.target.value || null)}
          >
            <option value="">
              {scope === "all" ? t("recipe.custom.all") : t("recipe.custom.one")}
            </option>
            <optgroup label={t("recipe.group.builtIn")}>
              {BUILT_IN_RECIPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {recipeName(r)}
                </option>
              ))}
            </optgroup>
            {saved.length > 0 && (
              <optgroup label={t("recipe.group.saved")}>
                {saved.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            )}
          </SelectField>
          </div>
          {recipe && (
            <Button
              size="default"
              title={t(isBuiltIn(recipe) ? "recipe.edit.tooltip.copy" : "recipe.edit.tooltip", { name: recipeName(recipe) })}
              onClick={() => openEdit(recipe)}
              disabled={isBuiltIn(recipe) && saved.length >= MAX_SAVED_RECIPES}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="sr-only">{t("recipe.edit")}</span>
            </Button>
          )}
          {recipe && !isBuiltIn(recipe) && (
            <Button
              size="default"
              title={t("recipe.delete.tooltip", { name: recipe.name })}
              onClick={() => remove(recipe.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="sr-only">{t("recipe.delete")}</span>
            </Button>
          )}
        </div>
        {/* Hidden while the form is open: the form's own Save recipe is the
            one to press then. */}
        {!saving && (
          <Button
            size="default"
            className="flex-1"
            onClick={openNew}
            disabled={saved.length >= MAX_SAVED_RECIPES}
            title={t("recipe.save.tooltip")}
          >
            <Save className="h-3.5 w-3.5" />
            {t("recipe.save")}
          </Button>
        )}
      </div>

      {/* What you will get, in plain rows: the term on the left, its value
          pushed to the right (Chris, 11-24-2026). */}
      <dl
        aria-label={scope === "all" ? t("recipe.settings.batch") : t("recipe.settings.image")}
        title={recipe ? describeRecipe(recipe) : undefined}
        className={`${PANEL_DIVIDER} grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-2xs`}
      >
        {[
          ...(changes ?? [{ term: t("recipe.size"), value: t("recipe.size.original"), changed: false }]),
          ...(scope === "all"
            ? [
                {
                  term: t("recipe.naming"),
                  value: recipe && recipe.pattern !== "{name}" ? recipe.pattern : t("recipe.naming.original"),
                  changed: false,
                },
              ]
            : []),
          { term: t("recipe.cameraInfo"), value: t(CAMERA_INFO[recipe?.cameraInfo ?? cameraInfoOf(prefs)]), changed: false },
        ].map(({ term, value, changed }) => (
          <div key={term} className="contents">
            <dt className="text-theme-muted-foreground">{term}</dt>
            <dd className={`text-right text-text-primary${changed ? " font-semibold" : ""}`} data-changed={changed || undefined}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {recipe && (
        <p className="text-2xs text-theme-muted-foreground">
          {recipe.size.fit === "exact"
            ? t("recipe.note.exact")
            : t("recipe.note.keepsShape")}
        </p>
      )}

      {saving && (
        <form
          ref={formRef}
          aria-label={inPlace ? t("recipe.edit") : t("recipe.form.new")}
          className="space-y-2 rounded-md border border-border p-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <TextField label={t("recipe.form.name")} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("recipe.form.name.placeholder")} />
          <ControlRow label={t("recipe.form.format")}>
            {({ labelId }) => (
              <ToolButtonGroup
                aria-labelledby={labelId}
                options={FORMAT_OPTIONS}
                value={fmt}
                onChange={setFmt}
                columns={4}
              />
            )}
          </ControlRow>
          <ControlRow label={t("recipe.size")}>
            {({ labelId }) => (
              <ToolButtonGroup
                aria-labelledby={labelId}
                options={FIT_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
                value={fit}
                onChange={setFit}
                columns={4}
              />
            )}
          </ControlRow>
          {fit !== "keep" && (
            <div className="flex gap-2">
              <NumberField
                label={fit === "exact" ? t("recipe.form.widthPx") : t("recipe.form.sizePx")}
                min={1}
                max={MAX_RECIPE_PX}
                value={w}
                onChange={(e) => setW(Math.round(Number(e.target.value)) || 0)}
              />
              {fit === "exact" && (
                <NumberField
                  label={t("recipe.form.heightPx")}
                  min={1}
                  max={MAX_RECIPE_PX}
                  value={h}
                  onChange={(e) => setH(Math.round(Number(e.target.value)) || 0)}
                />
              )}
            </div>
          )}
          <div className="flex gap-2">
            <NumberField label={t("recipe.form.quality")} min={1} max={100} value={q} onChange={(e) => setQ(Number(e.target.value))} />
            <TextField label={t("recipe.form.pattern")} value={pattern} onChange={(e) => setPattern(e.target.value)} />
          </div>
          <p className="text-2xs text-theme-muted-foreground">
            {t("recipe.form.note", {
              choice: t(CAMERA_INFO[formCameraInfo]),
              tokens: NAME_TOKENS.map((n) => n.token).join(" "),
              // Tokens to type, shown as they are.
              width: "{width}",
              height: "{height}",
              ext: "{ext}",
            })}
          </p>
          <div className="flex justify-end gap-2">
            <Button
              size="default"
              type="button"
              onClick={() => {
                setSaving(false);
                setEditing(null);
              }}
            >
              {t("dialog.cancel")}
            </Button>
            <Button size="default" type="submit" disabled={!canSave}>
              {inPlace ? t("recipe.form.update") : t("recipe.save")}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
