import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { crc32, deflateSync } from "node:zlib";

// Autosave and a typed number draft (CodeRabbit on #594, 12-09-2026).
//
// A value box previews each valid keystroke on the photo; Enter or blur
// commits it, Escape puts the old value back and records no step. The stroke
// gate holds autosave for a draft only 15s, and the save's own wait is bounded
// at 20s, so an autosave can reach a draft that is held longer. It must not
// capture it: after Escape the archive has to reload the committed photo, not
// the abandoned preview. Leaving the page with a draft open commits it first,
// as a photo switch does, so the archive then holds that committed value.
//
// The op log is switched off for this profile (ih_oplog_persist = "0") so the
// reload comes from the edit archive, the copy a captured draft would reach.

function fixturePng(w: number, h: number): Buffer {
  const row = 1 + w * 3;
  const raw = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * row + 1 + x * 3;
      raw[p] = (x * 2) & 255;
      raw[p + 1] = (y * 2) & 255;
      raw[p + 2] = ((x + y) * 3) & 255;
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
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const PHOTO = { name: "draft-autosave.png", mimeType: "image/png", buffer: fixturePng(96, 72) };

async function setup(page: Page): Promise<void> {
  await page.addInitScript(() => window.localStorage.setItem("ih_oplog_persist", "0"));
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

async function waitForCanvas(page: Page): Promise<void> {
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), { timeout: 30_000 })
    .toBeGreaterThan(0);
}

/** The engine through the React fiber tree (auto-tone.spec.ts). Re-run after a reload. */
async function exposeEngine(page: Page): Promise<void> {
  const found = () =>
    page.evaluate(() => {
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) => !!v && typeof (v as { add_layer_mask_from?: unknown }).add_layer_mask_from === "function";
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

async function probe(page: Page): Promise<{ undo: number; hash: string }> {
  return page.evaluate(async () => {
    type T = { undo_count: () => Promise<number>; composite_hash_hex: () => Promise<string> };
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    return { undo: await t.undo_count(), hash: await t.composite_hash_hex() };
  });
}

async function openAdjustments(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Adjustments", exact: true }).first().click();
}

const contrastBox = (page: Page) =>
  page.getByRole("textbox", { name: "Contrast value" }).or(page.getByRole("spinbutton", { name: "Contrast value" }));

/** Import, then commit Contrast 125 with Enter and, in the same breath, type a
 *  new draft into the same box: the autosave that commit armed (300 ms) is
 *  still pending when the draft reaches the canvas. Returns the undo count
 *  before the commit. */
async function commitThenDraft(page: Page): Promise<number> {
  await setup(page);
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(PHOTO);
  await waitForCanvas(page);
  await exposeEngine(page);
  await openAdjustments(page);
  const base = (await probe(page)).undo;
  const box = contrastBox(page);
  await box.click();
  await box.fill("125");
  await box.press("Enter");
  await box.fill("160"); // the draft: previewed, not committed
  await expect.poll(async () => (await probe(page)).undo).toBe(base + 1);
  return base;
}

async function reloadAndResume(page: Page): Promise<string> {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await waitForCanvas(page);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await exposeEngine(page);
  return (await probe(page)).hash;
}

test("a draft held past the save's limits never reaches the archive; Escape reloads the committed photo", async ({ page }) => {
  test.setTimeout(150_000);
  const base = await commitThenDraft(page);
  const box = contrastBox(page);
  await expect(box).toHaveValue("160");
  // Past the gate's 15s failsafe and the save's 20s bound, box still open.
  await page.waitForTimeout(24_000);
  const draft = (await probe(page)).hash;
  await box.press("Escape");
  await expect(box).toHaveValue("125");
  await expect.poll(async () => (await probe(page)).hash, { message: "Escape took the preview off" }).not.toBe(draft);
  expect((await probe(page)).undo, "Escape records no step").toBe(base + 1);
  const committed = (await probe(page)).hash;
  // The re-save waits out the 2.5s quiet window after the decision.
  await page.waitForTimeout(6_000);
  expect(await reloadAndResume(page), "the archive holds the committed Contrast 125, not the 160 draft").toBe(committed);
});

test("leaving the page with a draft open commits it before the archive is written", async ({ page }) => {
  test.setTimeout(120_000);
  const base = await commitThenDraft(page);
  await page.waitForTimeout(1_000);
  // The tab is hidden with the box still open (no blur: the page decides it).
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await probe(page)).undo, { message: "the draft was committed" }).toBe(base + 2);
  const committedDraft = (await probe(page)).hash;
  await page.waitForTimeout(4_000);
  expect(await reloadAndResume(page), "the archive holds the committed 160").toBe(committedDraft);
});
