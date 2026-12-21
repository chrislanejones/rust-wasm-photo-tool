// @vitest-environment jsdom
//
// Export › Recipe (Night 3, export recipes): the examples, Edit — a copy of a
// built-in, a saved one updated in place — and the rows that say what a
// recipe changes before anything is written. A recipe is settings only.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
import { TooltipProvider } from "@/components/ui/tooltip";
import { ZipRecipePicker } from "./ZipRecipePicker";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { DEFAULT_PREFERENCES, commitPreferences, readPreferences } from "@/lib/preferences";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";

const photo = (id: string, w: number, h: number) =>
  ({ id, name: id, workingWidth: w, workingHeight: h, origWidth: w, origHeight: h }) as unknown as PhotoEntry;

beforeEach(() => {
  localStorage.clear();
  // Preferences live in memory as well as storage: start each test with none saved.
  commitPreferences({ ...DEFAULT_PREFERENCES, exportRecipes: [] });
  useZipRecipeStore.getState().setRecipeId(null);
  useGalleryStore.setState({ photos: [photo("a", 4000, 3000), photo("b", 800, 600)], activePhotoId: "a" });
  useToolStore.setState({ quality: 75 });
});
afterEach(() => useZipRecipeStore.getState().setRecipeId(null));

const renderPicker = (scope: "selected" | "all" = "selected") =>
  render(<ZipRecipePicker zipFormat="jpeg" scope={scope} />, { wrapper: TooltipProvider });

const rows = (label: string) =>
  within(screen.getByLabelText(label))
    .getAllByRole("definition")
    .map((d) => `${d.previousElementSibling?.textContent}: ${d.textContent}`);

it("the examples lead the built-ins", () => {
  renderPicker();
  const group = screen.getByRole("group", { name: "Built in" });
  expect(within(group).getAllByRole("option").slice(0, 3).map((o) => o.textContent)).toEqual([
    "Article image",
    "Product photo",
    "Social card",
  ]);
});

it("picking a recipe says what it changes for the open photo, before anything is written", () => {
  renderPicker();
  fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "builtin:article" } });
  expect(rows("Image settings")).toEqual([
    "Format: JPEG → WebP",
    "Size: 4000×3000 → 1200×900",
    "Quality: 75 → 80",
    "Camera info: " + rows("Image settings").at(-1)!.split(": ")[1],
  ]);
  expect(screen.getByText(/Keeps each photo's shape — for a set shape, crop with Crop first/)).toBeTruthy();
});

it("on All images: the rule, and how many photos an exact size crops", () => {
  // No built-in has an exact size: a saved one does.
  commitPreferences({
    ...DEFAULT_PREFERENCES,
    exportRecipes: [
      { id: "r-portrait", name: "Portrait", size: { fit: "exact", width: 1080, height: 1350 }, format: "jpeg", quality: 85, pattern: "{name}" },
    ],
  });
  renderPicker("all");
  fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "builtin:article" } });
  expect(rows("Batch settings").slice(0, 3)).toEqual(["Format: JPEG → WebP", "Size: 1200 px wide", "Quality: 75 → 80"]);
  fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "r-portrait" } });
  expect(rows("Batch settings").slice(0, 3)).toEqual(["Format: JPEG", "Size: 1080×1350", "Crop: 2 of 2, from the center"]);
  // Some ticked: the count is of the photos in the ZIP, not the gallery.
  cleanup();
  render(<ZipRecipePicker zipFormat="jpeg" zipPhotos={[photo("b", 800, 600)]} />, { wrapper: TooltipProvider });
  expect(rows("Batch settings")[2]).toBe("Crop: 1 of 1, from the center");
});

it("Edit on an example saves an edited copy under Saved; the example stays as it was", () => {
  renderPicker();
  fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "builtin:article" } });
  fireEvent.click(screen.getByRole("button", { name: "Edit recipe" }));
  const form = screen.getByRole("form", { name: "New recipe" });
  expect((within(form).getByLabelText("Recipe name") as HTMLInputElement).value).toBe("Article image (copy)");
  expect(within(form).getByRole("radio", { name: "WebP" }).getAttribute("aria-checked")).toBe("true");
  fireEvent.change(within(form).getByLabelText("Size (px)"), { target: { value: "1000" } });
  fireEvent.click(within(form).getByRole("button", { name: "Save recipe" }));

  const saved = readPreferences().exportRecipes;
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ name: "Article image (copy)", size: { fit: "width", size: 1000 }, format: "webp", quality: 80 });
  expect(useZipRecipeStore.getState().recipeId).toBe(saved[0].id);
  // Settings only: no pixels, no thumbnail, no photo id.
  expect(Object.keys(saved[0]).sort()).toEqual(["cameraInfo", "format", "id", "name", "pattern", "quality", "size"]);
  expect(JSON.stringify(saved[0]).length).toBeLessThan(300);
  // The example itself is untouched.
  fireEvent.change(screen.getByLabelText("Recipe"), { target: { value: "builtin:article" } });
  expect(rows("Image settings")[1]).toBe("Size: 4000×3000 → 1200×900");
});

