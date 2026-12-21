import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// QC 12-19-2026 (docs/qc/qc-1219.md): a LOCAL merge of master e188d0b3 +
// feat/export-selected-images (#677) + claude/adaptive-review-night2 (#683).
// Neither branch is pushed to from here.
//
//   X1  Export follows the ticks: 3 of 4 ticked → "Selected images (3)",
//       "Download ZIP (3)", and each format writes exactly those 3 files.
//   X2  Nothing ticked → the open photo, one file, as before; Under N KB is
//       offered there and not on a ZIP; a recipe applies to a ZIP.
//   A1  Short windows (720 and 800 tall, 1280 and 1920 wide, and 1280×700): the Gallery's
//       tile size, Delete last, the Review panel inside the window, and the
//       keyboard order of the Gallery's actions.
//   P1  Below 600 px wide no engine is loaded.
//
// Measurements are logged as JSON for the report; the assertions are the
// invariants each PR states.

test.setTimeout(240_000);
const fx = (p: string) => join(__dirname, "..", "fixtures", p);

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    return route.abort();
  });
}

async function dismissNotices(page: Page): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const ok = page.getByRole("dialog").getByRole("button", { name: /^(Got it|Continue)$/ });
    if (!(await ok.isVisible().catch(() => false))) return;
    await ok.click();
  }
}

/** Names of the files in a ZIP, from its central directory. */
function zipNames(buf: Buffer): string[] {
  const out: string[] = [];
  for (let i = buf.indexOf("PK\x01\x02", 0, "latin1"); i >= 0; i = buf.indexOf("PK\x01\x02", i + 4, "latin1")) {
    const n = buf.readUInt16LE(i + 28);
    out.push(buf.subarray(i + 46, i + 46 + n).toString("utf8"));
  }
  return out;
}

