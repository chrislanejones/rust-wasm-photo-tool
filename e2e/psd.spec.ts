import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Photoshop .psd, built in (docs/22-Native-PSD-Plan.md, Night 1), end to end
// on the production build:
//   1. export a 3-layer photo from the Export dialog's PSD tile, drop the file
//      back on the window with NO type (as a desktop drop often has), and get
//      the same layers back: names, order, visibility, opacity and pixels
//   2. a PSD with a group, a mask and a blend mode opens, and the toast names
//      all three
//   3. a 32-bit PSD is refused with what to do instead
//   4. Settings → Import / Export and the command palette reach the same code
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png"); // 256×256, opaque

// The app's own ag-psd builds the fixtures here, so the files are not ones
// the app's writer made. Its canvas hook is replaced by a plain allocator,
// as the codec does: node has no canvas.
// (Typed here: ag-psd is the app's dependency, not the e2e package's.)
const agPsd = createRequire(join(__dirname, "..", "app", "package.json"))("ag-psd") as {
  initializeCanvas: (
    createCanvas: (w: number, h: number) => never,
    createImageData: (w: number, h: number) => ImageData,
  ) => void;
  writePsdUint8Array: (psd: object, options?: { generateThumbnail?: boolean }) => Uint8Array;
};
agPsd.initializeCanvas(
  () => {
    throw new Error("no canvas in the fixture builder");
  },
  (width: number, height: number) =>
    ({ width, height, data: new Uint8ClampedArray(width * height * 4) }) as unknown as ImageData,
);

function solid(w: number, h: number, [r, g, b, a]: [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([r, g, b, a], i * 4);
  return { width: w, height: h, data };
}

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
 *  (ihorse-roundtrip.spec.ts). Re-run after an open: the new photo may be a
 *  new engine instance. */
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

/** Layers bottom first (name, visibility, opacity) and the composite's hash. */
async function readDocument(page: Page) {
  return page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const layers = JSON.parse((await t.get_layers()) as string) as Array<{
      name: string;
      visible: boolean;
      opacity: number;
    }>;
    return {
      layers: layers.map(({ name, visible, opacity }) => ({ name, visible, opacity })),
      composite: (await t.composite_hash_hex()) as string,
      width: (await t.width()) as number,
      height: (await t.height()) as number,
    };
  });
}

/** Drop a file on the window the way a desktop drop arrives: no type. */
async function dropOnWindow(page: Page, name: string, bytes: Uint8Array): Promise<void> {
  await dropAllOnWindow(page, [{ name, bytes }]);
}

/** Drop several files in ONE drop, so the app sees them as one batch. */
async function dropAllOnWindow(page: Page, files: { name: string; bytes: Uint8Array }[]): Promise<void> {
  await page.evaluate(
    (files) => {
      const dt = new DataTransfer();
      for (const { name, b64 } of files) {
        const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        dt.items.add(new File([raw], name));
      }
      for (const type of ["dragenter", "dragover", "drop"]) {
        window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      }
    },
    files.map(({ name, bytes }) => ({ name, b64: Buffer.from(bytes).toString("base64") })),
  );
}

test("Export as PSD, drop it back with no type: the same layers and the same picture", async ({ page }) => {
  await openWithPhoto(page);
  await exposeEngine(page);

  // Two layers over the photo, each with something on it: a shape at 60%
  // (exactly 153/255, so PSD's one-byte opacity keeps it exactly), and a
  // hidden one. Export flattens live shapes into pixels (decision 3).
  await page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const ink = (await t.add_layer("Ink")) as number;
    await t.set_active_layer(ink);
    await t.add_shape_annotation(4, 20, 20, 120, 90, "#ff0000", 6, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.set_layer_opacity(ink, 0.6);
    const secret = (await t.add_layer("Secret")) as number;
    await t.set_active_layer(secret);
    await t.add_shape_annotation(4, 140, 140, 220, 220, "#00aa00", 6, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.set_layer_visible(secret, false);
  });

  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "PSD", exact: true }).click();
  await expect(dialog.getByTestId("export-format-says")).toContainText("Photoshop");
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: "Download PSD", exact: true }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("checker.psd");
  await expect(page.getByText("Exported .psd")).toBeVisible({ timeout: 10_000 });
  const bytes = new Uint8Array(readFileSync((await dl.path())!));
  expect(Buffer.from(bytes.subarray(0, 4)).toString("latin1")).toBe("8BPS");

  // What was exported: the live document after the export's flatten.
  await exposeEngine(page);
  const before = await readDocument(page);
  expect(before.layers.map((l) => l.name)).toEqual(expect.arrayContaining(["Ink", "Secret"]));

  await dropOnWindow(page, "checker.psd", bytes);
  await expect(page.getByText(`Opened checker: ${before.layers.length} layers`, { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText("That doesn't look like an image")).toHaveCount(0);

  await exposeEngine(page);
  const after = await readDocument(page);
  expect(after.width).toBe(before.width);
  expect(after.height).toBe(before.height);
  expect(after.layers.map((l) => l.name)).toEqual(before.layers.map((l) => l.name));
  expect(after.layers.map((l) => l.visible)).toEqual(before.layers.map((l) => l.visible));
  after.layers.forEach((l, i) => expect(l.opacity, l.name).toBeCloseTo(before.layers[i].opacity, 6));
  expect(after.composite, "the reopened picture is pixel for pixel the exported one").toBe(before.composite);
});

