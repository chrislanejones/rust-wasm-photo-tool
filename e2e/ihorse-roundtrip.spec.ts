import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

// The .ihorse project file (ADR-117), end to end in the real app: build a
// document with every thing the format promises to keep, Save project from
// Settings › Import / Export, Open project, and read the reopened document
// back out of the engine. Everything must match; nothing may be flattened.
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** The engine through the React fiber tree, parked on `window.__ihTool`
 *  (auto-tone.spec.ts). Re-run after the open: the new photo may be a new
 *  engine instance. */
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

/** Everything the format promises to keep, read from the engine, with the
 *  things that legitimately change on a reopen (ids, rendered text tiles)
 *  left out. */
async function readDocument(page: Page) {
  return page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const layers = JSON.parse((await t.get_layers()) as string) as Array<Record<string, unknown>>;
    const strip = (json: string) =>
      (JSON.parse(json) as Array<Record<string, unknown>>).map((o) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(o)) if (k !== "id" && !k.startsWith("tile_")) out[k] = v;
        return out;
      });
    const perLayer = [];
    for (let i = 0; i < layers.length; i++) {
      const mask = (await t.get_layer_mask(i)) as Uint8Array;
      let sum = 0;
      for (const m of mask) sum = (sum * 31 + m) >>> 0;
      perLayer.push({
        texts: strip((await t.get_layer_text_annotations(i)) as string),
        shapes: strip((await t.get_layer_shape_annotations(i)) as string),
        mask: { length: mask.length, hash: sum, hidden: mask.filter((m) => m < 255).length },
      });
    }
    return {
      layers: layers.map(({ id: _id, ...rest }) => rest),
      perLayer,
      composite: (await t.composite_hash_hex()) as string,
      width: (await t.width()) as number,
      height: (await t.height()) as number,
    };
  });
}

// Save is a download here: these tests pin the path every browser without the
// File System Access API takes. Headless Chromium has the API, and its save
// picker cancels at once, so it is taken away. Save in place has its own spec
// (ihorse-night4.spec.ts, ADR-117 §6).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined });
  });
});

test("Save project then Open project gives back the same document, objects still live", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
  await exposeEngine(page);

  // Text, an arrow and a pin on a layer with a painted mask and a color
  // overlay, and a hidden layer above it.
  await page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const notes = (await t.add_layer("Notes")) as number;
    await t.set_active_layer(notes);
    await t.add_text_annotation("Keep me editable", 24, 200, 20, 20, true, 8, 8, 0, 1, 255, 255, 255, 255, 6, 4, 0, "");
    await t.add_shape_annotation(4, 4, 40, 60, 70, "#ff0000", 3, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.insert_pin_annotation(70, 10, 90, 30, 1, "#0066ff", 0);
    await t.mask_paint_down(20, 20, 16, 0, 1, 1, "off");
    await t.mask_paint_up();
    await t.set_layer_color_overlay(notes, 0, 128, 255, 0.3);
    const secret = (await t.add_layer("Secret")) as number;
    await t.set_layer_visible(secret, false);
    await t.set_active_layer(notes);
  });
  const before = await readDocument(page);
  const notesIndex = before.layers.findIndex((l) => l.name === "Notes");
  expect(notesIndex, "the Notes layer exists").toBeGreaterThan(0);
  expect(before.perLayer[notesIndex].texts).toHaveLength(1);
  expect(before.perLayer[notesIndex].shapes).toHaveLength(2);
  expect(before.perLayer[notesIndex].mask.hidden, "the brush hid part of the layer").toBeGreaterThan(0);

  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Import / Export", exact: true }).click();
  await expect(dialog.getByText(/Hidden layers and anything a mask hides are saved/)).toBeVisible();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: "Save project" }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("checker.ihorse");
  // The privacy note names what the picture does not show.
  await expect(page.getByText(/1 hidden layer, 1 mask/)).toBeVisible({ timeout: 10_000 });
  const file = join(tmpdir(), `ih-${Date.now()}.ihorse`);
  writeFileSync(file, readFileSync((await dl.path())!));

  await dialog.locator('input[type="file"][accept=".ihorse"]').setInputFiles(file);
  await expect(dialog.getByText(`Opened as a new photo · ${before.layers.length} layers`)).toBeVisible({
    timeout: 60_000,
  });

  await exposeEngine(page);
  const after = await readDocument(page);
  expect(after.width).toBe(before.width);
  expect(after.height).toBe(before.height);
  expect(after.layers).toEqual(before.layers);
  expect(after.perLayer).toEqual(before.perLayer);
  expect(after.composite, "the reopened picture is pixel for pixel the saved one").toBe(before.composite);
  const undo = await page.evaluate(async () => {
    const t = (window as unknown as { __ihTool: { undo_count: () => Promise<number> } }).__ihTool;
    return t.undo_count();
  });
  expect(undo, "an opened project starts with no history").toBe(0);

  // A file that is not a project says so, and offers Try again.
  const broken = join(tmpdir(), `ih-broken-${Date.now()}.ihorse`);
  writeFileSync(broken, "this is not a zip");
  await dialog.locator('input[type="file"][accept=".ihorse"]').setInputFiles(broken);
  await expect(dialog.getByRole("alert")).toContainText("Couldn't open that project.", { timeout: 30_000 });
});
