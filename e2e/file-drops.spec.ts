import { test, expect } from "./guard/test";
import { dropFilesOnWindow, dropWithoutWaiting, holdDropListeners } from "./fileDrops";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// The helper every drop spec uses (./fileDrops.ts), against the thing it is
// for: a drop sent once the first photo is up, while the editor's listeners are
// still held back. They are let go only after the helper has asked and got no
// answer, so a helper that didn't wait loses its drop every time.
const PNG = join(__dirname, "fixtures", "checker.png");
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="red"/></svg>');

/** The first photo is up, and the window is not listening for a drop yet. */
async function openHeld(page: Page) {
  const listeners = await holdDropListeners(page);
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible" });
  return listeners;
}
const dialog = (page: Page) => page.getByRole("button", { name: /Add Image to Gallery/ });

test("a drop waits for the editor to listen", async ({ page }) => {
  const listeners = await openHeld(page);
  const dropped = dropFilesOnWindow(page, [{ name: "second.svg", bytes: SVG }]);
  await listeners.asked();
  await listeners.release();
  await dropped;
  await expect(dialog(page)).toBeVisible();
});

// The other half: the same drop without the wait is lost, so the wait is what
// makes the test above pass.
test("without the wait, the same drop is missed", async ({ page }) => {
  const listeners = await openHeld(page);
  expect(await dropWithoutWaiting(page, [{ name: "second.svg", bytes: SVG }]), "nobody took it").toBe(false);
  await listeners.release();
  // Listening now, and the missed drop does not come late: the next one is the
  // only one. It is narrower, and an SVG opens at 1024 px on its long side.
  const narrow = Buffer.from(SVG.toString().replace('width="40"', 'width="24"'));
  await expect(dialog(page)).toHaveCount(0);
  await dropFilesOnWindow(page, [{ name: "third.svg", bytes: narrow }]);
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("614 × 1024");
});