test("a PSD with a group, a mask and a blend mode: the mask is kept, the rest is named, Photoshop's picture is offered", async ({ page }) => {
  await openWithPhoto(page);
  const psd = agPsd.writePsdUint8Array(
    {
      width: 32,
      height: 32,
      imageData: solid(32, 32, [20, 40, 220, 255]),
      children: [
        { name: "Base", left: 0, top: 0, imageData: solid(32, 32, [20, 40, 220, 255]) },
        {
          name: "Folder",
          children: [
            { name: "Shade", left: 0, top: 0, blendMode: "multiply", imageData: solid(16, 16, [230, 30, 30, 255]) },
            {
              name: "Masked",
              left: 8,
              top: 8,
              imageData: solid(8, 8, [30, 200, 60, 255]),
              // Hides its left half: x 8..11 at 0, x 12..15 at 255.
              mask: {
                left: 8,
                top: 8,
                defaultColor: 255,
                imageData: {
                  width: 8,
                  height: 8,
                  data: Uint8ClampedArray.from({ length: 8 * 8 * 4 }, (_, i) =>
                    i % 4 === 3 ? 255 : (i >> 2) % 8 < 4 ? 0 : 255,
                  ),
                },
              },
            },
          ],
        },
      ],
    },
    { generateThumbnail: false },
  );
  await dropOnWindow(page, "notes.psd", psd);
  await expect(page.getByText("Opened notes: 3 layers", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/1 layer group came in as plain layers/)).toBeVisible();
  await expect(page.getByText(/blend modes Image Horse doesn't have \(multiply\)/)).toBeVisible();
  await expect(page.getByText(/mask was dropped/)).toHaveCount(0);
  await exposeEngine(page);
  const doc = await readDocument(page);
  expect(doc.layers.map((l) => l.name)).toEqual(["Base", "Shade", "Masked"]);
  expect([doc.width, doc.height]).toEqual([32, 32]);
  const mask = await page.evaluate(async () => {
    type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const m = (await t.get_layer_mask(2)) as Uint8Array;
    // Row 10: hidden at x 9 (the mask's left half), revealed at 13 and at 2
    // (outside the mask's own rectangle, its default color).
    return [m.length, m[10 * 32 + 9], m[10 * 32 + 13], m[10 * 32 + 2]];
  });
  expect(mask, "the mask came in where the file put it").toEqual([32 * 32, 0, 255, 255]);

  // Multiply can't be rebuilt, so the toast offers the file's own picture.
  await page.getByRole("button", { name: "Open as Photoshop shows it" }).click();
  await expect(page.getByText("Opened notes as Photoshop shows it, as one layer.")).toBeVisible({ timeout: 60_000 });
  await expect
    .poll(async () => {
      await exposeEngine(page);
      return (await readDocument(page)).layers.map((l) => l.name);
    }, { timeout: 30_000 })
    .toEqual(["As Photoshop shows it"]);
});

test("Export as PSD leaves the photo as it was, and the file keeps the mask and the Color Overlay", async ({ page }) => {
  // Night 2: the export draws live shapes into the FILE, not into the photo:
  // no undo step, the redo step still there, the shape still live.
  await openWithPhoto(page);
  await exposeEngine(page);
  const state = () =>
    page.evaluate(async () => {
      type T = Record<string, (...a: unknown[]) => Promise<unknown>>;
      const t = (window as unknown as { __ihTool: T }).__ihTool;
      const layers = JSON.parse((await t.get_layers()) as string) as Array<{
        name: string;
        hasMask: boolean;
        overlay: { color: string; opacity: number } | null;
        shapeCount: number;
      }>;
      return {
        undo: (await t.undo_count()) as number,
        redo: (await t.redo_count()) as number,
        composite: (await t.composite_hash_hex()) as string,
        notes: layers.find((l) => l.name === "Notes")!,
      };
    });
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
  const before = await state();
  expect(before.redo).toBeGreaterThan(0);
  expect(before.notes.shapeCount).toBe(1);
  expect(before.notes.hasMask).toBe(true);

  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "PSD", exact: true }).click();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: "Download PSD", exact: true }).click(),
  ]);
  await expect(page.getByText("Text and shapes are pixels in the file. Here they stay editable.")).toBeVisible({
    timeout: 10_000,
  });
  const bytes = new Uint8Array(readFileSync((await dl.path())!));

  const after = await state();
  expect(after, "the photo is exactly as it was: history, redo, the live shape, the picture").toEqual(before);

  await page.keyboard.press("Escape");
  await dropOnWindow(page, "notes.psd", bytes);
  await expect(page.getByText(/^Opened notes: \d+ layers$/)).toBeVisible({ timeout: 60_000 });
  await expect
    .poll(async () => {
      await exposeEngine(page);
      const s = await state().catch(() => null);
      return s && s.composite;
    }, { message: "the reopened picture is pixel for pixel the exported one", timeout: 30_000 })
    .toBe(before.composite);
  const reopened = await state();
  expect(reopened.notes.hasMask).toBe(true);
  expect(reopened.notes.overlay?.color).toBe("#0080ff");
  expect(reopened.notes.overlay?.opacity).toBeCloseTo(0.3, 2);
  expect(reopened.notes.shapeCount, "in the file the shape is pixels").toBe(0);
  expect([reopened.undo, reopened.redo], "an opened file starts with no history").toEqual([0, 0]);
});

