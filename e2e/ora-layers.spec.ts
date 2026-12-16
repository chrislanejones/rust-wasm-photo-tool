import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// OpenRaster (.ora) on the shared layered path (docs/07-OpenRaster.md), the
// three faults a user test found on 12-16-2026:
//   1. a layer's mask and Color Overlay were lost in the file
//   2. export flattened live text and shapes INTO THE OPEN PHOTO (an undo step,
//      the redo stack gone)
//   3. a .ora dropped on the window was refused ("That doesn't look like an image")
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png"); // 256×256, opaque

async function openWithPhoto(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
}

/** The engine through the React fiber tree, parked on `window.__ihTool`
 *  (as psd.spec.ts). Re-run after an open: the new photo may be a new engine. */
async function exposeEngine(page: Page): Promise<void> {
  const found = () =>
    page.evaluate(() => {
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) =>
        !!v && typeof (v as { add_layer_mask_from?: unknown }).add_layer_mask_from === "function";
      let tool: unknown = null;
      const walk = (f: Fiber | undefined, d: number) => {
        if (!f || tool || d > 600) return;
        let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
        while (s && !tool) {
          const v = s.memoizedState as { current?: unknown } | undefined;
          if (isTool(v)) tool = v;
          else if (v && isTool(v.current)) tool = v.current;
          s = s.next as typeof s;
        }
        walk(f.child, d + 1);
        walk(f.sibling, d + 1);
      };
      walk(root[key] as Fiber, 0);
      (window as unknown as { __ihTool: unknown }).__ihTool = tool;
      return !!tool;
    });
  await expect.poll(found, { message: "engine handle reachable", timeout: 30_000 }).toBe(true);
}

/** Drop a file on the window the way a desktop drop arrives: no type. */
async function dropOnWindow(page: Page, name: string, bytes: Uint8Array): Promise<void> {
  await page.evaluate(
    ({ name, b64 }) => {
      const dt = new DataTransfer();
      dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name));
      for (const type of ["dragenter", "dragover", "drop"]) {
        window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      }
    },
    { name, b64: Buffer.from(bytes).toString("base64") },
  );
}

const state = (page: Page) =>
  page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const layers = JSON.parse((await t.get_layers()) as string) as Array<{
      name: string;
      hasMask: boolean;
      overlay: { color: string; opacity: number } | null;
      shapeCount: number;
    }>;
    const i = layers.findIndex((l) => l.name === "Notes");
    return {
      undo: (await t.undo_count()) as number,
      redo: (await t.redo_count()) as number,
      composite: (await t.composite_hash_hex()) as string,
      layers: layers.length,
      notes: layers[i],
      mask: i >= 0 && layers[i].hasMask ? Array.from((await t.get_layer_mask(i)) as Uint8Array).reduce((a, b) => a + b, 0) : null,
    };
  });

test("Export as .ora leaves the photo as it was; dropped back with no type, it has its mask and Color Overlay", async ({ page }) => {
  await openWithPhoto(page);
  await exposeEngine(page);
  await page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const notes = (await t.add_layer("Notes")) as number;
    await t.set_active_layer(notes);
    await t.add_shape_annotation(4, 20, 20, 140, 110, "#ff0000", 6, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.mask_paint_down(40, 40, 18, 0, 1, 1, "off");
    await t.mask_paint_up();
    await t.set_layer_color_overlay(notes, 0, 128, 255, 0.3);
    // One step to redo: a flatten would have cleared it.
    await t.add_shape_annotation(4, 150, 150, 200, 200, "#00aa00", 4, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.undo();
  });
  const before = await state(page);
  expect(before.redo).toBeGreaterThan(0);
  expect(before.notes.shapeCount).toBe(1);
  expect(before.notes.hasMask).toBe(true);

  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "ORA", exact: true }).click();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: "Download ORA", exact: true }).click(),
  ]);
  const bytes = new Uint8Array(readFileSync((await dl.path())!));
  expect(await state(page), "the photo is exactly as it was: history, redo, the live shape, the picture").toEqual(before);
  await expect(page.getByText("Text and shapes are pixels in the file. Here they stay editable.")).toBeVisible({
    timeout: 10_000,
  });

  await page.keyboard.press("Escape");
  await dropOnWindow(page, "notes.ora", bytes);
  await expect(page.getByText(`Opened notes: ${before.layers} layers`, { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect
    .poll(async () => {
      await exposeEngine(page);
      const s = await state(page).catch(() => null);
      return s && s.composite;
    }, { message: "the reopened picture is pixel for pixel the exported one", timeout: 30_000 })
    .toBe(before.composite);
  const reopened = await state(page);
  expect(reopened.notes.hasMask, "the mask came back editable").toBe(true);
  expect(reopened.mask, "the same mask").toBe(before.mask);
  expect(reopened.notes.overlay?.color).toBe("#0080ff");
  expect(reopened.notes.overlay?.opacity).toBeCloseTo(0.3, 2);
  expect(reopened.notes.shapeCount, "in the file the shape is pixels").toBe(0);
  expect([reopened.undo, reopened.redo], "an opened file starts with no history").toEqual([0, 0]);
});