it("Edit on a saved recipe updates it in place: same id, no second copy", () => {
  renderPicker();
  fireEvent.click(screen.getByRole("button", { name: "Save recipe" }));
  let form = screen.getByRole("form", { name: "New recipe" });
  fireEvent.change(within(form).getByLabelText("Recipe name"), { target: { value: "Blog" } });
  fireEvent.click(within(form).getByRole("button", { name: "Save recipe" }));
  const [first] = readPreferences().exportRecipes;
  expect(first.format).toBe("jpeg");

  fireEvent.click(screen.getByRole("button", { name: "Edit recipe" }));
  form = screen.getByRole("form", { name: "Edit recipe" });
  fireEvent.click(within(form).getByRole("radio", { name: "AVIF" }));
  fireEvent.change(within(form).getByLabelText("Quality"), { target: { value: "60" } });
  fireEvent.click(within(form).getByRole("button", { name: "Update recipe" }));

  const after = readPreferences().exportRecipes;
  expect(after).toHaveLength(1);
  expect(after[0]).toMatchObject({ id: first.id, name: "Blog", format: "avif", quality: 60 });
  expect(rows("Image settings")[0]).toBe("Format: JPEG → AVIF");
});

it("a size past 16,384 px can't be saved, so updating never drops a saved recipe", () => {
  renderPicker();
  fireEvent.click(screen.getByRole("button", { name: "Save recipe" }));
  let form = screen.getByRole("form", { name: "New recipe" });
  fireEvent.change(within(form).getByLabelText("Recipe name"), { target: { value: "Blog" } });
  fireEvent.click(within(form).getByRole("button", { name: "Save recipe" }));
  const [first] = readPreferences().exportRecipes;

  fireEvent.click(screen.getByRole("button", { name: "Edit recipe" }));
  form = screen.getByRole("form", { name: "Edit recipe" });
  const size = within(form).getByLabelText("Size (px)") as HTMLInputElement;
  expect(size.max).toBe("16384");
  fireEvent.change(size, { target: { value: "16385" } });
  const update = within(form).getByRole("button", { name: "Update recipe" }) as HTMLButtonElement;
  expect(update.disabled).toBe(true);
  fireEvent.click(update);
  expect(readPreferences().exportRecipes).toEqual([first]);

  // Exact checks both sides; Keep has none to check.
  fireEvent.click(within(form).getByRole("radio", { name: "Exact" }));
  fireEvent.change(within(form).getByLabelText("Width (px)"), { target: { value: "1200" } });
  fireEvent.change(within(form).getByLabelText("Height (px)"), { target: { value: "16385" } });
  expect(update.disabled).toBe(true);
  fireEvent.change(within(form).getByLabelText("Height (px)"), { target: { value: "16384" } });
  expect(update.disabled).toBe(false);
  fireEvent.change(within(form).getByLabelText("Width (px)"), { target: { value: "16385" } });
  fireEvent.click(within(form).getByRole("radio", { name: "Keep" }));
  expect(update.disabled).toBe(false);
});

it("deleting the recipe being edited closes its form", () => {
  renderPicker();
  fireEvent.click(screen.getByRole("button", { name: "Save recipe" }));
  const form = screen.getByRole("form", { name: "New recipe" });
  fireEvent.change(within(form).getByLabelText("Recipe name"), { target: { value: "Blog" } });
  fireEvent.click(within(form).getByRole("button", { name: "Save recipe" }));

  fireEvent.click(screen.getByRole("button", { name: "Edit recipe" }));
  expect(screen.getByRole("form", { name: "Edit recipe" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Delete recipe" }));
  expect(readPreferences().exportRecipes).toEqual([]);
  expect(screen.queryByRole("form", { name: "Edit recipe" })).toBeNull();
  expect((screen.getByLabelText("Recipe") as HTMLSelectElement).value).toBe("");
});
