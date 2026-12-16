import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────
// A layer mask and a Color Overlay come back after a photo switch, after a
// reload, and in the undo step under them.
//
// Until capture v4 the autosave carried neither: switching to another photo
// and back, or reloading, gave the photo back without its mask and its
// overlay, so a hidden building came back and a red tint went away. The
// engine's history held them, the archive didn't. The unit tests pin the
// frame and the archive (src/capture.rs, layerStyles*.test.ts); this is the
// app's own save on switch, its Resume after a reload, and the steps.
//
// Everything is read from the ENGINE (the canvas lives in a worker): the
// composite's pixels where the sky and the building are, each layer's mask
// and each layer's overlay.
// ─────────────────────────────────────────────────

// The default artboard adds a 10 px border, so the canvas is 20 px larger.
const SKY_BUILDING = join(__dirname, "fixtures", "sky-building.png"); // 1200×800, 1220 wide on screen
const CHECKER = join(__dirname, "fixtures", "checker.png"); // 256×256, 276 wide on screen
const RED = "#ef4444";

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) ||
      url.startsWith("blob:") ||
      url.startsWith("data:")
    ) {
      return route.continue();
    }
    return route.abort();
  });
}

const HARNESS_NOISE =
  /Clerk|clerk|ERR_INTERNET_DISCONNECTED|ERR_FAILED|net::|WebSocket|Failed to load resource|convex/i;

function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !HARNESS_NOISE.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => {
    if (!HARNESS_NOISE.test(e.message)) errors.push("PAGEERROR: " + e.message);
  });
  return errors;
}

/** The engine of the photo on screen, reached through the React fiber tree
 *  and parked on `window.__ihTool`; returns the canvas width. Waits until the
 *  canvas and an engine agree on a width other than `not` (the photo before,
 *  or 0): a canvas with no photo yet is the browser's default 300 wide, and
 *  after a switch a component can still hold the previous engine. A switch
 *  or a reload builds a new engine, so call this again after either. */
async function onPhoto(page: Page, not = 0): Promise<number> {
  let width = 0;
  await expect.poll(async () => {
    width = await page.evaluate(async (exclude) => {
      const w = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0;
      if (!w || w === exclude) return 0;
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) =>
        !!v && typeof (v as { add_layer_mask_from?: unknown }).add_layer_mask_from === "function";
      const tools = new Set<unknown>();
      const walk = (f: Fiber | undefined, d: number) => {
        if (!f || d > 600) return;
        let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
        while (s) {
          const v = s.memoizedState as { current?: unknown } | undefined;
          if (isTool(v)) tools.add(v);
          else if (v && isTool(v.current)) tools.add(v.current);
          s = s.next as typeof s;
        }
        walk(f.child, d + 1);
        walk(f.sibling, d + 1);
      };
      walk(root[key] as Fiber, 0);
      for (const tool of tools) {
        if ((await (tool as { width(): Promise<number> }).width()) === w) {
          (window as unknown as { __ihTool: unknown }).__ihTool = tool;
          return w;
        }
      }
      return 0;
    }, not);
    return width;
  }, { message: "the canvas and the engine show the photo", timeout: 30_000 }).toBeGreaterThan(0);
  return width;
}

interface Look {
  /** One sky pixel, RGBA. */
  sky: number[];
  /** One building pixel's alpha. */
  building: number;
  /** Per layer: its mask's [length, number of hidden bytes], [0, 0] = none. */
  masks: number[][];
  overlays: unknown[];
}

async function look(page: Page): Promise<Look> {
  return page.evaluate(async () => {
    type T = {
      capture_composite: () => Promise<{ rgba: Uint8Array; width: number; free(): void }>;
      get_layers: () => Promise<string>;
      get_layer_mask: (i: number) => Promise<Uint8Array>;
    };
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const cap = await t.capture_composite();
    const at = (x: number, y: number) => Array.from(cap.rgba.subarray((y * cap.width + x) * 4, (y * cap.width + x) * 4 + 4));
    const sky = at(210, 310);
    const building = at(1000, 500)[3];
    cap.free?.();
    const layers = JSON.parse(await t.get_layers()) as Array<{ overlay?: unknown }>;
    const masks: number[][] = [];
    for (let i = 0; i < layers.length; i++) {
      const m = await t.get_layer_mask(i);
      masks.push([m.length, m.reduce((n, v) => n + (v === 0 ? 1 : 0), 0)]);
    }
    return { sky, building, masks, overlays: layers.map((l) => l.overlay ?? null) };
  });
}

