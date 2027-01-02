import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { localOnly, engine, exposeEngine, undoCount } from "./frame-harness";
import { openReviewSections } from "./reviewSections";

// A photo with several layers has no edit log: only the full save restores it,
// and that waits for a 2.5 s pause in drawing. A reload inside the wait lost the
// stroke. The quick save (ADR-129) writes the picture 0.3 s after the stroke.

const CHECKER = join(__dirname, "fixtures", "checker.png");

/** The records this browser holds for its one photo: "edit", "live". */
const records = (page: Page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "image-horse-edits")) return [];
    return new Promise<string[]>((resolve, reject) => {
      const open = indexedDB.open("image-horse-edits");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const keys = open.result.transaction("edits").objectStore("edits").getAllKeys();
        keys.onsuccess = () => {
          open.result.close();
          resolve(keys.result.map((k) => String(k).slice(0, 4)).sort());
        };
      };
    });
  });

/** How much of the added layer is painted, in the top and the bottom half. */
const painted = (page: Page) =>
  engine<boolean[]>(
    page,
    `const p = await t.active_layer_rgba(); const half = p.length / 2; const on = [false, false];
     for (let i = 3; i < p.length; i += 4) if (p[i] > 0) on[i < half ? 0 : 1] = true;
     return on;`,
  );

async function stroke(page: Page, y: number) {
  const before = await undoCount(page);
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { intervals: [20] }).toBe(before + 1);
}

test("a stroke on a second layer is kept by a reload before the full save, and undo still steps back", async ({ page }) => {
  await localOnly(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(CHECKER);
  await exposeEngine(page);
  await expect.poll(() => engine<number>(page, "return await t.width();"), { timeout: 30_000 }).toBe(276);
  await openReviewSections(page, "Layers");
  const layers = await engine<number>(page, "return await t.layer_count();");
  await page.getByRole("button", { name: "Add layer" }).first().click();
  await expect.poll(() => engine<number>(page, "return await t.layer_count();")).toBe(layers + 1);
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();

  // One stroke, and its full save: the quick one is gone again.
  await stroke(page, 0.25);
  await expect.poll(() => records(page), { timeout: 15_000, message: "the quick save" }).toContain("live");
  await expect.poll(() => records(page), { timeout: 15_000, message: "the full save replaces it" }).toEqual(["edit"]);

  // A second, and a reload as soon as the quick save has it.
  await stroke(page, 0.75);
  const steps = await undoCount(page);
  await expect.poll(() => records(page), { intervals: [50] }).toEqual(["edit", "live"]);
  await page.reload();
  await page.getByRole("button", { name: "Resume editing" }).click({ timeout: 30_000 });
  await expect(async () => {
    await exposeEngine(page);
    expect(await undoCount(page)).toBe(steps);
  }).toPass({ timeout: 30_000 });
  expect(await painted(page), "both strokes are back").toEqual([true, true]);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+z");
  await expect.poll(() => painted(page), { message: "undo takes back the newest stroke only" }).toEqual([true, false]);
  await page.keyboard.press("Control+z");
  await expect.poll(() => painted(page), { message: "and then the one before" }).toEqual([false, false]);
});
