import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { crc32 } from "node:zlib";

// A layered open (.ora here; PSD and .ihorse take the same path) adds the
// file's flat picture as a new photo, then rebuilds its layers. Picking
// another photo in between used to leave the new one flat for good: the
// switch's save had already looked at it and found nothing to save (no undo
// step, not marked modified yet), the other photo loaded, and the restored
// layers were never written. Going back showed one layer, after a toast that
// had counted three (CodeRabbit on #648, PARKING_LOT 12-16-2026).
//
// Now the restore and its save are one turn of the document queue, right
// behind the new photo's own load (lib/layered/importAsNewPhoto.ts).
//
// The same click could also leave the picked photo "Loading" for good (3 runs
// in 8 on master): the open's load replaced the engine's document under the
// switch's read of the outgoing photo, and the switch dropped itself as if a
// newer one had won (useImageSession, "OUTGOING GONE").
test.setTimeout(180_000);

const SKY_BUILDING = join(__dirname, "fixtures", "sky-building.png"); // 1200×800
const BIG = join(__dirname, "fixtures", "resize-1600x1200.png");
const CHECKER = join(__dirname, "fixtures", "checker.png"); // 256×256, the file's layers

/** A ZIP with every entry stored (no compression), `mimetype` first, as
 *  OpenRaster asks. */
function storedZip(entries: Array<[string, Uint8Array]>): Uint8Array {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(n.length, 26);
    parts.push(local, n, Buffer.from(data));
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(20, 4);
    dir.writeUInt16LE(20, 6);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(data.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(n.length, 28);
    dir.writeUInt32LE(offset, 42);
    central.push(dir, n);
    offset += 30 + n.length + data.length;
  }
  const size = central.reduce((s, b) => s + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, ...central, end]));
}

/** Three 256×256 layers. */
function threeLayerOra(): Uint8Array {
  const png = new Uint8Array(readFileSync(CHECKER));
  const stack =
    '<?xml version="1.0" encoding="UTF-8"?>\n<image version="0.0.5" w="256" h="256"><stack>' +
    '<layer name="Top" src="data/top.png"/>' +
    '<layer name="Middle" src="data/middle.png"/>' +
    '<layer name="Bottom" src="data/bottom.png"/>' +
    "</stack></image>";
  return storedZip([
    ["mimetype", Buffer.from("image/openraster")],
    ["stack.xml", Buffer.from(stack)],
    ["data/top.png", png],
    ["data/middle.png", png],
    ["data/bottom.png", png],
    ["mergedimage.png", png],
  ]);
}

/** The engine of the photo on screen, parked on `window.__ihTool`, once the
 *  canvas is `wanted` wide. A load builds a new engine and an older one can
 *  stay reachable in the tree, so only an engine held in a ref, and as wide
 *  as the canvas, counts (the three photos here are three different widths). */
async function onPhoto(page: Page, wanted: (w: number) => boolean): Promise<number> {
  let width = 0;
  await expect
    .poll(
      async () => {
        width = await page.evaluate(async () => {
          const canvas = document.querySelector("canvas.main-canvas") as HTMLCanvasElement | null;
          const root = document.querySelector("#root") as unknown as Record<string, unknown>;
          const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"));
          if (!canvas || !key) return 0;
          type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
          const isTool = (v: unknown) =>
            !!v && typeof (v as { add_layer_mask_from?: unknown }).add_layer_mask_from === "function";
          const tools = new Set<unknown>();
          const walk = (f: Fiber | undefined, d: number) => {
            if (!f || d > 600) return;
            let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
            while (s) {
              const v = s.memoizedState as { current?: unknown } | undefined;
              if (v && isTool(v.current)) tools.add(v.current);
              s = s.next as typeof s;
            }
            walk(f.child, d + 1);
            walk(f.sibling, d + 1);
          };
          walk(root[key] as Fiber, 0);
          for (const tool of tools) {
            const w = await (tool as { width(): Promise<number> }).width().catch(() => -1);
            if (w === canvas.width) {
              (window as unknown as { __ihTool: unknown }).__ihTool = tool;
              return w;
            }
          }
          return 0;
        });
        return width !== 0 && wanted(width);
      },
      { message: "the engine and the canvas agree on the photo", timeout: 60_000 },
    )
    .toBe(true);
  return width;
}

