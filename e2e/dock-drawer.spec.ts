import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Below 900 px the dock's Tools / Gallery / Review box is a drawer
// (app/dockDrawer.ts). layout.ts promised this tier from the start, but the old
// version needed `narrow && !dock`, which no width satisfies, so it never
// rendered: the 268px column pushed the canvas aside all the way down to the
// phone layout at 600 (measured 2026-12-09: a 1200×800 photo drew at 468×315 in
// an 800×1000 window).
//
//   - closed on arrival: no panel, no scrim, the canvas at full width under
//     the master bar strip;
//   - a tab opens it over a scrim; the open tab's button, a click on the scrim
//     or Escape closes it; another tab switches it;
//   - a brush stroke lands with the drawer closed;
//   - 900–1000 px is unchanged: the box always there, the canvas pushed right.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "sky-building.png");

async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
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
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  if (await notice.isVisible().catch(() => false)) await notice.click();
}

const bar = (page: Page) => page.getByRole("region", { name: "Master bar" });
const tab = (page: Page, name: "Tools" | "Gallery" | "Review") => bar(page).getByRole("button", { name, exact: true });
const toolPanel = (page: Page) => page.getByRole("region", { name: "Tool options" });
const scrim = (page: Page) => page.getByTestId("dock-drawer-scrim");
const photo = async (page: Page) => (await page.locator("canvas.main-canvas").boundingBox())!;

for (const [w, h] of [
  [800, 1000],
  [640, 700],
] as const) {
  test(`${w}×${h}: the drawer starts closed and the photo gets the full width`, async ({ page }) => {
    await open(page, w, h);
    await expect(bar(page)).toBeVisible();
    await expect(toolPanel(page)).toHaveCount(0);
    await expect(scrim(page)).toHaveCount(0);
    for (const name of ["Tools", "Gallery", "Review"] as const) await expect(tab(page, name)).toHaveAttribute("aria-pressed", "false");

    // Full width: the photo is no longer pushed 268 px right, and it sits
    // below the strip rather than under it.
    const strip = (await bar(page).boundingBox())!;
    await expect.poll(async () => (await photo(page)).x).toBeLessThan(100);
    const p = await photo(page);
    expect(p.width, "the photo spans most of the window").toBeGreaterThan(w * 0.85);
    expect(p.y, "the photo starts below the strip").toBeGreaterThanOrEqual(strip.y + strip.height);
  });
}

test("800×1000: tabs open, switch and close the drawer; the scrim and Escape close it", async ({ page }) => {
  await open(page, 800, 1000);

  await tab(page, "Tools").click();
  await expect(toolPanel(page)).toBeVisible();
  await expect(scrim(page)).toBeVisible();
  await expect(tab(page, "Tools")).toHaveAttribute("aria-pressed", "true");
  // The drawer sits over the photo; it does not push it.
  const before = await photo(page);
  expect((await toolPanel(page).boundingBox())!.x).toBeLessThan(before.x + before.width);

  // The open tab's own button closes it.
  await tab(page, "Tools").click();
  await expect(toolPanel(page)).toHaveCount(0);
  await expect(scrim(page)).toHaveCount(0);

  // Another tab switches it.
  await tab(page, "Tools").click();
  await tab(page, "Gallery").click();
  await expect(toolPanel(page)).toHaveCount(0);
  await expect(tab(page, "Gallery")).toHaveAttribute("aria-pressed", "true");
  await expect(scrim(page)).toBeVisible();

  // A click on the dimmed canvas closes it.
  await scrim(page).click({ position: { x: 700, y: 600 } });
  await expect(scrim(page)).toHaveCount(0);
  await expect(tab(page, "Gallery")).toHaveAttribute("aria-pressed", "false");

  // Escape closes it.
  await tab(page, "Review").click();
  await expect(scrim(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(scrim(page)).toHaveCount(0);
});

test("800×1000: pick the Brush in the drawer, close it, and a stroke lands", async ({ page }) => {
  await open(page, 800, 1000);
  const undo = bar(page).getByRole("button", { name: "Undo", exact: true });
  await expect(undo).toBeDisabled();

  await tab(page, "Tools").click();
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Brush", exact: true }).click();
  await tab(page, "Tools").click();
  await expect(scrim(page)).toHaveCount(0);

  const c = await photo(page);
  await page.mouse.move(c.x + c.width * 0.2, c.y + c.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width * 0.7, c.y + c.height * 0.55, { steps: 8 });
  await page.mouse.up();
  await expect(undo).toBeEnabled();
});

test("960×1080 (900–1000 px) is unchanged: the box is always there and the canvas clears it", async ({ page }) => {
  await open(page, 960, 1080);
  await expect(toolPanel(page)).toBeVisible();
  await expect(scrim(page)).toHaveCount(0);
  await expect(tab(page, "Tools")).toHaveAttribute("aria-pressed", "true");
  const panel = (await toolPanel(page).boundingBox())!;
  await expect.poll(async () => (await photo(page)).x).toBeGreaterThanOrEqual(panel.x + panel.width);
  // A tab here only selects; there is nothing to close.
  await tab(page, "Tools").click();
  await expect(toolPanel(page)).toBeVisible();
});
