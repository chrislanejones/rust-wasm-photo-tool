import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { blockExternalNetwork } from "./gallery-skeleton-harness";
import { installAnnotationProbe, stillScreenPoints } from "./annotation-benchmark-harness";

// A shape still under its handles when the photo changes (found by #724): it is
// not in the engine yet, so it used to stay drawn over the next photo, and a
// click there put it on that one. It is committed to its own photo first, as a
// tool switch commits it. Only the ways in that press no pointer showed it: a
// pointer press outside the box commits it before the click lands. An open text
// box did the same.

const A = { file: join(__dirname, "fixtures", "checker.png"), width: 256 };
const B = { file: join(__dirname, "fixtures", "sky-building.png"), width: 1200 };

const overlay = (page: Page) => page.locator("svg[data-draw-overlay]");
const thumb = (page: Page, i: number) => page.locator("[data-gallery-strip] [data-id]").nth(i);
const shapes = (page: Page) =>
  page.evaluate(async () => (JSON.parse(await window.__annotationTool.get_shape_annotations()) as unknown[]).length);
const texts = (page: Page) =>
  page.evaluate(async () => (JSON.parse(await window.__annotationTool.get_text_annotations()) as { text: string }[]).map((t) => t.text));
const undoSteps = (page: Page) => page.evaluate(async () => Number(await window.__annotationTool.undo_count()));

async function shows(page: Page, width: number) {
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), { timeout: 30_000 })
    .toBe(width);
  await expect(page.locator(".canvas-wrapper")).not.toHaveAttribute("inert");
}

/** Two photos, the first one open, and the Create tools. */
async function openTwo(page: Page) {
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await blockExternalNetwork(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([A.file, B.file]);
  await expect(thumb(page, 1)).toBeVisible({ timeout: 30_000 });
  await shows(page, A.width);
  await installAnnotationProbe(page);
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
}

/** A rectangle drawn on the first photo, still open. */
async function openWithShape(page: Page) {
  await openTwo(page);
  await page.getByRole("button", { name: "Shapes", exact: true }).first().click();
  const [from, to] = await stillScreenPoints(page, [{ x: 60, y: 60 }, { x: 170, y: 150 }]);
  await page.mouse.move(from!.x, from!.y);
  await page.mouse.down();
  await page.mouse.move(to!.x, to!.y, { steps: 6 });
  await page.mouse.up();
  await expect(overlay(page)).toBeVisible();
  expect(await shapes(page), "drawn, not committed").toBe(0);
}

const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

const WAYS: Record<string, (page: Page) => Promise<void>> = {
  "Page Down": async (page) => {
    await blur(page);
    await page.keyboard.press("PageDown");
  },
  "Space on a thumbnail": async (page) => {
    await thumb(page, 1).focus();
    await page.keyboard.press("Space");
  },
  "Enter on Next photo": async (page) => {
    await page.getByRole("button", { name: "Next photo", exact: true }).focus();
    await page.keyboard.press("Enter");
  },
  "a click on Next photo": (page) => page.getByRole("button", { name: "Next photo", exact: true }).click(),
};

for (const [way, go] of Object.entries(WAYS)) {
  test(`${way}: an open shape stays on its own photo`, async ({ page }) => {
    await openWithShape(page);
    await go(page);
    await shows(page, B.width);
    await expect(overlay(page), "nothing drawn over the next photo").toHaveCount(0);
    expect(await shapes(page), "none in the next photo").toBe(0);
    expect(await undoSteps(page), "nothing to undo on the next photo").toBe(0);
    // The commit selects what it placed; that id means nothing here.
    await page.getByRole("button", { name: "Placement", exact: true }).click();
    const cells = page.getByRole("radiogroup", { name: "Placement" }).getByRole("radio");
    await expect(cells.first(), "nothing picked to place").toBeDisabled();

    await blur(page);
    await page.keyboard.press("PageUp");
    await shows(page, A.width);
    await expect.poll(() => shapes(page), "committed to the photo it was drawn on").toBe(1);
    expect(await undoSteps(page), "one step, its own").toBe(1);
    await page.keyboard.press("Control+z");
    await expect.poll(() => shapes(page)).toBe(0);
  });
}

test("the same as a tool switch: the shape is committed, one step", async ({ page }) => {
  await openWithShape(page);
  // By keyboard: a pointer press on the rail would commit it by itself.
  await page.getByRole("button", { name: "Edit", exact: true }).first().focus();
  await page.keyboard.press("Space");
  await expect(overlay(page)).toHaveCount(0);
  await expect.poll(() => shapes(page)).toBe(1);
  expect(await undoSteps(page)).toBe(1);
});

for (const way of ["Page Down", "a click on Next photo"]) {
  test(`${way}: an open text box stays on its own photo too`, async ({ page }) => {
    await openTwo(page);
    await page.getByRole("button", { name: "Text", exact: true }).first().click();
    const [at] = await stillScreenPoints(page, [{ x: 60, y: 100 }]);
    await page.mouse.click(at!.x, at!.y);
    const box = page.locator("textarea");
    await expect(box).toBeVisible();
    await page.keyboard.type("hello");
    await WAYS[way]!(page);
    await shows(page, B.width);
    await expect(box, "no text box over the next photo").toHaveCount(0);
    expect(await texts(page)).toEqual([]);
    expect(await undoSteps(page)).toBe(0);
    await blur(page);
    await page.keyboard.press("PageUp");
    await shows(page, A.width);
    await expect.poll(() => texts(page)).toEqual(["hello"]);
  });
}
