import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { crc32, deflateSync } from "node:zlib";

// ─────────────────────────────────────────────────────────────────────────────
// Select › Remove on a background, and Refine's Apply (docs/24-Remove-Fill-Plan.md).
//
// Chris, 12-18: the wand on a pasted card's background, then Remove, filled it
// with gray static; and he couldn't tell why Apply was gray. What this pins:
//   1. Remove on a selected BACKGROUND turns it white (the subject stays), as
//      ONE undo step that brings the photo back
//   2. after Remove the selection is gone, so Refine's button is not shown and
//      the panel says Delete, Cut and Remove need no Apply
//   3. "Apply refine" works: with a selection, one click refines it as one
//      undo step
// The card is drawn here, not loaded: somebody else's artwork stays out.
// ─────────────────────────────────────────────────────────────────────────────

const W = 400;
const H = 240;
const BOX = { x0: 60, y0: 50, x1: 160, y1: 190 };
const BOX_RGB = [20, 22, 26] as const;

/** A pale card (a faint gradient) with one dark box: an RGB PNG. */
function cardPng(): Buffer {
  const row = 1 + W * 3;
  const raw = Buffer.alloc(row * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * row + 1 + x * 3;
      const inBox = x >= BOX.x0 && x < BOX.x1 && y >= BOX.y0 && y < BOX.y1;
      const t = (x / W + y / H) / 2;
      const rgb = inBox ? BOX_RGB : [Math.round(245 - 8 * t), Math.round(247 - 6 * t), Math.round(251 - 4 * t)];
      raw[p] = rgb[0];
      raw[p + 1] = rgb[1];
      raw[p + 2] = rgb[2];
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

async function importCard(page: Page): Promise<void> {
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles({ name: "card.png", mimeType: "image/png", buffer: cardPng() });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
}

/** The engine through the React fiber tree (select-refine-mask.spec.ts). */
async function exposeEngine(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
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
        }),
      { message: "engine handle reachable", timeout: 30_000 },
    )
    .toBe(true);
}

interface EngineState {
  selected: number;
  undo: number;
  /** RGBA at photo pixels: a background corner, the background's middle,
   *  and the box. */
  corner: number[];
  middle: number[];
  box: number[];
}

async function engine(page: Page): Promise<EngineState> {
  return page.evaluate(async () => {
    type T = {
      selection_coverage: () => Promise<Uint32Array>;
      undo_snapshot_count: () => Promise<number>;
      photo_bounds: () => Promise<Uint32Array>;
      capture_composite: () => Promise<{ rgba: Uint8Array; width: number }>;
    };
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    const [px, py] = await t.photo_bounds();
    const cap = await t.capture_composite();
    const at = (x: number, y: number) => {
      const i = ((py + y) * cap.width + px + x) * 4;
      return Array.from(cap.rgba.slice(i, i + 4));
    };
    return {
      selected: (await t.selection_coverage())[0],
      undo: await t.undo_snapshot_count(),
      corner: at(4, 4),
      middle: at(280, 120),
      box: at(110, 120),
    };
  });
}

/** Click the photo pixel (x, y) through the real canvas. */
async function clickPhoto(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator("canvas.main-canvas");
  const box = (await canvas.boundingBox())!;
  const [cw, ch] = await canvas.evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  const [px, py] = await page.evaluate(async () => {
    const t = (window as unknown as { __ihTool: { photo_bounds: () => Promise<Uint32Array> } }).__ihTool;
    return Array.from(await t.photo_bounds());
  });
  const sx = box.x + ((px + x) * box.width) / cw;
  const sy = box.y + ((py + y) * box.height) / ch;
  const onCanvas = await page.evaluate(
    ([a, b]) => document.elementFromPoint(a, b)?.classList.contains("main-canvas") ?? false,
    [sx, sy],
  );
  expect(onCanvas, "the click point is on the canvas").toBe(true);
  await page.mouse.click(sx, sy);
}

const readout = (page: Page) => page.getByTestId("selection-coverage");
const actions = (page: Page) => page.getByRole("group", { name: "Selection actions" });

/** Refine sits behind its disclosure, shut in a short window: open it. */
async function openRefine(page: Page): Promise<void> {
  const shut = page.locator('[data-slot="collapsible"] button[aria-expanded="false"]', { hasText: /^Refine/ });
  if (await shut.count()) await shut.click();
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  await importCard(page);
  await exposeEngine(page);
  await page.locator('button[aria-label="Select"]').first().click();
  await page.getByRole("button", { name: "Magic Wand", exact: true }).click();
  await clickPhoto(page, 300, 30);
  await expect(readout(page)).toHaveText(/^Selected \d/);
});

test("Remove on the wand's background turns it white; one undo brings the photo back", async ({ page }) => {
  const before = await engine(page);
  expect(before.box.slice(0, 3)).toEqual([...BOX_RGB]);

  await actions(page).getByRole("button", { name: "Remove", exact: true }).click();
  await expect.poll(async () => (await engine(page)).undo).toBe(before.undo + 1);
  const after = await engine(page);
  expect(after.corner, "the background's corner is white").toEqual([255, 255, 255, 255]);
  expect(after.middle, "and its middle").toEqual([255, 255, 255, 255]);
  expect(after.box, "the subject stays").toEqual(before.box);
  expect(after.selected, "Remove ends the selection").toBe(0);

  // Nothing is selected now, so Refine's button is not there to sit gray, and
  // the panel says what needs no Apply.
  await openRefine(page);
  await expect(page.getByRole("button", { name: "Apply refine", exact: true })).toHaveCount(0);
  await expect(page.getByText("Delete, Cut and Remove above happen right away, no Apply.")).toBeVisible();

  await page.keyboard.press("Control+z");
  await expect.poll(async () => (await engine(page)).undo).toBe(before.undo);
  expect(await engine(page), "one undo: the photo and the selection are back").toEqual(before);
});

test("Apply refine works: one click refines the selection as one undo step", async ({ page }) => {
  const before = await engine(page);
  await openRefine(page);
  const apply = page.getByRole("button", { name: "Apply refine", exact: true });
  // The panel starts on the Clean Up values, which pull the edge in 1 px.
  await expect(apply).toBeEnabled();
  await apply.click();
  await expect.poll(async () => (await engine(page)).undo).toBe(before.undo + 1);
  const after = await engine(page);
  expect(after.selected, "the refined selection is smaller").toBeLessThan(before.selected);
  expect(after.selected).toBeGreaterThan(0);
  expect(after.middle, "Apply touches the selection, never the pixels").toEqual(before.middle);
  await expect(apply, "still there for another pass").toBeVisible();
});
