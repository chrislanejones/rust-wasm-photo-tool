import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { blockExternalNetwork } from "./gallery-skeleton-harness";

// What Review opens with (12-23-2026): History, Reselect, Layers until the
// user picks their own in Settings › General, by dragging badges into a field.

const PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const review = (page: Page) => page.getByRole("complementary", { name: "Review" });
const opened = (page: Page) =>
  review(page).locator("section[data-section]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.section));
const settings = (page: Page) => page.getByRole("dialog", { name: "Settings" });
const field = (page: Page) => settings(page).getByRole("list", { name: "Review", exact: true });
const chosen = (page: Page) =>
  field(page).locator("[data-chosen]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.chosen));
const badge = (page: Page, at: string) => settings(page).locator(`[data-badge="${at}"]`);

async function showReview(page: Page) {
  if (!(await review(page).isVisible()))
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
  await expect(review(page)).toBeVisible();
}

async function start(page: Page) {
  await blockExternalNetwork(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(PNG);
  await expect(page.locator("canvas.main-canvas")).toBeVisible({ timeout: 60_000 });
  await showReview(page);
}

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Settings", exact: true }).first().click();
  await expect(field(page)).toBeVisible();
  await field(page).scrollIntoViewIfNeeded();
}

/** Press on `from`, move in steps to a point of `to`, and stay down. */
async function dragOver(page: Page, from: string, to: { x: number; y: number }) {
  const a = (await badge(page, from).boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
}
/** A point just inside the start or end of a chosen badge. */
async function edge(page: Page, key: string, side: "start" | "end") {
  const b = (await field(page).locator(`[data-chosen="${key}"]`).boundingBox())!;
  return { x: side === "start" ? b.x + 4 : b.x + b.width - 4, y: b.y + b.height / 2 };
}

test("Review opens with History, Reselect and Layers", async ({ page }) => {
  await start(page);
  expect(await opened(page)).toEqual(["history", "reselect", "layers"]);
});

test("badges drag in, reorder and drag out; Apply shows it and a reload keeps it", async ({ page }) => {
  await start(page);
  await openSettings(page);
  expect(await chosen(page)).toEqual(["history", "reselect", "layers"]);

  // Reorder: Layers to the front, with a mark where it will land.
  await dragOver(page, "field-layers", await edge(page, "history", "start"));
  await expect(field(page).locator("[data-drop-mark]")).toHaveCount(1);
  await page.mouse.up();
  expect(await chosen(page)).toEqual(["layers", "history", "reselect"]);

  // Escape mid-drag puts it back and leaves Settings open.
  await dragOver(page, "field-layers", await edge(page, "reselect", "end"));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  expect(await chosen(page)).toEqual(["layers", "history", "reselect"]);
  await expect(settings(page)).toBeVisible();

  // Out: back up to the badges on top. Then Histogram in, between the two.
  const tray = (await badge(page, "tray-combine").boundingBox())!;
  await dragOver(page, "field-history", { x: tray.x + 5, y: tray.y + 5 });
  await page.mouse.up();
  expect(await chosen(page)).toEqual(["layers", "reselect"]);
  await dragOver(page, "tray-histogram", await edge(page, "reselect", "start"));
  await page.mouse.up();
  expect(await chosen(page)).toEqual(["layers", "histogram", "reselect"]);

  // The ✕ removes; a drop outside both places changes nothing.
  await field(page).getByRole("button", { name: "Remove Reselect" }).click();
  const box = (await field(page).boundingBox())!;
  await dragOver(page, "tray-combine", { x: box.x + 40, y: box.y + box.height + 60 });
  await page.mouse.up();
  expect(await chosen(page)).toEqual(["layers", "histogram"]);

  await settings(page).getByRole("button", { name: /^Apply/ }).click();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
  await expect.poll(() => opened(page)).toEqual(["layers", "histogram"]);

  // Closing one in the panel is for now only: a reload brings the default back.
  await review(page).getByRole("button", { name: "Close Histogram", exact: true }).click();
  await expect.poll(() => opened(page)).toEqual(["layers"]);
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await expect(page.locator("canvas.main-canvas")).toBeVisible({ timeout: 60_000 });
  await showReview(page);
  await expect.poll(() => opened(page)).toEqual(["layers", "histogram"]);
});
