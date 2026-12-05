import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Perspective on VECTOR objects — the 2026-09-11 report, driven through the
// real UI: *"Perspective, skew, and distort only work with vector objects, it
// needs to work with vector objects like the square, circle, and text"*, and
// then *"only works with raster"*.
//
//   1. A square drawn with the Shapes tool is PICKABLE by the Perspective
//      tool, and picking it says so ("Warping Square").
//   2. Dragging a corner and pressing Apply stores a non-identity quad ON THAT
//      SHAPE — `shape_perspective_of` is the engine's own answer, so this
//      cannot pass on a warp that only repainted pixels.
//   3. The shape is still a shape: its bbox is untouched by the warp.
//   4. Esc takes the box AND its grid off the canvas.
//   5. Cancel does the same thing from the button.
//
// Runs against the PRODUCTION build in logged-out demo mode, driving the mouse
// through the rubber-band → overlay → commit chain a user actually hits,
// exactly like `shapes-ux.spec.ts`, whose harness helpers this borrows.
// ─────────────────────────────────────────────────────────────────────────────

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

async function importFixture(page: Page): Promise<void> {
  const fileInput = page.locator('input[type="file"]');
  await fileInput.waitFor({ state: "attached" });
  await fileInput.setInputFiles(FIXTURE_PNG);
  const canvas = page.locator("canvas.main-canvas");
  await canvas.waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            document.querySelector<HTMLCanvasElement>("canvas.main-canvas")
              ?.width ?? 0,
        ),
      { timeout: 30_000 },
    )
    .toBeGreaterThan(0);
  await page.waitForTimeout(1200);
}

async function pickTool(page: Page, group: string, subTool: string): Promise<void> {
  await page.getByRole("button", { name: group, exact: true }).first().click();
  await page.getByRole("button", { name: subTool, exact: true }).first().click();
  await page.waitForTimeout(400);
}

/** Drag from a→b in CSS px relative to the main canvas. */
async function dragOnCanvas(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
): Promise<void> {
  const box = await page.locator("canvas.main-canvas").boundingBox();
  if (!box) throw new Error("no canvas box");
  await page.mouse.move(box.x + from.x, box.y + from.y);
  await page.mouse.down();
  await page.mouse.move(box.x + (from.x + to.x) / 2, box.y + (from.y + to.y) / 2, {
    steps: 8,
  });
  await page.mouse.move(box.x + to.x, box.y + to.y, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
}

/**
 * Find the live engine by walking the React fiber tree (the app exposes no
 * global handle). Lifted verbatim from `shapes-ux.spec.ts`, which documents
 * the technique — worker-backed methods return Promises, so every reader
 * below awaits.
 */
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

/** The live shape list, straight out of the engine. */
async function engineShapes(page: Page): Promise<
  { id: number; kind: number; x0: number; y0: number; x1: number; y1: number }[]
> {
  await installEngineProbe(page);
  return page.evaluate(async () => {
    const t = (window as unknown as {
      __probeTool: { get_shape_annotations(): string | Promise<string> };
    }).__probeTool;
    return JSON.parse(await t.get_shape_annotations());
  });
}

/** The quad the engine currently holds for `id`, as 8 numbers. */
async function storedQuad(page: Page, id: number): Promise<number[]> {
  await installEngineProbe(page);
  return page.evaluate(async (shapeId) => {
    const t = (window as unknown as {
      __probeTool: {
        shape_perspective_of(id: number): ArrayLike<number> | Promise<ArrayLike<number>>;
      };
    }).__probeTool;
    return Array.from(await t.shape_perspective_of(shapeId));
  }, id);
}

const IDENTITY = [0, 0, 1, 0, 1, 1, 0, 1];

/** Keep the engine's flattened composite in the page, for a later diff. */
async function snapshotComposite(page: Page): Promise<void> {
  await installEngineProbe(page);
  await page.evaluate(async () => {
    const w = window as unknown as {
      __probeTool: { get_image_data(): Uint8Array | Promise<Uint8Array> };
      __compositeBefore?: Uint8Array;
    };
    w.__compositeBefore = Uint8Array.from(await w.__probeTool.get_image_data());
  });
}

/**
 * Pixels that differ from the snapshot OUTSIDE `box` (image px, grown by
 * `margin` for the stroke). Read in the page so 256 KB never crosses the wire.
 */
async function compositeChangesOutside(
  page: Page,
  box: { x0: number; y0: number; x1: number; y1: number },
  margin: number,
): Promise<number> {
  return page.evaluate(
    async ({ box, margin }) => {
      const w = window as unknown as {
        __probeTool: { get_image_data(): Uint8Array | Promise<Uint8Array> };
        __compositeBefore: Uint8Array;
      };
      // One RGBA pixel per 32-bit word, so a pixel compares in one test.
      const after = new Uint32Array(Uint8Array.from(await w.__probeTool.get_image_data()).buffer);
      const before = new Uint32Array(w.__compositeBefore.buffer);
      if (after.length !== before.length) return -1;
      const width = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width;
      const height = after.length / width;
      const inX = (x: number) => x >= Math.min(box.x0, box.x1) - margin && x <= Math.max(box.x0, box.x1) + margin;
      const inY = (y: number) => y >= Math.min(box.y0, box.y1) - margin && y <= Math.max(box.y0, box.y1) + margin;
      let changed = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const outside = !(inX(x) && inY(y));
          if (outside && after[y * width + x] !== before[y * width + x]) changed++;
        }
      }
      return changed;
    },
    { box, margin },
  );
}

