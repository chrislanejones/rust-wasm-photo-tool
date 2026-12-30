import { test, expect } from "./guard/test";
import { dropFilesOnWindow } from "./fileDrops";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The .ihorse project file everywhere a photo comes in or goes out (Night 2,
// ADR-117): the bundled sample from Settings, a drop on the window, the
// Export dialog's IHORSE tile and the command palette's Save Project.
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png");
const SAMPLE = join(__dirname, "fixtures", "sample-project.ihorse");
// What scripts/make-sample-ihorse.mjs builds: Canvas, Photo, Warm tone
// (masked, overlaid), Notes (2 texts, an arrow, 2 pins), Private notes
// (hidden, 1 text).
const SAMPLE_LAYERS = ["Canvas", "Photo", "Warm tone", "Notes", "Private notes"];

// Save is a download here: these tests pin the path every browser without the
// File System Access API takes. Headless Chromium has the API, and its save
// picker cancels at once, so it is taken away. Save in place has its own spec
// (ihorse-night4.spec.ts, ADR-117 §6).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined });
  });
});

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

async function openWithPhoto(page: Page): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
}

/** The open engine's layers, bottom first (ihorse-roundtrip.spec.ts). */
async function engineLayers(page: Page): Promise<Array<{ name: string; visible: boolean }>> {
  return page.evaluate(async () => {
    const root = document.querySelector("#root") as unknown as Record<string, unknown>;
    const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
    type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
    type T = { get_layers: () => Promise<string>; add_layer_mask_from?: unknown };
    const isTool = (v: unknown): v is T => !!v && typeof (v as T).add_layer_mask_from === "function";
    let tool: T | null = null;
    const walk = (f: Fiber | undefined, d: number) => {
      if (!f || tool || d > 600) return;
      let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
      while (s && !tool) {
        const v = s.memoizedState as { current?: unknown } | undefined;
        if (isTool(v)) tool = v;
        else if (v && isTool(v.current)) tool = v.current;
        s = s.next as typeof s;
      }
      walk(f.child, d + 1);
      walk(f.sibling, d + 1);
    };
    walk(root[key] as Fiber, 0);
    if (!tool) return [];
    return JSON.parse(await (tool as T).get_layers()) as Array<{ name: string; visible: boolean }>;
  });
}

// What Settings opens: Gifts at the Manger, the scene the site's viewer shows
// (app/src/lib/ihorse/sample.test.ts keeps the two files the same).
const NATIVITY = { layers: 18, bottom: "Bethlehem at midnight", hidden: "Private notes" };

async function expectSampleOpen(page: Page): Promise<void> {
  await expect
    .poll(async () => (await engineLayers(page)).map((l) => l.name), { timeout: 60_000 })
    .toEqual(SAMPLE_LAYERS);
  const layers = await engineLayers(page);
  expect(layers.find((l) => l.name === "Private notes")?.visible, "a hidden layer stays hidden").toBe(false);
}

test("Explore a sample project opens the bundled sample as a new photo", async ({ page }) => {
  await openWithPhoto(page);
  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Import / Export", exact: true }).click();
  await dialog.getByRole("button", { name: "Explore a sample project" }).click();
  await expect(dialog.getByText(`Opened as a new photo · ${NATIVITY.layers} layers`)).toBeVisible({
    timeout: 60_000,
  });
  const layers = await engineLayers(page);
  expect(layers).toHaveLength(NATIVITY.layers);
  expect(layers[0].name).toBe(NATIVITY.bottom);
  expect(layers.find((l) => l.name === NATIVITY.hidden)?.visible, "a hidden layer stays hidden").toBe(false);
  await expect(page.locator('[aria-label="Select photo Gifts at the Manger"]')).toBeVisible();
});

test("a .ihorse dropped on the window opens as a project, not as a broken image", async ({ page }) => {
  await openWithPhoto(page);
  // No mime: a project from the desktop usually arrives without one.
  await dropFilesOnWindow(page, [{ name: "Sample project.ihorse", bytes: readFileSync(SAMPLE) }]);
  await expect(page.getByText("Opened Sample project", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("5 layers · 6 editable objects · 1 mask")).toBeVisible();
  await expect(page.getByText("That doesn't look like an image")).toHaveCount(0);
  await expectSampleOpen(page);
});

test("the Export dialog's IHORSE tile saves a project", async ({ page }) => {
  await openWithPhoto(page);
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  const format = dialog.getByRole("radiogroup", { name: "Format" });
  await format.getByRole("radio", { name: "IHORSE", exact: true }).click();
  await expect(dialog.getByTestId("export-format-says")).toContainText("stays editable");
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: "Save Project" }).click(),
  ]);
  expect(dl.suggestedFilename()).toMatch(/\.ihorse$/);
  const head = readFileSync((await dl.path())!).subarray(0, 4);
  expect([...head], "a ZIP").toEqual([0x50, 0x4b, 0x03, 0x04]);
});

test("the command palette saves a project", async ({ page }) => {
  await openWithPhoto(page);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press("Alt+Comma");
  const search = page.getByPlaceholder("Search tools, settings, and actions…");
  await expect(search).toBeVisible();
  await search.fill("Save Project");
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    // By role: the option also shows its shortcut (Ctrl+S, Night 4), so its
    // text is no longer the label alone.
    page.getByRole("option", { name: /^Save Project \(\.ihorse\)/ }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("checker.ihorse");
});
