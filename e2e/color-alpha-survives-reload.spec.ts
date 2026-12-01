import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────
// A half-transparent text and a half-transparent arrow keep their opacity
// through a reload (op log v18, ADR-114).
//
// Until v18 the engine stored a text's color and a shape's stroke as RGB only,
// so the Opacity · Alt step on those rows was dropped on commit. The alpha is
// a `#[serde(skip)]` field, so a saved log carries it only in the appended
// TextColorAlpha / ShapeStrokeAlpha ops and the annotation blob's 16th
// element, and the archive only in the JSON's "a". Rust pins the bytes
// (tests/oplog_v18_color_alpha.rs); only a browser shows the panel's choice
// reaching the engine, the save and the Resume.
//
// The alphas are read back from the ENGINE before and after, so "the same
// pixels" is backed by "the same alpha", not by a canvas that looks alike.
// ─────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png"); // 256×256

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

async function waitForCanvas(page: Page): Promise<void> {
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(
      () =>
        page.evaluate(
          () => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0,
        ),
      { timeout: 30_000 },
    )
    .toBeGreaterThan(0);
  await page.waitForTimeout(1200);
}

async function importViaPicker(page: Page): Promise<void> {
  const input = page.locator('input[type="file"]');
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURE_PNG);
  await waitForCanvas(page);
}

async function pickTool(page: Page, group: string, subTool: string): Promise<void> {
  await page.getByRole("button", { name: group, exact: true }).first().click();
  await page.getByRole("button", { name: subTool, exact: true }).first().click();
  await page.waitForTimeout(400);
}

async function canvasPng(page: Page): Promise<string> {
  await page.waitForTimeout(600);
  return page.evaluate(
    () =>
      document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.toDataURL("image/png") ??
      "",
  );
}

/** Canvas-pixel → viewport-pixel, so drags land where the engine thinks. */
async function canvasToScreen(page: Page, cx: number, cy: number): Promise<{ x: number; y: number }> {
  return page.evaluate(
    ([px, py]) => {
      const c = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!;
      const r = c.getBoundingClientRect();
      return { x: r.left + (px / c.width) * r.width, y: r.top + (py / c.height) * r.height };
    },
    [cx, cy] as const,
  );
}

async function dragScreen(page: Page, a: { x: number; y: number }, b: { x: number; y: number }) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}

async function dragCanvas(page: Page, from: [number, number], to: [number, number]) {
  await dragScreen(page, await canvasToScreen(page, from[0], from[1]), await canvasToScreen(page, to[0], to[1]));
}

/** The engine, found through the React fiber tree (the recipe from
 *  shapes-ux.spec.ts). Re-install after a reload: the page is new. */
async function installEngineProbe(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __probeTool?: unknown };
    if (w.__probeTool) return;
    const root = document.querySelector("#root") as unknown as Record<string, unknown>;
    const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"));
    if (!key) throw new Error("no react container");
    const seen = new Set<unknown>();
    const isEngine = (v: unknown): boolean =>
      !!v &&
      typeof v === "object" &&
      typeof (v as Record<string, unknown>).get_shape_annotations === "function" &&
      typeof (v as Record<string, unknown>).undo_count === "function";
    const probe = (v: unknown, depth: number): unknown => {
      if (!v || typeof v !== "object" || depth > 6 || seen.has(v)) return null;
      seen.add(v);
      if (isEngine(v)) return v;
      const o = v as Record<string, unknown>;
      for (const k of ["current", "toolRef", "memoizedState", "memoizedProps", "next", "baseState"]) {
        if (k in o) {
          const r = probe(o[k], depth + 1);
          if (r) return r;
        }
      }
      return null;
    };
    const fibers = new Set<unknown>();
    const stack: unknown[] = [root[key]];
    while (stack.length) {
      const f = stack.pop() as Record<string, unknown> | null;
      if (!f || fibers.has(f)) continue;
      fibers.add(f);
      for (const slot of ["memoizedState", "memoizedProps"]) {
        let s = f[slot] as Record<string, unknown> | null;
        for (let i = 0; s && i < 64; i++) {
          const r = probe(s, 0);
          if (r) {
            w.__probeTool = r;
            return;
          }
          s = (s.next as Record<string, unknown> | null) ?? null;
        }
      }
      if (f.child) stack.push(f.child);
      if (f.sibling) stack.push(f.sibling);
    }
    throw new Error("engine not found in fiber tree");
  });
}