test("an opened PSD keeps its layers through a reload, with no edit after the open", async ({ page }) => {
  // The restore clears history and sets none of the save signals by itself;
  // without the import marking the photo changed, autosave never wrote the
  // layers and Resume brought back the flat picture.
  await openWithPhoto(page);
  const psd = agPsd.writePsdUint8Array(
    {
      width: 32,
      height: 32,
      imageData: solid(32, 32, [20, 40, 220, 255]),
      children: [
        { name: "Base", left: 0, top: 0, imageData: solid(32, 32, [20, 40, 220, 255]) },
        { name: "Dot", left: 8, top: 8, imageData: solid(8, 8, [230, 30, 30, 255]) },
      ],
    },
    { generateThumbnail: false },
  );
  await dropOnWindow(page, "keep.psd", psd);
  await expect(page.getByText("Opened keep: 2 layers", { exact: true })).toBeVisible({ timeout: 60_000 });
  await exposeEngine(page);
  expect((await readDocument(page)).layers.map((l) => l.name)).toEqual(["Base", "Dot"]);

  // Give the autosave time to write the archive (color-alpha-survives-reload.spec.ts).
  await page.waitForTimeout(10_000);
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/ });
  await expect(resume, "the welcome-back screen offers Resume").toBeVisible({ timeout: 30_000 });
  await resume.click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  // Resume reopens the first photo (the checker); the PSD is the second.
  await expect(page.locator(".photo-thumb")).toHaveCount(2, { timeout: 30_000 });
  await page.locator(".photo-thumb").nth(1).click();
  // The click starts the PSD photo's load. A read that is in flight when the
  // load replaces the engine's document is failed on purpose ("engine document
  // replaced"), so such a read only means "not loaded yet": look again. Any
  // other error still fails the test.
  const layerNames = async () => {
    try {
      await exposeEngine(page);
      return (await readDocument(page)).layers.map((l) => l.name);
    } catch (err) {
      if (String(err).includes("engine document replaced")) return null;
      throw err;
    }
  };
  await expect
    .poll(layerNames, {
      message: "the PSD's layers came back, not its flat picture",
      timeout: 30_000,
    })
    .toEqual(["Base", "Dot"]);
});

