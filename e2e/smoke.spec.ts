import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { openReviewSections } from "./reviewSections";

// ─────────────────────────────────────────────────────────────────────────────
// The smoke suite (Night 12-04): the ten workflows every L1+ gate runs, one
// test each, on one 256×256 fixture. Each test opens its own page, so they
// spread across workers; together they should take well under a minute.
//
// What this is NOT: the proof of any feature's details. Those live in the
// feature's own specs. This proves the editor still boots, takes an image,
// draws, undoes, layers, exports, saves and reopens, opens its menu, and
// degrades on a phone. If one of these is red, nothing else is worth running.
// ─────────────────────────────────────────────────────────────────────────────

test.describe.configure({ mode: "parallel" });

const FIXTURE = join(__dirname, "fixtures", "checker.png"); // 256×256
// The shipped default puts the photo on an artboard: photo + 2×10 px pad.
const DOC = 256 + 2 * 10;

async function offline(page: Page) {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
}

/** The engine through the React fiber tree, parked on `window.__ihTool`
 *  (the technique oplog-undo-shapes.spec.ts and its siblings use). */
async function exposeEngine(page: Page) {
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

const engine = <T>(page: Page, body: string) =>
  page.evaluate(async (src) => {
    const t = (window as unknown as { __ihTool: unknown }).__ihTool;
    const r = await new Function("t", `return (async () => { ${src} })()`)(t);
    return (r instanceof Uint8Array ? Array.from(r) : r) as never;
  }, body) as Promise<T>;

const undoCount = (page: Page) => engine<number>(page, "return await t.undo_count();");
const layerHash = (page: Page) =>
  engine<number>(page, "const p = await t.active_layer_rgba(); let h = 0; for (let i = 0; i < p.length; i++) h = (h * 31 + p[i]) | 0; return h;");

async function openFixture(page: Page) {
  await offline(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURE);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => engine<number>(page, "return await t.width();")).toBe(DOC);
}

/** A real-mouse brush stroke across the image; resolves when it is an undo step. */
async function brushStroke(page: Page) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / DOC;
  const before = await undoCount(page);
  await page.mouse.move(box.x + 40 * s, box.y + 40 * s);
  await page.mouse.down();
  await page.mouse.move(box.x + 200 * s, box.y + 180 * s, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { message: "the stroke landed as an undo step" }).toBe(before + 1);
}

/** Keys go to the editor, not a focused field. */
async function key(page: Page, combo: string) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press(combo);
}

test("boots logged out (demo mode)", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  // The upload input exists only once React mounted the real surface; the
  // static boot shell in index.html has none.
  await expect(page.locator('input[type="file"]').first()).toBeAttached({ timeout: 30_000 });
  await expect(page.getByText("Could not find")).toHaveCount(0);
});

test("an imported image renders on the canvas", async ({ page }) => {
  await openFixture(page);
  // Polled, not read once. The canvas is the engine worker's
  // (`transferControlToOffscreen`, ADR-024), so this element takes the new size
  // only when the worker's next frame is presented: there are moments when
  // `t.width()` is already 276 and the element still says the default 300×150
  // (probed on master: 2 opens in 8). A loaded CI worker read one (12-05,
  // #576's shard 3: "Received: [300, 150]").
  await expect
    .poll(() => page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => [c.width, c.height]), {
      message: "the canvas element takes the document's size",
    })
    .toEqual([DOC, DOC]);
  const px = await engine<number[]>(page, "return await t.get_image_data();");
  expect(px.length).toBe(DOC * DOC * 4);
  expect(px.some((v, i) => i % 4 !== 3 && v > 0), "the composite is not blank").toBe(true);
});

test("a brush stroke changes the layer's pixels", async ({ page }) => {
  await openFixture(page);
  const before = await layerHash(page);
  await brushStroke(page);
  expect(await layerHash(page)).not.toBe(before);
});

test("undo removes the stroke and redo puts it back, byte for byte", async ({ page }) => {
  await openFixture(page);
  const clean = await layerHash(page);
  await brushStroke(page);
  const painted = await layerHash(page);
  const steps = await undoCount(page);
  await key(page, "Control+z");
  await expect.poll(() => undoCount(page)).toBe(steps - 1);
  await expect.poll(() => layerHash(page)).toBe(clean);
  await key(page, "Control+Shift+z");
  await expect.poll(() => undoCount(page)).toBe(steps);
  await expect.poll(() => layerHash(page)).toBe(painted);
});

test("Add layer adds a layer", async ({ page }) => {
  await openFixture(page);
  const count = () => engine<number>(page, "return await t.layer_count();");
  const before = await count();
  await openReviewSections(page, "Layers");
  await page.getByRole("button", { name: "Add layer" }).first().click();
  await expect.poll(count).toBe(before + 1);
});

test("Export downloads a PNG of the photo", async ({ page }) => {
  await openFixture(page);
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("PNG", { exact: true }).click();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    dialog.getByRole("button", { name: /^Download PNG/ }).click(),
  ]);
  const file = readFileSync((await dl.path())!);
  expect(file.subarray(1, 4).toString(), "the download is a PNG").toBe("PNG");
  // IHDR width/height, big-endian at bytes 16 and 20. The default export is
  // the photo without its artboard (exportImage.ts, "Photo only").
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([256, 256]);
});

test("a stroke survives save and reopen", async ({ page }) => {
  await openFixture(page);
  await brushStroke(page);
  const painted = await layerHash(page);
  const cursor = await engine<number>(page, "return await t.oplog_cursor();");
  expect(cursor).toBeGreaterThan(0);
  // Wait for the save to land (the persisted op-log manifest reaches this
  // cursor), not for a clock.
  const saved = () =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const req = indexedDB.open("image-horse-dexie");
          req.onerror = () => resolve(-1);
          req.onsuccess = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains("oplogManifests")) return resolve(-1);
            const all = db.transaction("oplogManifests").objectStore("oplogManifests").getAll();
            all.onsuccess = () => {
              const fresh = (all.result as { cursor: number; stale?: boolean }[]).filter((m) => !m.stale);
              resolve(fresh.length ? Math.max(...fresh.map((m) => m.cursor)) : -1);
            };
            all.onerror = () => resolve(-1);
          };
        }),
    );
  await expect.poll(saved, { message: "the op log is saved", timeout: 30_000 }).toBe(cursor);
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
  await expect.poll(() => layerHash(page), { message: "the reopened layer is the painted one" }).toBe(painted);
});

test("right-click opens the canvas menu, Escape closes it", async ({ page }) => {
  await openFixture(page);
  // The Brush's compact menu (canvasMenu/); canvas-context-menu*.spec.ts covers the rest.
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.4, { button: "right" });
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("button").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
});

test("a phone gets the grid without the engine", async ({ page }) => {
  await offline(page);
  const asked: string[] = [];
  page.on("request", (r) => {
    if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) asked.push(r.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Got it" }).click({ timeout: 30_000 });
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURE);
  await expect(page.getByRole("button", { name: /^View photo / })).toHaveCount(1, { timeout: 30_000 });
  expect(asked, "the engine is never requested below 600 px").toEqual([]);
});