async function fourPhotos(page: Page) {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  const sky = readFileSync(fx("sky-building.png"));
  await input.setInputFiles([
    { name: "alpha.png", mimeType: "image/png", buffer: readFileSync(fx("checker.png")) },
    { name: "bravo.png", mimeType: "image/png", buffer: sky },
    { name: "charlie.png", mimeType: "image/png", buffer: Buffer.concat([sky, Buffer.from([0])]) },
    { name: "delta.png", mimeType: "image/png", buffer: readFileSync(fx("paper-1200x900.png")) },
  ]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.getByRole("button", { name: /^Select photo / })).toHaveCount(4, { timeout: 30_000 });
  await dismissNotices(page);
  await page.getByRole("button", { name: "Select photo alpha" }).click();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

async function tick(page: Page, name: string) {
  const thumb = page.getByRole("button", { name: `Select photo ${name}` });
  await thumb.hover();
  await thumb.locator("xpath=ancestor-or-self::*[.//*[@aria-label='Select image']][1]").getByLabel("Select image").click();
}

const openExport = (page: Page) => page.getByRole("button", { name: /^Export or Share Image/ }).click();

test("X1 three of four ticked: the ZIP holds those three, in every format", async ({ page }) => {
  await fourPhotos(page);
  for (const n of ["bravo", "charlie", "delta"]) await tick(page, n);
  const dialog = page.getByRole("dialog");
  const rows: Record<string, string[]> = {};
  for (const format of ["JPEG", "PNG", "WebP", "AVIF"]) {
    await openExport(page);
    await expect(dialog.getByRole("radio", { name: "Selected images (3)" })).toHaveAttribute("aria-checked", "true");
    await dialog.getByRole("group", { name: "Format" }).or(dialog.getByRole("radiogroup", { name: "Format" })).getByRole("radio", { name: new RegExp(`^${format}`) }).first().click();
    await expect(dialog.getByText(/^3 images · /)).toBeVisible();
    const [dl] = await Promise.all([
      page.waitForEvent("download", { timeout: 60_000 }),
      dialog.getByRole("button", { name: "Download ZIP (3)" }).click(),
    ]);
    const names = zipNames(readFileSync((await dl.path())!));
    rows[format] = names;
    expect(names, `${format}: three files`).toHaveLength(3);
    for (const n of ["bravo", "charlie", "delta"]) expect(names.some((x) => x.startsWith(n)), `${format}: ${n}`).toBe(true);
    expect(names.some((x) => x.startsWith("alpha")), `${format}: not the open, unticked photo`).toBe(false);
    const ext = { JPEG: /\.jpe?g$/, PNG: /\.png$/, WebP: /\.webp$/, AVIF: /\.avif$/ }[format]!;
    expect(names.every((x) => ext.test(x)), `${format}: extensions ${names.join(", ")}`).toBe(true);
    await expect(page.getByText(/^Zipped 3 photos$/).last()).toBeVisible({ timeout: 15_000 });
  }
  console.log("X1", JSON.stringify(rows));
});

test("X2 nothing ticked: the open photo as before; Under N KB on one file, not a ZIP; a recipe on a ZIP", async ({ page }) => {
  await fourPhotos(page);
  const dialog = page.getByRole("dialog");
  await openExport(page);
  await expect(dialog.getByRole("radio", { name: "Selected image", exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.locator("#export-summary")).toContainText("alpha");
  const limitRow = dialog.getByTestId("export-size-limit");
  const underOnOne = await limitRow.isVisible();
  const [one] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: /^Download/ }).last().click(),
  ]);
  const single = one.suggestedFilename();
  expect(single, "one file, not a ZIP").not.toMatch(/\.zip$/);
  expect(single).toMatch(/^alpha/);

  await tick(page, "bravo");
  await tick(page, "charlie");
  await openExport(page);
  await expect(dialog.getByRole("radio", { name: "Selected images (2)" })).toHaveAttribute("aria-checked", "true");
  const underOnZip = await limitRow.isVisible().catch(() => false);
  // A recipe on the ZIP: "Product photo" (JPEG) applies to each ticked photo.
  const recipe = dialog.getByRole("combobox", { name: "Recipe" });
  const recipeShown = await recipe.isVisible().catch(() => false);
  let recipeZip: string[] = [];
  if (recipeShown) {
    await recipe.selectOption({ label: "Product photo" });
    await expect(dialog.getByText(/^2 images · /)).toBeVisible();
    const [dl] = await Promise.all([
      page.waitForEvent("download", { timeout: 60_000 }),
      dialog.getByRole("button", { name: /^Download ZIP \(2\)/ }).click(),
    ]);
    recipeZip = zipNames(readFileSync((await dl.path())!));
  }
  console.log("X2", JSON.stringify({ single, underOnOne, underOnZip, recipeShown, recipeZip }));
  expect(recipeZip, "a recipe ZIP holds the two ticked photos").toHaveLength(2);
  for (const n of ["bravo", "charlie"]) expect(recipeZip.some((x) => x.startsWith(n) && /\.jpe?g$/.test(x)), `recipe: ${n} as JPEG`).toBe(true);
  expect(underOnOne, "Under N KB is offered on one file").toBe(true);
  expect(underOnZip, "Under N KB is not offered on a ZIP (Selected raster only, by design)").toBe(false);
});

const card = (page: Page) => page.locator("[data-gallery-card]:visible").first();

async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await dismissNotices(page);
  for (let i = 0; i < 4 && !(await card(page).count()); i++) {
    await page.getByRole("button", { name: "Gallery", exact: true }).filter({ visible: true }).first().click({ timeout: 5_000 }).catch(() => {});
    await dismissNotices(page);
  }
  await expect(card(page)).toBeVisible();
}

