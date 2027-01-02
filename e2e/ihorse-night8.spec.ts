import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// Recent projects (.ihorse Night 8, ADR-117 §9): the .ihorse files this app
// saved into or opened, listed on the start screen, in the New dialog, in
// Settings → Import / Export and as Open Recent in the command palette. A click
// opens one again and it saves back into itself; a file one of the photos
// already saves to shows that photo instead; a file that has gone leaves the
// list. The list outlives its photo, and a reload.
//
// The pickers are Night 5's stand-ins: REAL file handles from the origin
// private file system (OPFS), so what IndexedDB keeps is real.
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** Pickers that answer with OPFS files: the save picker creates the suggested
 *  name, or `__saveAsName` when a test sets one; the open picker returns the
 *  file named in `__openName`. The save picker counts what it was asked. */
async function opfsPickers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const asked: string[] = [];
    w.__asked = asked;
    const root = () => navigator.storage.getDirectory();
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async (o: { suggestedName: string }) => {
        asked.push(o.suggestedName);
        return (await root()).getFileHandle(String(w.__saveAsName ?? o.suggestedName), { create: true });
      },
    });
    Object.defineProperty(window, "showOpenFilePicker", {
      configurable: true,
      value: async () => [await (await root()).getFileHandle(String(w.__openName))],
    });
  });
}

/** The file's first bytes, as text: "PK" for a project this app wrote. */
const head = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const file = await (await (await navigator.storage.getDirectory()).getFileHandle(name)).getFile();
    return new TextDecoder().decode(await file.slice(0, 19).arrayBuffer());
  }, name);

/** The file becomes a project this app wrote. Closing a writer swaps the new
 *  file in, and a read during that swap throws NotFoundError or
 *  NotReadableError: those count as "not yet" (as ihorse-night5 does). */
async function expectProject(page: Page, name: string): Promise<void> {
  await expect
    .poll(
      async () => {
        try {
          return (await head(page, name)).slice(0, 2);
        } catch (error) {
          if (/NotFoundError|NotReadableError/.test(String(error))) return "";
          throw error;
        }
      },
      { message: `${name} holds the project`, timeout: 30_000 },
    )
    .toBe("PK");
}

const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked);

async function openWithPhoto(page: Page): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
}

async function save(page: Page, name: string): Promise<void> {
  await page.keyboard.press("Control+s");
  await expect(page.getByText(`Saved ${name}`).first()).toBeVisible({ timeout: 30_000 });
}

const recent = (within: Page | Locator) => within.getByTestId("recent-projects");
const photos = (page: Page) => page.locator('[aria-label^="Select photo"]');
const marker = (page: Page) => page.getByTestId("status-project-file");

async function reloadAndResume(page: Page): Promise<void> {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
}

async function settingsImportExport(page: Page) {
  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Import / Export", exact: true }).click();
  return dialog;
}

/** Save As into `name` (the save picker's stand-in takes it). Done once the
 *  picker has been asked and the status bar names the file. The "Saved …"
 *  toast is no sign: an earlier save's toast for the same name can still be
 *  up, and clearing `__saveAsName` on it, before the picker ran, saved into
 *  the suggested file instead (master CI, 01-02-2027). */
async function saveAs(page: Page, name: string): Promise<void> {
  const before = (await asked(page)).length;
  await page.evaluate((n) => ((window as unknown as Record<string, unknown>).__saveAsName = n), name);
  await page.keyboard.press("Control+Shift+s");
  await expect.poll(async () => (await asked(page)).length, { message: "the save picker was asked", timeout: 30_000 }).toBe(before + 1);
  await expect(marker(page).locator(".truncate")).toHaveText(name, { timeout: 30_000 });
  await expect(marker(page)).toHaveAttribute("data-edited", "false");
  await page.evaluate(() => delete (window as unknown as Record<string, unknown>).__saveAsName);
}