test("two PSDs dropped together both keep their layers through a reload", async ({ page }) => {
  // One drop is one batch: the second PSD's add replaces the engine's
  // document a moment after the first one's layers were restored. The add
  // must save the photo the engine holds THEN, not the one that was open
  // when the drop began.
  await openWithPhoto(page);
  const twoLayers = (bottom: string, top: string, rgb: [number, number, number]) =>
    agPsd.writePsdUint8Array(
      {
        width: 32,
        height: 32,
        imageData: solid(32, 32, [...rgb, 255]),
        children: [
          { name: bottom, left: 0, top: 0, imageData: solid(32, 32, [...rgb, 255]) },
          { name: top, left: 8, top: 8, imageData: solid(8, 8, [230, 30, 30, 255]) },
        ],
      },
      { generateThumbnail: false },
    );
  await dropAllOnWindow(page, [
    { name: "first.psd", bytes: twoLayers("First base", "First dot", [20, 40, 220]) },
    { name: "second.psd", bytes: twoLayers("Second base", "Second dot", [20, 180, 60]) },
  ]);
  await expect(page.getByText("Opened second: 2 layers", { exact: true })).toBeVisible({ timeout: 60_000 });

  await page.waitForTimeout(10_000);
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/ });
  await expect(resume, "the welcome-back screen offers Resume").toBeVisible({ timeout: 30_000 });
  await resume.click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator(".photo-thumb")).toHaveCount(3, { timeout: 30_000 });

  const layerNames = async () => {
    try {
      await exposeEngine(page);
      return (await readDocument(page)).layers.map((l) => l.name);
    } catch (err) {
      if (String(err).includes("engine document replaced")) return null;
      throw err;
    }
  };
  await page.locator(".photo-thumb").nth(1).click();
  await expect
    .poll(layerNames, { message: "the first PSD's layers came back", timeout: 30_000 })
    .toEqual(["First base", "First dot"]);
  await page.locator(".photo-thumb").nth(2).click();
  await expect
    .poll(layerNames, { message: "the second PSD's layers came back", timeout: 30_000 })
    .toEqual(["Second base", "Second dot"]);
});

test("a 32-bit PSD is refused with what to do instead", async ({ page }) => {
  await openWithPhoto(page);
  // A header and empty sections: 32-bit is refused from the structure, so no
  // pixels are needed.
  const head = new Uint8Array(26 + 4 * 3 + 2);
  const v = new DataView(head.buffer);
  head.set([0x38, 0x42, 0x50, 0x53]);
  v.setUint16(4, 1); // version
  v.setUint16(12, 3); // channels
  v.setUint32(14, 2); // height
  v.setUint32(18, 2); // width
  v.setUint16(22, 32); // bits
  v.setUint16(24, 3); // RGB
  const bytes = new Uint8Array([...head, ...new Uint8Array(2 * 2 * 3 * 4)]);
  await dropOnWindow(page, "deep.psd", bytes);
  await expect(
    page.getByText(
      "Couldn't open that PSD. This PSD is 32-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy.",
    ),
  ).toBeVisible({ timeout: 30_000 });
});

test("Settings → Import / Export and the command palette reach PSD", async ({ page }) => {
  await openWithPhoto(page);
  await page.getByRole("button", { name: "Settings", exact: true }).first().click();
  const settings = page.getByRole("dialog").filter({ hasText: "Settings" }).first();
  await settings.getByRole("tab", { name: "Import / Export", exact: true }).click();
  await expect(settings.getByRole("heading", { name: "Photoshop (.psd)" })).toBeVisible();
  // The old "PSD … come as plugins" pointer is gone.
  await expect(settings.getByText(/Photoshop PSD and other layered formats come as plugins/)).toHaveCount(0);
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    settings.getByRole("button", { name: "Export as .psd", exact: true }).click(),
  ]);
  expect(dl.suggestedFilename()).toBe("checker.psd");
  // The download's temp path has no name of its own; hand it over as checker.psd.
  await settings.getByLabel("Import .psd file").setInputFiles({
    name: "checker.psd",
    mimeType: "image/vnd.adobe.photoshop",
    buffer: readFileSync((await dl.path())!),
  });
  await expect(page.getByText(/^Opened checker: \d+ layers?$/)).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press("Escape");

  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press("Alt+Comma");
  const search = page.getByPlaceholder("Search tools, settings, and actions…");
  await search.fill("photoshop");
  await expect(page.getByText("Open PSD…", { exact: true })).toBeVisible();
  await expect(page.getByText("Export as PSD", { exact: true })).toBeVisible();
});
