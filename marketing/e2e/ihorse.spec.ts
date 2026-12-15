import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// /ihorse (the .ihorse project file, Night 3). Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/ihorse.spec.ts
// SHOTS=<dir> also writes screenshots at 1440 and 390 wide.

const LAYERS_TOP_FIRST = ["Private notes", "Notes", "Warm tone", "Photo", "Canvas"];

async function open(page: Page) {
  await page.goto("/ihorse");
  await expect(page.getByRole("heading", { level: 1, name: "A photo you can keep editing." })).toBeVisible();
  // The sample opens on its own.
  await expect(page.locator(".ora__meta")).toHaveText("1220 × 820 · 5 layers · 6 objects", { timeout: 20_000 });
}

const layerNames = (page: Page) => page.locator(".ih__layer .ora__layer-name").allTextContents();

/** The canvas's pixels, read back. */
const pixels = (page: Page) =>
  page.locator("canvas.ora__canvas").evaluate((c: HTMLCanvasElement) =>
    Array.from(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data),
  );

test("direct load opens the sample, with every part of a project to look at", async ({ page }) => {
  await open(page);
  expect(await page.title()).toContain(".ihorse");
  expect(await layerNames(page)).toEqual(LAYERS_TOP_FIRST);
  await expect(page.getByRole("button", { name: "Show Private notes" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("1 hidden layer, saved in full")).toBeVisible();
  await expect(page.getByText(/1 mask: the pixels a mask hides are still in the file/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Download the sample" })).toHaveAttribute("href", "/samples/sample-project.ihorse");
  // The first object is picked, so the panel shows one.
  await expect(page.getByTestId("ih-object")).toContainText("Every word here stays editable");
  await expect(page.getByTestId("ih-object")).toContainText("#ffffff");
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(jsonLd.join("\n")).toContain("What's the difference between .ihorse and .ora?");
});

test("the layers panel hides, fades and reorders, and the privacy note follows", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Show Private notes" }).click();
  await expect(page.getByRole("button", { name: "Hide Private notes" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1 hidden layer, saved in full")).toHaveCount(0);

  const before = await pixels(page);
  await page.getByRole("slider", { name: "Opacity of Warm tone" }).fill("0");
  await expect(page.locator(".ih__layer").nth(2).locator(".ih__opacity-value")).toHaveText("0%");
  await expect(page.getByText("1 layer at 0% opacity")).toBeVisible();
  expect(await pixels(page), "fading a layer redraws the picture").not.toEqual(before);

  await page.getByRole("button", { name: "Move Notes down" }).click();
  expect(await layerNames(page)).toEqual(["Private notes", "Warm tone", "Notes", "Photo", "Canvas"]);
  await expect(page.getByRole("button", { name: "Move Private notes up" })).toBeDisabled();
});

test("a mask can be inspected, and an object picked out", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Inspect mask · hides \d+%$/ }).click();
  await expect(page.getByRole("button", { name: "Mask", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("ih-note")).toContainText("hidden, not deleted");
  // The sample's mask hides the left half: black there, white on the right.
  const mask = await page.locator("canvas.ora__canvas").evaluate((c: HTMLCanvasElement) => {
    const g = c.getContext("2d")!;
    return [g.getImageData(100, 400, 1, 1).data[0], g.getImageData(1100, 400, 1, 1).data[0]];
  });
  expect(mask).toEqual([0, 255]);

  await page.getByRole("button", { name: "Sunset" }).click();
  await expect(page.getByRole("button", { name: "Layers", exact: true })).toHaveAttribute("aria-pressed", "true");
  const facts = page.getByTestId("ih-object");
  await expect(facts).toContainText("Sunset");
  await expect(facts).toContainText("32 px, bold");
  await expect(facts).toContainText("turned -4°");
  await page.getByRole("button", { name: "Pin 2" }).click();
  await expect(facts).toContainText("Pin 2");
});

test("the layers drawn here match the picture the editor saved", async ({ page }) => {
  await open(page);
  // Let go of the picked object, so no outline is drawn.
  await page.getByRole("button", { name: "Every word here stays editable" }).click();
  await expect(page.getByTestId("ih-object")).toHaveCount(0);
  const drawn = await pixels(page);
  await page.getByRole("button", { name: "As saved" }).click();
  const saved = await pixels(page);
  expect(drawn.length).toBe(saved.length);
  // Pixels, overlay, mask and opacity are the engine's own math: away from
  // the text and shapes (drawn by this page, close but not exact), the two
  // agree to within rounding. Rows 680–800 are water, with no objects.
  const W = 1220;
  let worst = 0;
  let total = 0;
  let n = 0;
  for (let y = 680; y < 800; y++) {
    for (let x = 20; x < 1200; x++) {
      for (let k = 0; k < 3; k++) {
        const i = (y * W + x) * 4 + k;
        const d = Math.abs(drawn[i] - saved[i]);
        worst = Math.max(worst, d);
        total += d;
        n++;
      }
    }
  }
  expect(worst, "no pixel off by more than rounding").toBeLessThanOrEqual(2);
  // Over the whole picture, objects included, the mean stays small.
  let all = 0;
  for (let i = 0; i < drawn.length; i += 4) for (let k = 0; k < 3; k++) all += Math.abs(drawn[i + k] - saved[i + k]);
  expect(all / ((drawn.length / 4) * 3), "mean difference over the whole picture").toBeLessThan(4);
  expect(total / n).toBeLessThan(0.5);
});

test("on a wide screen the picture stays in view while the layer list scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const canvasY = async () => (await page.locator("canvas.ora__canvas").boundingBox())!.y;
  const listY = async () => (await page.locator(".ora__layers").boundingBox())!.y;
  // Bring the panel's top to the top of the window, then scroll on through
  // the layer list: the list moves, the picture does not.
  await page.evaluate(() => window.scrollBy(0, document.querySelector("#viewer")!.getBoundingClientRect().top));
  await page.evaluate(() => window.scrollBy(0, 150));
  const [c0, l0] = [await canvasY(), await listY()];
  await page.evaluate(() => window.scrollBy(0, 300));
  expect(await listY()).toBeCloseTo(l0 - 300, 0);
  expect(await canvasY(), "the picture stuck").toBeCloseTo(c0, 0);
  expect(c0).toBeGreaterThan(0);
});

test("a file that is not a project says so", async ({ page }) => {
  await open(page);
  const dir = join(tmpdir(), `ih-site-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  const bad = join(dir, "broken.ihorse");
  writeFileSync(bad, "this is not a zip");
  await page.locator('input[type="file"][accept=".ihorse"]').setInputFiles(bad);
  await expect(page.getByRole("alert")).toHaveText("This isn't a ZIP archive, so it can't be a .ihorse project.");
});

test("the Command Palette finds the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Search this site/ }).click();
  const input = page.getByPlaceholder("Search pages, sections, source…");
  await input.fill("ihorse");
  await expect(page.getByRole("option", { name: /^Project file \(\.ihorse\)/ })).toBeVisible();
  await input.press("Enter");
  await expect(page).toHaveURL(/\/ihorse$/);
});

test("screenshots", async ({ page }) => {
  const dir = process.env.SHOTS;
  test.skip(!dir, "set SHOTS=<dir> to write screenshots");
  mkdirSync(dir!, { recursive: true });
  for (const w of [1440, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    await open(page);
    await page.locator("#viewer").screenshot({ path: join(dir!, `ihorse-viewer-${w}.png`) });
    await page.screenshot({ path: join(dir!, `ihorse-page-${w}.png`), fullPage: true });
  }
});