test("after a reload and Start fresh, the start screen lists the project; a click opens it, and it saves back into itself", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await page.waitForTimeout(1000); // the stored list

  await page.reload();
  await page.getByRole("button", { name: "Start fresh" }).click();
  await expect(recent(page)).toBeVisible({ timeout: 30_000 });
  await expect(recent(page).getByRole("heading", { name: "Recent projects" })).toBeVisible();
  await recent(page).getByRole("button", { name: /^checker\.ihorse/ }).click();

  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await expect(photos(page)).toHaveCount(1);
  await expect(marker(page)).toContainText("checker.ihorse", { timeout: 30_000 });
  await page.waitForTimeout(1000);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
  await save(page, "checker.ihorse");
  expect(await asked(page), "no save picker: it is the file it came from").toEqual([]);
  await expectProject(page, "checker.ihorse");
});

test("Settings: a file a photo already saves to shows that photo; X and Clear list take entries off, for good", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await saveAs(page, "checker copy.ihorse");
  await saveAs(page, "checker.ihorse"); // back: the photo saves to checker.ihorse again

  let dialog = await settingsImportExport(page);
  const list = recent(dialog);
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list.getByRole("listitem").first()).toContainText("checker.ihorse");
  await list.getByRole("button", { name: /^checker\.ihorse/ }).click();
  await expect(page.getByText("checker.ihorse is already open. Here it is.")).toBeVisible({ timeout: 30_000 });
  await expect(photos(page), "no second copy").toHaveCount(1);

  await list.getByRole("button", { name: "Remove checker copy.ihorse from the list" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  await reloadAndResume(page);
  dialog = await settingsImportExport(page);
  await expect(recent(dialog).getByRole("listitem")).toHaveCount(1);
  await expect(recent(dialog)).not.toContainText("checker copy.ihorse");

  await recent(dialog).getByRole("button", { name: "Clear list" }).click();
  await expect(recent(dialog)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1000);
  await reloadAndResume(page);
  dialog = await settingsImportExport(page);
  await expect(dialog.getByRole("button", { name: "Explore a sample project" })).toBeVisible();
  await expect(recent(dialog)).toHaveCount(0);
});

test("the palette has Open Recent for each; a file that has gone leaves the list", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await saveAs(page, "moved.ihorse"); // checker.ihorse is now no photo's file
  await page.evaluate(async () => (await navigator.storage.getDirectory()).removeEntry("checker.ihorse"));

  const search = page.getByPlaceholder("Search tools, settings, and actions…");
  await page.keyboard.press("Alt+Comma");
  await search.fill("Open Recent");
  await expect(page.getByRole("option", { name: /^Open Recent: moved\.ihorse/ })).toBeVisible();
  await page.getByRole("option", { name: /^Open Recent: checker\.ihorse/ }).click();
  await expect(page.getByText("Couldn't find checker.ihorse any more, so it's off the list.", { exact: false })).toBeVisible({
    timeout: 30_000,
  });
  await expect(photos(page)).toHaveCount(1);

  await page.keyboard.press("Alt+Comma");
  await search.fill("Open Recent");
  await expect(page.getByRole("option", { name: /^Open Recent: moved\.ihorse/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /^Open Recent: checker\.ihorse/ })).toHaveCount(0);
  await page.getByRole("option", { name: /^Open Recent: moved\.ihorse/ }).click();
  await expect(page.getByText("moved.ihorse is already open. Here it is.")).toBeVisible({ timeout: 30_000 });
  await expect(photos(page)).toHaveCount(1);
});

test("with three recent projects the New dialog fits a short window and scrolls to its last row", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await saveAs(page, "a.ihorse");
  await saveAs(page, "b.ihorse");

  for (const height of [720, 600]) {
    await page.setViewportSize({ width: 1280, height });
    await page.keyboard.press("Alt+n");
    const dialog = page.getByRole("dialog");
    await expect(recent(dialog).getByRole("listitem")).toHaveCount(3);
    await page.waitForTimeout(500); // the open animation
    const box = (await dialog.boundingBox())!;
    expect(box.y, `top inside a ${height} px window`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `bottom inside a ${height} px window`).toBeLessThanOrEqual(height);
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport();
    // The last row is reachable, and so is what comes after the list.
    const last = recent(dialog).getByRole("listitem").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
  }
});