test.describe("Perspective reaches the objects the app draws", () => {
  test("a square can be warped, and the box can be canceled", async ({ page }) => {
    await blockExternalNetwork(page);
    await page.goto("/");
    await importFixture(page);

    // ── draw a square ───────────────────────────────────────────────────────
    await pickTool(page, "Create", "Shapes");
    await dragOnCanvas(page, { x: 60, y: 60 }, { x: 180, y: 180 });
    // The rubber band is a PENDING shape until Enter places it — the status
    // bar says "Enter/Esc place / cancel". Without this the engine has no
    // annotation and there is nothing for Perspective to point at.
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    const shapes = await engineShapes(page);
    expect(shapes.length, "the square was drawn").toBeGreaterThan(0);
    const square = shapes[shapes.length - 1];
    const bboxBefore = [square.x0, square.y0, square.x1, square.y1];

    // ── point Perspective at it ─────────────────────────────────────────────
    await pickTool(page, "Edit", "Perspective");
    await expect(page.getByTestId("perspective-overlay")).toBeVisible();
    await expect(page.getByTestId("perspective-actions")).toBeVisible();

    expect(
      await storedQuad(page, square.id),
      "a freshly drawn square is unwarped",
    ).toEqual(IDENTITY);

    // Click the square's own box to target it — the canvas-side twin of
    // picking it out of Review → Reselect.
    const canvasBox = await page.locator("canvas.main-canvas").boundingBox();
    if (!canvasBox) throw new Error("no canvas box");
    const scale = canvasBox.width / (await page.evaluate(
      () => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width,
    ));
    const toScreen = (x: number, y: number) => ({
      x: canvasBox.x + x * scale,
      y: canvasBox.y + y * scale,
    });
    const centre = toScreen(
      (square.x0 + square.x1) / 2,
      (square.y0 + square.y1) / 2,
    );
    await page.mouse.click(centre.x, centre.y);
    await page.waitForTimeout(300);
    // The panel names what is about to be transformed. "Square", not "pixels",
    // is the entire report in one word.
    await expect(page.getByText(/Warping\s*Square/i)).toBeVisible();

    // ── drag the top-left corner inward and Apply ───────────────────────────
    const tl = toScreen(Math.min(square.x0, square.x1), Math.min(square.y0, square.y1));
    await page.mouse.move(tl.x, tl.y);
    await page.mouse.down();
    await page.mouse.move(tl.x + 40 * scale, tl.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
    await page.waitForTimeout(500);

    const quad = await storedQuad(page, square.id);
    expect(quad.length, "the engine answered for this shape").toBe(8);
    expect(quad, "the warp is stored ON THE SHAPE, not baked into pixels").not.toEqual(
      IDENTITY,
    );

    // ── it is still a shape ─────────────────────────────────────────────────
    const after = (await engineShapes(page)).find((s) => s.id === square.id)!;
    expect(
      [after.x0, after.y0, after.x1, after.y1],
      "warping an object must not move its geometry",
    ).toEqual(bboxBefore);

    // ── Esc takes the box away ──────────────────────────────────────────────
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await expect(page.getByTestId("perspective-overlay")).toHaveCount(0);
    await expect(page.getByTestId("perspective-actions")).toHaveCount(0);

    // ── and the panel can put it back, so Cancel is not a trap ──────────────
    await page.getByRole("button", { name: /Place box/i }).click();
    await page.waitForTimeout(300);
    await expect(page.getByTestId("perspective-overlay")).toBeVisible();

    // ── Cancel does what Esc does ───────────────────────────────────────────
    await page.getByTestId("perspective-actions").getByRole("button", { name: /Cancel/ }).click();
    await page.waitForTimeout(300);
    await expect(page.getByTestId("perspective-overlay")).toHaveCount(0);
  });

  // #366: with Perspective open, picking an object from Review → Reselect
  // used to hand it to the Shapes editor and leave Perspective with no
  // target, so Apply fell through to the destructive pixel warp. The pick
  // must POINT PERSPECTIVE AT THE OBJECT instead, and the warp must land on
  // the shape's vectors, not its pixels.
  test("picking a shape from Review's list keeps Perspective and warps its vectors", async ({
    page,
  }) => {
    await blockExternalNetwork(page);
    await page.goto("/");
    await importFixture(page);

    await pickTool(page, "Create", "Shapes");
    await dragOnCanvas(page, { x: 60, y: 60 }, { x: 180, y: 180 });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(400);
    const shapes = await engineShapes(page);
    expect(shapes.length, "the square was drawn").toBeGreaterThan(0);
    const square = shapes[shapes.length - 1];
    const bboxBefore = [square.x0, square.y0, square.x1, square.y1];

    await pickTool(page, "Edit", "Perspective");
    await expect(page.getByTestId("perspective-overlay")).toBeVisible();
    // Nothing is targeted yet: the box is the pixel box.
    await expect(page.getByText(/Warping\s*Square/i)).toHaveCount(0);
    await snapshotComposite(page);

    // ── pick the square from Review's list, not from the canvas ────────────
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
    const row = page.getByTitle("Reselect Square #1", { exact: true });
    await expect(row, "the Reselect list shows the square").toBeVisible();
    await row.click();
    await page.waitForTimeout(300);

    // Still Perspective, and it now names the square as its target.
    await expect(page.getByTestId("perspective-overlay")).toBeVisible();
    await expect(page.getByTestId("perspective-actions")).toBeVisible();
    await expect(page.getByText(/Warping\s*Square/i)).toBeVisible();

    // ── drag the target's top-left corner inward and Apply ──────────────────
    const canvasBox = await page.locator("canvas.main-canvas").boundingBox();
    if (!canvasBox) throw new Error("no canvas box");
    const scale = canvasBox.width / (await page.evaluate(
      () => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width,
    ));
    const tl = {
      x: canvasBox.x + Math.min(square.x0, square.x1) * scale,
      y: canvasBox.y + Math.min(square.y0, square.y1) * scale,
    };
    await page.mouse.move(tl.x, tl.y);
    await page.mouse.down();
    await page.mouse.move(tl.x + 40 * scale, tl.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
    await page.waitForTimeout(500);

    // The warp is stored ON THE SHAPE: its corner points moved off identity…
    const quad = await storedQuad(page, square.id);
    expect(quad.length, "the engine answered for this shape").toBe(8);
    expect(quad, "the shape's corner points carry the warp").not.toEqual(IDENTITY);
    // …its geometry is untouched…
    const after = (await engineShapes(page)).find((s) => s.id === square.id)!;
    expect([after.x0, after.y0, after.x1, after.y1], "still the same shape").toEqual(
      bboxBefore,
    );
    // …and no raster pixel outside the shape changed (a pixel warp would).
    expect(
      await compositeChangesOutside(page, square, 8),
      "the raster composite outside the shape is unchanged",
    ).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LAYER scope (12-02-2026): with nothing picked, the box is the whole active
// layer — its pixels AND its text and shapes — and Apply warps all of them as
// ONE undo step, the text and shapes keeping their own quads (still editable,
// never rasterised). Run once per drag rule: Perspective, Distort and Skew
// share the quad, not the gesture, so each gets its own drag.
// ─────────────────────────────────────────────────────────────────────────────

/** Call one engine method in the page and hand back its (awaited) answer. */
async function engine<T>(page: Page, method: string, ...args: unknown[]): Promise<T> {
  await installEngineProbe(page);
  return page.evaluate(
    async ({ method, args }) => {
      const t = (window as unknown as { __probeTool: Record<string, (...a: unknown[]) => unknown> })
        .__probeTool;
      const v = await t[method](...args);
      return (ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v) as never;
    },
    { method, args },
  );
}

/** The photo with a text on it (added straight to the engine) and a square
 *  drawn through the Shapes tool — the draw is what syncs the panel, so the
 *  text goes in first. */
async function layerWithTextAndSquare(page: Page) {
  await blockExternalNetwork(page);
  await page.goto("/");
  await importFixture(page);
  const textId = await engine<number>(
    page, "add_text_annotation",
    "Hello", 28, 20, 20, 20, false, 30, 30, 0, 0, 0, 0, 0, 0, 0, 0, 0, "",
  );
  await engine(page, "recomposite");
  await pickTool(page, "Create", "Shapes");
  await dragOnCanvas(page, { x: 120, y: 120 }, { x: 200, y: 200 });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const shapes = await engineShapes(page);
  const square = shapes[shapes.length - 1];
  return { textId, square };
}

const textQuad = (page: Page, id: number) => engine<number[]>(page, "text_perspective_of", id);
const isIdentity = (q: number[]) => q.every((v) => v === 0) || q.every((v, i) => Math.abs(v - IDENTITY[i]) < 1e-6);

for (const mode of ["Perspective", "Distort", "Skew"] as const) {
  test(`${mode}: the whole layer — pixels, text and a square — warps as one step and stays editable`, async ({
    page,
  }) => {
    const { textId, square } = await layerWithTextAndSquare(page);

    await pickTool(page, "Edit", mode);
    await expect(page.getByTestId("perspective-overlay")).toBeVisible();
    // No pick: the target is the LAYER, and the panel says the vectors survive.
    await expect(page.getByText(/Warping layer/i)).toBeVisible();
    await expect(page.getByText(/text & shapes stay editable/i)).toBeVisible();

    await snapshotComposite(page);
    const undoBefore = await engine<number>(page, "undo_count");

    // The box sits on the layer frame — here the whole 256×256 photo — so its
    // top-left corner is the canvas's. Pull it in along the top edge.
    const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
    const scale = canvasBox.width / 256;
    const tl = { x: canvasBox.x + 1, y: canvasBox.y + 1 };
    await page.mouse.move(tl.x, tl.y);
    await page.mouse.down();
    await page.mouse.move(tl.x + 50 * scale, tl.y + (mode === "Distort" ? 20 * scale : 0), { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);
    await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
    await page.waitForTimeout(600);

    // Every part moved: the pixels…
    expect(
      await compositeChangesOutside(page, { x0: 0, y0: 0, x1: 0, y1: 0 }, 0),
      "the photo's pixels were warped",
    ).toBeGreaterThan(0);
    // …the square, as a quad stored ON the shape (its geometry untouched)…
    expect(isIdentity(await storedQuad(page, square.id)), "the square carries the warp").toBe(false);
    const after = (await engineShapes(page)).find((s) => s.id === square.id)!;
    expect([after.x0, after.y0, after.x1, after.y1]).toEqual([square.x0, square.y0, square.x1, square.y1]);
    // …and the text, which is still the same editable words.
    expect(isIdentity(await textQuad(page, textId)), "the text carries the warp").toBe(false);
    const texts = JSON.parse(await engine<string>(page, "get_text_annotations")) as { id: number; text: string }[];
    expect(texts.find((t) => t.id === textId)?.text).toBe("Hello");

    // ONE step: a single undo puts all three back.
    expect(await engine<number>(page, "undo_count")).toBe(undoBefore + 1);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("Control+z");
    await page.waitForTimeout(600);
    expect(isIdentity(await storedQuad(page, square.id)), "undo restores the square").toBe(true);
    expect(isIdentity(await textQuad(page, textId)), "the same undo restores the text").toBe(true);
    expect(
      await compositeChangesOutside(page, { x0: 0, y0: 0, x1: 0, y1: 0 }, 0),
      "and the pixels",
    ).toBe(0);
  });
}

test("Object scope never falls back to the pixels: no pick, no box, no Apply", async ({ page }) => {
  const { square } = await layerWithTextAndSquare(page);
  await pickTool(page, "Edit", "Perspective");
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();

  await page.getByRole("radio", { name: "Object", exact: true }).click();
  await page.waitForTimeout(300);
  // The box is gone and the objects are offered instead; nothing to apply.
  await expect(page.getByTestId("perspective-overlay")).toHaveCount(0);
  await expect(page.getByText(/Pick an object on this layer/i)).toBeVisible();
  await expect(page.getByTestId("perspective-pick").first()).toBeVisible();

  // Picking the square brings the box back around IT.
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  const scale = canvasBox.width / 256;
  await page.mouse.click(
    canvasBox.x + ((square.x0 + square.x1) / 2) * scale,
    canvasBox.y + ((square.y0 + square.y1) / 2) * scale,
  );
  await page.waitForTimeout(300);
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();
  await expect(page.getByText(/Warping\s*Square/i)).toBeVisible();
});

test("a hidden layer is not transformed", async ({ page }) => {
  await layerWithTextAndSquare(page);
  await page.getByRole("button", { name: "Review", exact: true }).first().click();
  await page.getByRole("button", { name: /^Hide / }).first().click();
  await page.waitForTimeout(300);
  await pickTool(page, "Edit", "Perspective");
  await expect(page.getByText(/The layer is hidden/i).first()).toBeVisible();
  // Apply is off in both places, and the canvas one says why (its title is
  // its name).
  await expect(
    page.getByTestId("perspective-actions").getByRole("button", { name: "The layer is hidden" }),
  ).toBeDisabled();
  await expect(page.getByRole("button", { name: "Apply", exact: true }).first()).toBeDisabled();
});

test("the picked object stays picked across Perspective → Distort → Skew", async ({ page }) => {
  const { square } = await layerWithTextAndSquare(page);
  await pickTool(page, "Edit", "Perspective");
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  const scale = canvasBox.width / 256;
  await page.mouse.click(
    canvasBox.x + ((square.x0 + square.x1) / 2) * scale,
    canvasBox.y + ((square.y0 + square.y1) / 2) * scale,
  );
  await page.waitForTimeout(300);
  await expect(page.getByText(/Warping\s*Square/i)).toBeVisible();
  for (const mode of ["Distort", "Skew"]) {
    await pickTool(page, "Edit", mode);
    await expect(page.getByTestId("perspective-overlay"), `${mode} keeps the box`).toBeVisible();
    await expect(page.getByText(/Warping\s*Square/i), `${mode} keeps the square`).toBeVisible();
  }
});

test("a layer warp survives a reload, and undo after the reload takes it back", async ({ page }) => {
  const { textId, square } = await layerWithTextAndSquare(page);
  await pickTool(page, "Edit", "Distort");
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  const scale = canvasBox.width / 256;
  await page.mouse.move(canvasBox.x + 1, canvasBox.y + 1);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 40 * scale, canvasBox.y + 25 * scale, { steps: 10 });
  await page.mouse.up();
  await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
  await page.waitForTimeout(600);
  const shapeQuad = await storedQuad(page, square.id);
  const wordsQuad = await textQuad(page, textId);
  expect(isIdentity(shapeQuad) || isIdentity(wordsQuad)).toBe(false);

  // Give the autosave time to write the archive and the op log, then resume.
  await page.waitForTimeout(10_000);
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/ });
  await expect(resume).toBeVisible({ timeout: 30_000 });
  await resume.click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  // The app drops an undo until the resumed photo stops loading (isPhotoSwitching).
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(1500);

  // Same objects, same quads — the warp came back as quads, not as pixels.
  const close = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
  expect(close(await storedQuad(page, square.id), shapeQuad), "the square's warp").toBe(true);
  expect(close(await textQuad(page, textId), wordsQuad), "the text's warp").toBe(true);
  const texts = JSON.parse(await engine<string>(page, "get_text_annotations")) as { id: number; text: string }[];
  expect(texts.find((t) => t.id === textId)?.text, "still editable words").toBe("Hello");

  // And the one step is still one step after the reload.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(800);
  expect(isIdentity(await storedQuad(page, square.id)), "undo after reload: the square").toBe(true);
  expect(isIdentity(await textQuad(page, textId)), "undo after reload: the text").toBe(true);
});

test("a text-only layer warps its words and leaves the photo below alone", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  await importFixture(page);
  // A new, empty layer on top — it becomes the active one.
  await page.getByRole("button", { name: "Review", exact: true }).first().click();
  await page.getByRole("button", { name: "Add layer" }).first().click();
  await page.waitForTimeout(500);
  const textId = await engine<number>(
    page, "add_text_annotation",
    "Hello", 28, 20, 20, 20, false, 60, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, "",
  );
  await engine(page, "recomposite");
  expect(await engine<number[]>(page, "active_layer_content_bounds"), "the layer has no pixels").toEqual([]);

  await pickTool(page, "Edit", "Skew");
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();
  // Words only, so the status says the layer itself stays editable.
  await expect(page.getByText(/Warping layer.*stays editable/i).first()).toBeVisible();

  // The box hugs the text, not the document: drag its top-left corner.
  const t = (JSON.parse(await engine<string>(page, "get_text_annotations")) as {
    id: number; x: number; y: number; tile_offset_x: number; tile_offset_y: number; tile_w: number; tile_h: number;
  }[]).find((a) => a.id === textId)!;
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  const scale = canvasBox.width / 256;
  const tl = {
    x: canvasBox.x + (t.x + t.tile_offset_x) * scale,
    y: canvasBox.y + (t.y + t.tile_offset_y) * scale,
  };
  await snapshotComposite(page);
  await page.mouse.move(tl.x, tl.y);
  await page.mouse.down();
  await page.mouse.move(tl.x + 30 * scale, tl.y, { steps: 10 });
  await page.mouse.up();
  await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
  await page.waitForTimeout(600);

  expect(isIdentity(await textQuad(page, textId)), "the text carries the warp").toBe(false);
  // Nothing outside the text's own neighbourhood moved: the photo layer was
  // not touched, and nothing was flattened.
  const box = { x0: t.x + t.tile_offset_x, y0: t.y + t.tile_offset_y, x1: t.x + t.tile_offset_x + t.tile_w, y1: t.y + t.tile_offset_y + t.tile_h };
  expect(await compositeChangesOutside(page, box, 40), "the photo below is untouched").toBe(0);
  expect(await engine<number[]>(page, "active_layer_content_bounds"), "still no pixels on the layer").toEqual([]);
});

test("a photo-only layer is a plain pixel warp, said as such", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  await importFixture(page);
  await pickTool(page, "Edit", "Perspective");
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();
  await expect(page.getByText(/Warping layer/i).first()).toBeVisible();
  await snapshotComposite(page);
  const before = await engine<number>(page, "undo_count");
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.move(canvasBox.x + 1, canvasBox.y + 1);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 50, canvasBox.y + 1, { steps: 10 });
  await page.mouse.up();
  await page.getByTestId("perspective-actions").getByRole("button", { name: /Apply/ }).click();
  await page.waitForTimeout(600);
  expect(await compositeChangesOutside(page, { x0: 0, y0: 0, x1: 0, y1: 0 }, 0)).toBeGreaterThan(0);
  expect(await engine<number>(page, "undo_count")).toBe(before + 1);
});

test("right-click: Transform Layer from More actions, Transform object on a shape", async ({ page }) => {
  const { square } = await layerWithTextAndSquare(page);
  const canvasBox = (await page.locator("canvas.main-canvas").boundingBox())!;
  const scale = canvasBox.width / 256;
  const menu = page.getByRole("dialog");
  const empty = { x: canvasBox.x + 20 * scale, y: canvasBox.y + 230 * scale };

  // From another tool: More actions › Transform Layer puts the box on the layer.
  await page.mouse.click(empty.x, empty.y, { button: "right" });
  await menu.getByRole("button", { name: "More actions" }).click();
  await menu.getByRole("button", { name: "Transform Layer", exact: true }).click();
  await page.waitForTimeout(400);
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();
  await expect(page.getByText(/Warping layer/i).first()).toBeVisible();

  // Back in Shapes: right-click the square, pick Transform object.
  await pickTool(page, "Create", "Shapes");
  await page.mouse.click(
    canvasBox.x + ((square.x0 + square.x1) / 2) * scale,
    canvasBox.y + ((square.y0 + square.y1) / 2) * scale,
    { button: "right" },
  );
  await menu.getByRole("group", { name: "Shape" }).getByRole("button", { name: "Transform object" }).click();
  await page.waitForTimeout(400);
  await expect(page.getByTestId("perspective-overlay")).toBeVisible();
  await expect(page.getByText(/Warping\s*Square/i)).toBeVisible();

  // Inside the tool the panel's own action is the one entry — not two.
  await page.mouse.click(empty.x, empty.y, { button: "right" });
  await menu.getByRole("button", { name: "More actions" }).click();
  await expect(menu.getByRole("button", { name: /^Transform layer$/i })).toHaveCount(1);
  await menu.getByRole("button", { name: /^Transform layer$/i }).click();
  await page.waitForTimeout(400);
  await expect(page.getByText(/Warping layer/i).first()).toBeVisible();
});