test.setTimeout(180_000);

test("a mask and a Color Overlay come back after a switch, a reload and an undo", async ({ page }) => {
  const errors = watchConsole(page);
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([SKY_BUILDING, CHECKER]);
  const thumbs = page.locator('[aria-label^="Select photo"]');
  await expect(thumbs).toHaveCount(2, { timeout: 30_000 });
  // Whichever photo opened first, go to the sky and the building (the wider).
  let A = await onPhoto(page);
  let a = 0;
  if (A < 1000) {
    a = 1;
    await thumbs.nth(a).click();
    A = await onPhoto(page, A);
  }
  expect(A, "on the sky-and-building photo").toBeGreaterThan(1000);

  // ── The mask: Magic Wand on the sky, then Add mask → Reveal selection ──
  await page.locator('button[aria-label="Select"]').first().click();
  await page.getByRole("button", { name: "Magic Wand", exact: true }).click();
  const canvas = page.locator("canvas.main-canvas");
  const box = (await canvas.boundingBox())!;
  const ch = await canvas.evaluate((c: HTMLCanvasElement) => c.height);
  await page.mouse.click(box.x + (200 * box.width) / A, box.y + (300 * box.height) / ch);
  await expect(page.getByTestId("selection-coverage")).toHaveText(/^Selected \d/);
  await page.evaluate(() => {
    location.hash = "#/tool/layers";
  });
  await page.getByRole("button", { name: /Add mask/ }).first().click();
  await page.getByRole("button", { name: "Reveal selection", exact: true }).click();
  await expect(page.getByRole("button", { name: /Painting mask/ })).toBeVisible();

  // ── The overlay: Color Overlay → the red swatch, full strength ──
  const disclosure = page
    .locator('[data-slot="collapsible"] button[aria-expanded]')
    .filter({ hasText: "Color Overlay" });
  await disclosure.click();
  await page.getByRole("radio", { name: `Color ${RED}`, exact: true }).first().click();

  const styled: Look = {
    sky: [0xef, 0x44, 0x44, 255],
    building: 0,
    masks: [],
    overlays: [],
  };
  await expect
    .poll(async () => {
      const l = await look(page);
      return [l.sky, l.building];
    }, { message: "the sky is tinted red and the building is masked away" })
    .toEqual([styled.sky, styled.building]);
  const before = await look(page);
  expect(before.masks.some(([n, hidden]) => n === A * ch && hidden > 0), "a layer has the mask").toBe(true);
  expect(before.overlays.filter(Boolean), "one layer has the overlay").toHaveLength(1);

  // ── Switch to another photo and back ──
  await thumbs.nth(1 - a).click();
  const B = await onPhoto(page, A);
  await thumbs.nth(a).click();
  expect(await onPhoto(page, B)).toBe(A);
  await expect.poll(() => look(page), { message: "back on the photo: the mask and the overlay as they were" }).toEqual(before);

  // ── Reload and Resume ──
  await page.waitForTimeout(10_000); // the autosave of the photo now on screen
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/ });
  await expect(resume, "the welcome-back screen offers Resume").toBeVisible({ timeout: 30_000 });
  await resume.click();
  expect(await onPhoto(page, B)).toBe(A);
  await expect.poll(() => look(page), { message: "after the reload: the mask and the overlay as they were" }).toEqual(before);

  // ── The undo step under the overlay still has the mask ──
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+z");
  await expect
    .poll(async () => {
      const l = await look(page);
      return { overlays: l.overlays.filter(Boolean).length, building: l.building, masks: l.masks };
    }, { message: "undo takes the overlay off and leaves the mask" })
    .toEqual({ overlays: 0, building: 0, masks: before.masks });
  const undone = await look(page);
  expect(undone.sky, "the sky is no longer red").not.toEqual(styled.sky);

  expect(errors, "no app console errors").toEqual([]);
});
