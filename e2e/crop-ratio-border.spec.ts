import { test, expect } from "./guard/test";
import { join } from "node:path";
import { installAnnotationProbe } from "./annotation-benchmark-harness";

// The Crop panel's ratio buttons crop the PHOTO, not the photo plus its canvas
// border. The box was worked out on the 1200 x 800 photo and then used as a
// place on the 1220 x 820 document, so 1:1 kept a 10 px strip of empty border
// along the top and lost as much photo: 800 x 790 (12-29-2026).
test("a ratio button keeps the photo's own pixels, none of the border", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/#/edit/crop");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(join(__dirname, "fixtures", "sky-building.png"));
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe("1220");
  await expect(page.locator(".status-zoom", { hasText: "Photo:" }).first()).toContainText("1200×800");
  await installAnnotationProbe(page);
  await page.goto("/#/edit/crop");

  await page.getByRole("radio", { name: "1:1" }).click();
  const apply = page.getByRole("button", { name: "Apply Crop" });
  await expect(apply).toBeEnabled();
  await apply.click();
  const bounds = () => page.evaluate(async () => Array.from((await window.__annotationTool.export_bounds()) as Uint32Array));
  await expect.poll(bounds).toEqual([0, 0, 800, 800]);
});
