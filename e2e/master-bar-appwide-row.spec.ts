import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// The compact master bar's app-wide row: Undo · Redo · Zoom out · Zoom in.
//
// At 1000 px of window or less the top bar is not rendered and the dock's
// master bar replaces it. The top bar was the only home Undo, Redo and the
// zooms had, so the dock had none of them (measured 2026-12-09: on screen at
// 1001 px, gone at 1000). The master bar now has a third row with all four.
//
// Checked at a snapped half of a 1080p screen (960×1080), the first compact
// width (1000×900), a narrow window (800×1000) and a short one (1000×640):
//   - the four sit in one row, under New/Export, inside the window;
//   - the docked panel starts below the bar, not under it;
//   - Undo and Redo follow a real brush stroke, and each one works;
//   - Zoom in and Zoom out change the canvas's size on screen.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "sky-building.png");
const SIZES = [
  { width: 960, height: 1080 },
  { width: 1000, height: 900 },
  { width: 800, height: 1000 },
  { width: 1000, height: 640 },
];
const ROW = ["Undo", "Redo", "Zoom out", "Zoom in"] as const;

async function open(page: Page, size: { width: number; height: number }) {
  await page.setViewportSize(size);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  // 300×150 is a canvas element's own default size, before the engine sizes
  // it for the photo.
  await expect
    .poll(() => page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => `${c.width}×${c.height}`), { timeout: 30_000 })
    .not.toBe("300×150");
  // The "Compact version" notice shows once at these widths.
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  if (await notice.isVisible().catch(() => false)) await notice.click();
}

const masterBar = (page: Page) => page.getByRole("region", { name: "Master bar" });
const inBar = (page: Page, name: string) => masterBar(page).getByRole("button", { name, exact: true });
const canvasWidth = async (page: Page) => (await page.locator("canvas.main-canvas").boundingBox())!.width;

for (const size of SIZES) {
  test(`${size.width}×${size.height}: Undo, Redo and the zooms are on the master bar, in one row`, async ({ page }) => {
    await open(page, size);
    await expect(masterBar(page)).toBeVisible();
    // The top bar is not there at this width; the master bar is the only home.
    await expect(page.getByRole("button", { name: "Undo", exact: true })).toHaveCount(1);

    const exportBox = (await inBar(page, "Export").boundingBox())!;
    const boxes = [];
    for (const name of ROW) {
      const b = inBar(page, name);
      await expect(b).toBeVisible();
      boxes.push((await b.boundingBox())!);
    }
    for (const [i, b] of boxes.entries()) {
      // One row, below New/Export, left to right, inside the window.
      expect(Math.abs(b.y - boxes[0]!.y), `${ROW[i]} is on the row`).toBeLessThanOrEqual(1);
      expect(b.y, `${ROW[i]} is under Export's row`).toBeGreaterThan(exportBox.y + exportBox.height);
      if (i > 0) expect(b.x, `${ROW[i]} is right of ${ROW[i - 1]}`).toBeGreaterThan(boxes[i - 1]!.x);
      expect(b.x + b.width).toBeLessThanOrEqual(size.width);
      expect(b.y + b.height).toBeLessThanOrEqual(size.height);
    }

    // The docked content box moved down with the taller bar. Below 900 px it
    // is a drawer that starts closed (dock-drawer.spec.ts): open it first.
    if (size.width < 900) await inBar(page, "Tools").click();
    const bar = (await masterBar(page).boundingBox())!;
    const panel = (await page.getByRole("region", { name: "Tool options" }).boundingBox())!;
    expect(panel.y, "the docked panel starts below the bar").toBeGreaterThanOrEqual(bar.y + bar.height - 1);
  });
}

test("960×1080: the row's Undo and Redo follow a real stroke, and the zooms zoom", async ({ page }) => {
  await open(page, SIZES[0]!);
  await expect(inBar(page, "Undo")).toBeDisabled();
  await expect(inBar(page, "Redo")).toBeDisabled();

  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Brush", exact: true }).click();
  const c = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.move(c.x + c.width * 0.3, c.y + c.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width * 0.6, c.y + c.height * 0.55, { steps: 8 });
  await page.mouse.up();

  await expect(inBar(page, "Undo")).toBeEnabled();
  await inBar(page, "Undo").click();
  await expect(inBar(page, "Redo")).toBeEnabled();
  await expect(inBar(page, "Undo")).toBeDisabled();
  await inBar(page, "Redo").click();
  await expect(inBar(page, "Undo")).toBeEnabled();
  await expect(inBar(page, "Redo")).toBeDisabled();

  const fitted = await canvasWidth(page);
  await inBar(page, "Zoom in").click();
  await expect.poll(() => canvasWidth(page)).toBeGreaterThan(fitted + 1);
  const zoomed = await canvasWidth(page);
  await inBar(page, "Zoom out").click();
  await expect.poll(() => canvasWidth(page)).toBeLessThan(zoomed - 1);
});
