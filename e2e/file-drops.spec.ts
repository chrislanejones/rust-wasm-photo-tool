import { test, expect } from "./guard/test";
import { delayDropListeners, dropFilesOnWindow } from "./fileDrops";
import { join } from "node:path";

// The helper every drop spec uses (./fileDrops.ts), against the thing it is
// for: a drop sent the moment the first photo is up, while the editor's
// listeners are still half a second away.
const PNG = join(__dirname, "fixtures", "checker.png");
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="red"/></svg>');

test("a drop waits for the editor to listen", async ({ page }) => {
  await delayDropListeners(page, 500);
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible" });
  await dropFilesOnWindow(page, [{ name: "second.svg", bytes: SVG }]);
  await expect(page.getByRole("button", { name: /Add Image to Gallery/ })).toBeVisible();
});