interface ItemJson {
  kind?: number;
  text?: string;
  a?: number;
}

/** The engine's own shapes and texts, read through the probe. */
async function engineItems(page: Page): Promise<{ shapes: ItemJson[]; texts: ItemJson[] }> {
  return page.evaluate(async () => {
    const tool = (
      window as unknown as {
        __probeTool: { get_shape_annotations(): Promise<string>; get_text_annotations(): Promise<string> };
      }
    ).__probeTool;
    return {
      shapes: JSON.parse(await tool.get_shape_annotations()) as ItemJson[],
      texts: JSON.parse(await tool.get_text_annotations()) as ItemJson[],
    };
  });
}

/** Set a color row's opacity the way a touch user does: click its
 *  "Opacity N%" readout to pin the opacity steps, then pick one. */
async function setRowOpacity(page: Page, row: string, pct: number): Promise<void> {
  await page.getByRole("button", { name: new RegExp(`^${row} opacity \\d+%`) }).first().click();
  await page.locator(`[aria-label^="Opacity ${pct}%"]`).first().click();
  await page.waitForTimeout(300);
}

async function reloadAndResume(page: Page): Promise<void> {
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/ });
  await expect(resume, "the welcome-back screen offers Resume").toBeVisible({ timeout: 30_000 });
  await resume.click();
  await waitForCanvas(page);
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
});

test("a 50% text and a 50% arrow are still 50% after a reload", async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto("/");
  await importViaPicker(page);
  await installEngineProbe(page);
  const untouched = await canvasPng(page);

  // ── the text: Text Color at 50%, typed, committed ──
  await pickTool(page, "Create", "Text");
  await setRowOpacity(page, "Text Color", 50);
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.15, box.y + box.height * 0.2);
  const textarea = page.locator("textarea").first();
  await expect(textarea, "the text input opened").toBeVisible({ timeout: 10_000 });
  await textarea.fill("HALF");
  await page.waitForTimeout(400);
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.85);
  await page.waitForTimeout(900);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1200);

  // ── the arrow: Stroke Color at 50%, drawn, committed ──
  await pickTool(page, "Create", "Arrows & Diagram Shapes");
  await setRowOpacity(page, "Stroke Color", 50);
  await dragCanvas(page, [30, 200], [220, 120]);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);

  await expect
    .poll(async () => {
      const { shapes, texts } = await engineItems(page);
      return [texts.map((t) => t.a), shapes.map((s) => s.a)];
    }, { message: "the engine holds both at 50% (alpha 128)" })
    .toEqual([[128], [128]]);

  const committed = await canvasPng(page);
  expect(committed, "they changed pixels").not.toBe(untouched);

  // Give the autosave time to write the archive and the op log.
  await page.waitForTimeout(10_000);
  await reloadAndResume(page);
  await installEngineProbe(page);

  const after = await engineItems(page);
  expect(after.texts.map((t) => [t.text, t.a]), "the text is still 50%").toEqual([["HALF", 128]]);
  expect(after.shapes.map((s) => [s.kind, s.a]), "the arrow is still 50%").toEqual([[4, 128]]);

  const resumed = await canvasPng(page);
  expect(resumed, "after Resume the canvas is PIXEL-IDENTICAL").toBe(committed);
  expect(errors, "no app console errors across commit and reload").toEqual([]);
});