const engineLayers = (page: Page) =>
  page.evaluate(async () => {
    const t = (window as unknown as { __ihTool: { get_layers: () => Promise<string> } }).__ihTool;
    return (JSON.parse(await t.get_layers()) as Array<{ name: string }>).map((l) => l.name);
  });

/** `resize`: also resize the window while the file opens and the other photo
 *  is picked, from a normal into a short window and back, so the gallery's
 *  tiles change size (96px to 80px, styles.css "ADAPTIVE GALLERY") under the
 *  switch. Layout only: the same guards must hold (Adaptive Gallery,
 *  12-19-2026). */
async function pickWhileOpening(page: Page, resize: boolean): Promise<void> {
  if (resize) await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([SKY_BUILDING, BIG]);
  const thumbs = page.locator('[aria-label^="Select photo"]');
  await expect(thumbs).toHaveCount(2, { timeout: 30_000 });
  // Stand on the sky and the building, so picking the other one is a switch.
  await page.locator('[aria-label="Select photo sky-building"]').click();
  await onPhoto(page, (w) => w >= 1200 && w < 1600);

  // The moment the file's photo shows in the gallery, pick the other photo: the
  // earliest a person could, while its layers are still being rebuilt.
  await page.evaluate(() => {
    const gallery = document.body;
    const seen = new Set(
      [...document.querySelectorAll('[aria-label^="Select photo"]')].map((e) => e.getAttribute("aria-label")),
    );
    const observer = new MutationObserver(() => {
      const fresh = [...document.querySelectorAll('[aria-label^="Select photo"]')].some(
        (e) => !seen.has(e.getAttribute("aria-label")),
      );
      if (!fresh) return;
      observer.disconnect();
      (document.querySelector('[aria-label="Select photo resize-1600x1200"]') as HTMLElement).click();
      (window as unknown as { __pickedMidOpen: boolean }).__pickedMidOpen = true;
    });
    observer.observe(gallery, { childList: true, subtree: true });
  });
  const bytes = threeLayerOra();
  await page.evaluate(
    ({ b64 }) => {
      const dt = new DataTransfer();
      dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "stack.ora"));
      for (const type of ["dragenter", "dragover", "drop"]) {
        window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      }
    },
    { b64: Buffer.from(bytes).toString("base64") },
  );
  if (resize) {
    await page.setViewportSize({ width: 1280, height: 650 });
    await page.waitForTimeout(150);
    await page.setViewportSize({ width: 1440, height: 600 });
  }

  await expect(thumbs).toHaveCount(3, { timeout: 60_000 });
  expect(await page.evaluate(() => (window as unknown as { __pickedMidOpen?: boolean }).__pickedMidOpen)).toBe(true);
  await expect(page.getByText("Opened stack: 3 layers", { exact: true })).toBeVisible({ timeout: 60_000 });
  // The picked photo is on screen, without the file's layers.
  await expect(page.getByText(/ of 3 · resize-1600x1200$/)).toBeVisible({ timeout: 30_000 });
  await onPhoto(page, (w) => w >= 1600);
  expect(await engineLayers(page), "nothing of the file landed on the picked photo").not.toContain("Middle");

  // Back to the file's photo: it is read from what was saved for it.
  await page.locator('[aria-label="Select photo stack"]').click();
  await expect(page.getByText(/ of 3 · stack$/)).toBeVisible({ timeout: 30_000 });
  expect(await onPhoto(page, (w) => w < 1000), "no artboard on an opened file").toBe(256);
  await expect
    .poll(async () => (await engineLayers(page)).sort(), {
      message: "the file's photo kept its three layers",
      timeout: 30_000,
    })
    .toEqual(["Bottom", "Middle", "Top"]);
  if (resize) await expect(page.locator("[data-gallery-strip] [data-id]").first()).toHaveCSS("width", "80px");
}

test("picking another photo while a layered file opens keeps the file's layers", async ({ page }) => {
  await pickWhileOpening(page, false);
});

test("the same, with the window resized under the switch (the gallery's tiles change size)", async ({ page }) => {
  await pickWhileOpening(page, true);
});