test("A1 short windows: tile size, Delete last, Review inside the window, Gallery keyboard order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([0, 1, 2, 3, 4, 5].map((n) => fx(`phone/p${n}.png`)).concat([fx("sky-building.png"), fx("checker.png")]));
  await dismissNotices(page);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelectorAll("[data-gallery-card] [data-gallery-strip] [data-id] img").length), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(8);
  const rows: Record<string, unknown> = {};
  for (const [w, h] of [[1280, 700], [1280, 720], [1280, 800], [1920, 720], [1920, 800]] as const) {
    await resize(page, w, h);
    const m = await page.evaluate(() => {
      const visible = (e: Element) => (e as HTMLElement).offsetParent !== null;
      const cardEl = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find(visible)!;
      const tile = cardEl.querySelector<HTMLElement>("[data-gallery-strip] [data-id]")!.getBoundingClientRect();
      const chrome = cardEl.querySelector<HTMLElement>("[data-gallery-chrome]")!;
      const actions = [...chrome.querySelectorAll<HTMLButtonElement>("button")]
        .filter((b) => visible(b) && !b.closest("[role=menu]"))
        .map((b) => b.getAttribute("aria-label") || b.textContent?.trim() || "")
        .filter((n) => !/^Compress|info$|^Scroll/.test(n));
      return {
        tile: Math.round(tile.width),
        actions,
        overflowY: document.documentElement.scrollHeight > window.innerHeight + 1,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    // Keyboard: Tab from the first action walks the actions in their order.
    const first = card(page).locator("[data-gallery-chrome] button:visible").first();
    await first.focus();
    const order: string[] = [];
    for (let i = 0; i < 12; i++) {
      const name = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        if (!a?.closest("[data-gallery-chrome]")) return null;
        return a.getAttribute("aria-label") || a.textContent?.trim() || "";
      });
      if (name === null) break;
      order.push(name);
      await page.keyboard.press("Tab");
    }
    const at = `${w}×${h}`;
    // Review: open it (a dock tab where it shares the column), then measure.
    const aside = page.locator('aside[aria-label="Review"]');
    for (let i = 0; i < 4 && !(await aside.isVisible().catch(() => false)); i++) {
      await page.getByRole("button", { name: "Review", exact: true }).filter({ visible: true }).first().click({ timeout: 5_000 }).catch(() => {});
      await dismissNotices(page);
    }
    const review = (await aside.isVisible().catch(() => false))
      ? await aside.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), sideBySideWithGallery: !!document.querySelector("[data-gallery-card]") && [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].some((c) => c.offsetParent !== null) };
        })
      : null;
    rows[at] = { ...m, tabOrder: order, review };
    expect(m.actions.at(-1), `Delete last at ${at}: ${m.actions.join(", ")}`).toMatch(/^Delete/);
    // #680's rule: 80 px tiles in a window 700 px tall or less, 96 above.
    expect(m.tile, `tile at ${at}`).toBe(h <= 700 ? 80 : 96);
    expect(m.overflowX, `no sideways scroll at ${at}`).toBe(false);
    expect(m.overflowY, `the page itself does not scroll at ${at}`).toBe(false);
    expect(review, `Review opens at ${at}`).not.toBeNull();
    expect(review!.bottom, `Review inside the window at ${at}`).toBeLessThanOrEqual(h);
    expect(review!.top, `Review's top on screen at ${at}`).toBeGreaterThanOrEqual(0);
    // Back to the Gallery for the next size.
    await resize(page, w, h);
    const tabbedActions = order.filter((n) => m.actions.includes(n));
    expect(tabbedActions, `Tab order is the visual order at ${at}`).toEqual(m.actions.filter((n) => tabbedActions.includes(n)));
  }
  console.log("A1", JSON.stringify(rows));
});

test("P1 below 600 px wide no engine is loaded", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const wasm: string[] = [];
  page.on("request", (r) => { if (/\.wasm(\?|$)/.test(r.url())) wasm.push(r.url()); });
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(fx("checker.png"));
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Mobile version" })).toBeVisible({ timeout: 30_000 });
  await dismissNotices(page);
  await expect(page.locator("img").first()).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState("networkidle");
  const engine = await page.evaluate(() => !!(window as unknown as { __annotationTool?: unknown }).__annotationTool);
  console.log("P1", JSON.stringify({ wasm, engine }));
  expect(wasm.filter((u) => /stamp_tool/.test(u)), "no engine wasm fetched").toEqual([]);
});
