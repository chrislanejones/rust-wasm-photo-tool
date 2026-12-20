import { test, expect } from "./guard/test";
import { join } from "node:path";

// Plan A §5 — a photo import shows a skeleton tile for each file still being
// opened, at a thumbnail's box, and every one becomes a photo (or goes away on
// error). Slowed with CPU throttling so the 300 ms grace is actually exceeded.
test.setTimeout(180_000);

const FIX = [join(__dirname, "fixtures", "sky-building.png"), join(__dirname, "fixtures", "checker.png")];

// 1440×600 is the short-window band (Adaptive Gallery, styles.css): 80px
// tiles, and a skeleton must take the same 80px box.
for (const [width, height, tile] of [[1280, 800, 96], [1440, 600, 80]] as const)
test(`a slow import shows skeleton tiles that turn into photos (${width}×${height})`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  const cdp = await page.context().newCDPSession(page);
  // Files first, THEN throttle: setInputFiles itself stalls under heavy CPU
  // throttling. The decode loop that follows is what we want slowed.
  await input.setInputFiles([FIX[0]!, FIX[1]!, FIX[0]!, FIX[1]!, FIX[0]!]);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 20 });
  // :visible — the vertical gallery is mounted (hidden) beside the strip.
  const pending = page.locator('[data-testid="pending-import"]:visible');
  await expect(pending.first()).toBeVisible({ timeout: 60_000 });
  // Same box as a real thumbnail, so nothing jumps when it lands.
  // Measured in ONE evaluate: under throttling a tile can land between two
  // separate locator calls.
  const boxes = await page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
    const real = [...document.querySelectorAll('[aria-label^="Select photo"]')].find(vis);
    const skel = [...document.querySelectorAll('[data-testid="pending-import"]')].find(vis);
    // Layout footprint stays the band's tile while the existing entrance transform scales
    // the painted thumbnail from 0.85. Compare layout, not an animation frame.
    const r = (e?: Element) => (e ? { w: (e as HTMLElement).offsetWidth, h: (e as HTMLElement).offsetHeight } : null);
    return { real: r(real), skel: r(skel) };
  });
  expect(boxes.skel, "a skeleton tile is on screen").not.toBeNull();
  expect(boxes.real, "a real thumbnail is on screen").not.toBeNull();
  // Same box as a real thumbnail, so nothing jumps when it lands.
  expect(boxes.skel).toEqual(boxes.real);
  expect(boxes.real, "the band's tile").toEqual({ w: tile, h: tile });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await expect(pending).toHaveCount(0, { timeout: 120_000 });
  await expect(page.locator('[aria-label^="Select photo"]:visible')).toHaveCount(5);
});

test("the phone grid shows the same skeleton tiles during an import", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  const cdp = await page.context().newCDPSession(page);
  await input.setInputFiles([FIX[0]!, FIX[1]!, FIX[0]!, FIX[1]!, FIX[0]!]);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 20 });
  const pending = page.locator('[data-testid="pending-import"]:visible');
  await expect(pending.first()).toBeVisible({ timeout: 60_000 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await expect(pending).toHaveCount(0, { timeout: 120_000 });
  await expect(page.locator('[aria-label^="View photo"]:visible')).toHaveCount(5);
});
