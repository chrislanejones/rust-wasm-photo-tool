import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe, stillScreenPoints } from "./annotation-benchmark-harness";

// Drawing and editing by voice (docs/19 Day 3), on the real engine. As in
// voice-command.spec.ts only the recognizer is a stub: words go in through the
// real Alt+M, matcher and canvas runner, and the shapes are read back from the
// engine itself.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");

interface EngineShape {
  id: number; kind: number; x0: number; y0: number; x1: number; y1: number;
  r: number; g: number; b: number; fill_r: number; fill_g: number; fill_b: number; stroke_width: number; rotation: number;
}
interface EngineText { id: number; text: string; x: number; y: number; tile_w: number; font_size: number; r: number; g: number; b: number }

async function open(page: Page, language?: "es" | "fr") {
  if (language) await page.addInitScript((l) => localStorage.setItem("image-horse-prefs", JSON.stringify({ language: l })), language);
  await page.addInitScript(() => {
    localStorage.setItem("image-horse-voice-online-note", "1");
    localStorage.setItem("image-horse-voice-tip-seen", "1");
    class StubRecognition {
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        this.onstart?.();
        // Said once: the session that listens for a "yes" hears nothing, and
        // doesn't take the same words again for a no.
        const w = window as unknown as { __say?: string };
        const words = w.__say;
        w.__say = undefined;
        if (words === undefined) return;
        setTimeout(() => {
          this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: words }], { isFinal: true })] });
          this.onend?.();
        }, 50);
      }
      stop() {}
      abort() {
        this.onend?.();
      }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = StubRecognition;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(PHOTO);
  // Set once the engine holds the photo: its 1200 plus the default artboard's 20.
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe("1220");
  await installAnnotationProbe(page);
}

const bubble = (page: Page) => page.getByTestId("voice-bubble");

/** Say it, and wait for the bubble to answer. */
async function speak(page: Page, words: string, shown: string | RegExp) {
  await page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words);
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText(shown);
}

const shapes = (page: Page) =>
  page.evaluate(async () => JSON.parse(await window.__annotationTool.get_shape_annotations())) as Promise<EngineShape[]>;
const texts = (page: Page) =>
  page.evaluate(async () => JSON.parse(await window.__annotationTool.get_text_annotations())) as Promise<EngineText[]>;
const undoCount = (page: Page) => page.evaluate(async () => Number(await window.__annotationTool.undo_count()));
const width = (s: EngineShape) => Math.abs(s.x1 - s.x0);
const midX = (s: EngineShape) => (s.x0 + s.x1) / 2;
const midY = (s: EngineShape) => (s.y0 + s.y1) / 2;

test("draw a circle, then recolor, resize, place and delete it, each one undo step", async ({ page }, info) => {
  await open(page);
  const start = await undoCount(page);
  const [photoW, photoH] = await page.evaluate(async () => [
    Number(await window.__annotationTool.width()), Number(await window.__annotationTool.height()),
  ]);

  await speak(page, "draw a red circle in the top left", /draw/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  const drawn = (await shapes(page))[0]!;
  expect(midX(drawn)).toBeLessThan(photoW / 2);
  expect(midY(drawn)).toBeLessThan(photoH / 2);
  await expect.poll(() => undoCount(page)).toBe(start + 1);

  // "It" is what was just drawn.
  await speak(page, "make it blue", /blue/i);
  await expect.poll(async () => (await shapes(page))[0]!.fill_b).toBeGreaterThan(drawn.fill_b);
  await expect.poll(() => undoCount(page)).toBe(start + 2);

  await speak(page, "make it bigger", /bigger/i);
  await expect.poll(async () => width((await shapes(page))[0]!)).toBeGreaterThan(width(drawn));
  await expect.poll(() => undoCount(page)).toBe(start + 3);

  await speak(page, "put it in the bottom right", /bottom right/i);
  await expect.poll(async () => midX((await shapes(page))[0]!)).toBeGreaterThan(photoW / 2);
  expect(midY((await shapes(page))[0]!)).toBeGreaterThan(photoH / 2);
  await expect.poll(() => undoCount(page)).toBe(start + 4);
  await page.screenshot({ path: info.outputPath("drawn.png") });

  await speak(page, "delete the circle", /delete/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(0);

  // Five commands, five undos: back to the untouched photo.
  await speak(page, "undo", /undo/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  for (let left = 3; left >= 0; left--) {
    await expect(bubble(page)).toBeHidden({ timeout: 5000 });
    await page.locator("body").press("Control+z");
    await expect.poll(() => undoCount(page)).toBe(start + left);
  }
  expect(await shapes(page)).toHaveLength(0);
});

test("write words, then edit them; two circles is a question, not a guess", async ({ page }, info) => {
  await open(page);
  await speak(page, "write Hello from the Barn", /write/i);
  await expect.poll(async () => (await texts(page)).map((t) => t.text)).toEqual(["Hello from the Barn"]);
  const [before] = await texts(page);
  await speak(page, "make it bigger", /bigger/i);
  await expect.poll(async () => (await texts(page))[0]!.font_size).toBeGreaterThan(before!.font_size);

  // Edits with nothing to act on, and edits that name two things, say so.
  await speak(page, "delete the circle", /no circle/i);
  await speak(page, "draw a small circle in the top left", /draw/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  await speak(page, "draw a small circle in the top right", /draw/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(2);
  await speak(page, "draw an arrow pointing right", /arrow/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(3);
  const steps = await undoCount(page);
  await speak(page, "delete the circle", /more than one circle/i);
  expect(await shapes(page)).toHaveLength(3);
  await expect.poll(() => undoCount(page)).toBe(steps);
  await page.screenshot({ path: info.outputPath("written.png") });
});

const layers = (page: Page) =>
  page.evaluate(async () => JSON.parse(await window.__annotationTool.get_layers())) as Promise<
    { id: number; visible: boolean; opacity: number; active: boolean; kind: string }[]
  >;
/** The active layer's mean red, green and blue. */
const mean = (page: Page) =>
  page.evaluate(async () => {
    const px = await window.__annotationTool.active_layer_rgba();
    const sum = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      n++;
      for (let c = 0; c < 3; c++) sum[c] += px[i + c]!;
    }
    return sum.map((v) => v / n) as [number, number, number];
  });

test("Day 4: adjust the photo, one undo step each, with the Adjustments panel open or not", async ({ page }) => {
  await open(page);
  const start = await undoCount(page);
  const total = (m: number[]) => m[0]! + m[1]! + m[2]!;
  const plain = await mean(page);

  await speak(page, "make it brighter", /brightness up/i);
  await expect.poll(async () => total(await mean(page))).toBeGreaterThan(total(plain) + 5);
  await expect.poll(() => undoCount(page)).toBe(start + 1);
  const once = await mean(page);

  // The open panel keeps its own copy of the photo: a second "brighter" must
  // build on the first, not on that copy.
  await speak(page, "adjustments", /adjustments/i);
  await expect(page.getByRole("slider", { name: "Brightness" })).toBeVisible();
  await speak(page, "make it brighter", /brightness up/i);
  await expect.poll(async () => total(await mean(page))).toBeGreaterThan(total(once) + 5);
  await expect.poll(() => undoCount(page)).toBe(start + 2);

  await speak(page, "make it black and white", /black and white/i);
  await expect.poll(async () => { const [r, g, b] = await mean(page); return Math.max(r, g, b) - Math.min(r, g, b); }).toBeLessThan(1);
  await speak(page, "vivid look", /vivid look/i);
  await expect.poll(() => undoCount(page)).toBe(start + 4);

  for (let left = 3; left >= 0; left--) {
    await expect(bubble(page)).toBeHidden({ timeout: 5000 });
    await page.locator("body").press("Control+z");
    await expect.poll(() => undoCount(page)).toBe(start + left);
  }
  expect((await mean(page)).map(Math.round)).toEqual(plain.map(Math.round));
});

test("Day 4: several in one breath, outlines, order, turning and everything at once", async ({ page }, info) => {
  await open(page);
  await speak(page, "draw a circle and make it blue and give it a red outline", /outline/i);
  await expect.poll(async () => (await shapes(page))[0]?.stroke_width ?? 0).toBeGreaterThan(0);
  const [circle] = await shapes(page);
  expect(circle!.fill_b).toBeGreaterThan(circle!.fill_r);
  expect(circle!.r).toBeGreaterThan(circle!.b);

  await speak(page, "draw a big square and tilt it 30 degrees and send it to the back", /send it to the back/i);
  await expect.poll(async () => (await shapes(page)).map((s) => s.kind)).toEqual([0, 1]);
  expect((await shapes(page))[0]!.rotation).toBeCloseTo(30);
  await page.screenshot({ path: info.outputPath("chained.png") });

  const steps = await undoCount(page);
  await speak(page, "make everything green", /everything green/i);
  await expect.poll(async () => (await shapes(page)).every((s) => s.fill_g > s.fill_r && s.fill_g > s.fill_b)).toBe(true);
  await expect.poll(() => undoCount(page)).toBe(steps + 1);

  // A sweep asks; Esc is a no, Enter a yes.
  await speak(page, "delete everything", /say yes/i);
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toBeHidden();
  expect(await shapes(page)).toHaveLength(2);
  await speak(page, "delete everything", /say yes/i);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await shapes(page)).length).toBe(0);
  await expect.poll(() => undoCount(page)).toBe(steps + 2);
});

test("Day 4: layers by voice", async ({ page }) => {
  await open(page);
  const before = await layers(page);
  await speak(page, "add a layer", /add a layer/i);
  await expect.poll(async () => (await layers(page)).length).toBe(before.length + 1);
  await speak(page, "set the layer opacity to fifty percent", /opacity 50/i);
  await expect.poll(async () => (await layers(page)).find((l) => l.active)!.opacity).toBeCloseTo(0.5);
  await speak(page, "hide this layer", /hide layer/i);
  await expect.poll(async () => (await layers(page)).find((l) => l.active)!.visible).toBe(false);
  await speak(page, "select the layer below", /layer below/i);
  await expect.poll(async () => (await layers(page)).find((l) => l.active)!.id).toBe(before.find((l) => l.active)!.id);
  await speak(page, "select the layer above and show it", /didn't match/i);
  await speak(page, "select the layer above and delete this layer", /say yes/i);
  expect(await layers(page)).toHaveLength(before.length + 1);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await layers(page)).length).toBe(before.length);
});

// Spanish and French (ADR-126): the same edits, said in the language of the interface.
for (const [language, words] of Object.entries({
  es: {
    two: "dibuja un círculo y hazlo azul", twoShown: /dibuja un círculo/i,
    brighter: "aumenta el brillo en veinte", brighterShown: /brillo/i,
    all: "borrar todo", ask: /di sí/i, again: "otra vez", never: /no se repite/i,
    help: "ayuda", heading: "Qué puedes decir",
  },
  fr: {
    two: "dessine un cercle et mets-le en bleu", twoShown: /dessine un cercle/i,
    brighter: "augmente la luminosité de vingt", brighterShown: /luminosité/i,
    all: "tout supprimer", ask: /dites oui/i, again: "encore", never: /n'est pas répété/i,
    help: "aide", heading: "Ce que vous pouvez dire",
  },
} as const)) {
  test(`${language}: draws, adjusts, asks before a delete, and still hears English`, async ({ page }, info) => {
    await open(page, language as "es" | "fr");
    const start = await undoCount(page);

    await speak(page, words.two, words.twoShown);
    // Blue, because a new shape is red until told otherwise.
    const blue = async () => { const [s] = await shapes(page); return s ? s.fill_b > s.fill_r : null; };
    await expect.poll(blue).toBe(true);
    await expect.poll(() => undoCount(page)).toBe(start + 2);
    // Two steps, undone in order: the color first, then the circle.
    const undo = async (left: number) => {
      await expect(bubble(page)).toBeHidden({ timeout: 5000 });
      await page.locator("body").press("Control+z");
      await expect.poll(() => undoCount(page)).toBe(start + left);
    };
    await undo(1);
    await expect.poll(blue).toBe(false);
    await undo(0);
    await expect.poll(async () => (await shapes(page)).length).toBe(0);

    const plain = await mean(page);
    await speak(page, words.brighter, words.brighterShown);
    await expect.poll(async () => (await mean(page))[0]).toBeGreaterThan(plain[0] + 2);
    await expect.poll(() => undoCount(page)).toBe(start + 1);

    await speak(page, "draw a circle", words.twoShown);
    await expect.poll(async () => (await shapes(page)).length).toBe(1);

    await speak(page, words.all, words.ask);
    await page.keyboard.press("Escape");
    await expect(bubble(page)).toBeHidden();
    expect(await shapes(page)).toHaveLength(1);
    await speak(page, words.all, words.ask);
    await page.screenshot({ path: info.outputPath(`${language}-ask.png`) });
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await shapes(page)).length).toBe(0);
    await speak(page, words.again, words.never);

    await page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words.help);
    await page.locator("body").press("Alt+m");
    await expect(page.getByRole("dialog", { name: words.heading })).toBeVisible();
    await expect(page.getByTestId("voice-language-beta")).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${language}-help.png`) });
  });
}

/** Drag across the photo with the lit tool, and leave what it made open. */
async function drag(page: Page) {
  const [a, b] = await stillScreenPoints(page, [{ x: 200, y: 200 }, { x: 400, y: 350 }]);
  await page.mouse.move(a!.x, a!.y);
  await page.mouse.down();
  await page.mouse.move(b!.x, b!.y, { steps: 6 });
  await page.mouse.up();
}
const listen = async (page: Page) => {
  await page.keyboard.press("Alt+m");
  await expect(bubble(page)).toContainText("Listening");
};
const drawing = (page: Page) => page.locator("svg[data-draw-overlay]");
async function drawShape(page: Page) {
  await page.evaluate(() => { location.hash = "#/create/shapes"; });
  await expect(page.getByText("Corner Radius")).toBeVisible();
  await drag(page);
  await expect(drawing(page)).toBeVisible();
}

test("Esc closes the bubble and keeps the shape being drawn; a second Esc drops it", async ({ page }) => {
  await open(page);
  const start = await undoCount(page);
  await drawShape(page);
  await listen(page);
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveCount(0);
  await expect(drawing(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawing(page)).toHaveCount(0);
  expect(await shapes(page)).toHaveLength(0);
  expect(await undoCount(page)).toBe(start);
});

test("with no bubble open, one Esc drops the shape being drawn", async ({ page }) => {
  await open(page);
  await drawShape(page);
  await page.keyboard.press("Escape");
  await expect(drawing(page)).toHaveCount(0);
  expect(await shapes(page)).toHaveLength(0);
});

test("Esc closes the bubble and keeps a pixel selection", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { location.hash = "#/select/rectangle"; });
  await expect(page.getByRole("button", { name: "Rectangle", exact: true }).first()).toBeVisible();
  const selected = () =>
    page.evaluate(async () => Boolean(await (window.__annotationTool as unknown as { has_selection(): Promise<boolean> }).has_selection()));
  await drag(page);
  await expect.poll(selected).toBe(true);
  await listen(page);
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveCount(0);
  expect(await selected()).toBe(true);
});

const fileSize = (page: Page) =>
  page.evaluate(async () => Array.from((await window.__annotationTool.export_bounds()) as Uint32Array).slice(2)) as Promise<number[]>;

test("Day 5: crop and resize the photo, each one undo step, whatever border the canvas has", async ({ page }, info) => {
  await open(page);
  const start = await undoCount(page);
  expect(await fileSize(page)).toEqual([1200, 800]);

  await speak(page, "resize to 600 wide", "Resize to 600 wide");
  await expect.poll(() => fileSize(page)).toEqual([600, 400]);
  await expect.poll(() => undoCount(page)).toBe(start + 1);
  await speak(page, "undo", "Undo");
  await expect.poll(() => fileSize(page)).toEqual([1200, 800]);

  // Both in one breath: the resize measures the photo the crop left.
  await speak(page, "crop to a square and resize to 400 wide", "Crop to a square, then resize to 400 wide");
  await expect.poll(() => fileSize(page)).toEqual([400, 400]);
  await expect.poll(() => undoCount(page)).toBe(start + 2);

  await speak(page, "trim the left side by 100 pixels", "Crop 100 pixels off the left");
  await expect.poll(() => fileSize(page)).toEqual([300, 400]);

  await speak(page, "resize to 300 by 300", "That would stretch the photo");
  await speak(page, "crop it", "Draw a crop box first");
  expect(await fileSize(page)).toEqual([300, 400]);
  await page.screenshot({ path: info.outputPath("voice-crop-resize.png") });
});

test("Day 5: “crop it” is the box that was drawn; “resize it” with a shape selected asks", async ({ page }) => {
  await open(page);
  await speak(page, "go to the crop tool", "Crop");
  // The photo is framed between the panels a moment after it loads: a drag
  // begun before that ends on a canvas that has moved.
  const rect = () => page.locator("canvas.main-canvas").boundingBox();
  await expect
    .poll(async () => {
      const was = await rect();
      await page.waitForTimeout(400);
      return JSON.stringify(was) === JSON.stringify(await rect());
    })
    .toBe(true);
  const [from, to] = await stillScreenPoints(page, [{ x: 400, y: 200 }, { x: 800, y: 500 }]);
  await page.mouse.move(from!.x, from!.y);
  await page.mouse.down();
  await page.mouse.move(to!.x, to!.y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Apply Crop" })).toBeEnabled();
  await speak(page, "crop it", "Apply the crop");
  await expect.poll(async () => Math.abs((await fileSize(page))[0]! - 400)).toBeLessThan(3);

  await speak(page, "draw a circle", "Draw circle");
  const before = await fileSize(page);
  await speak(page, "resize it to 200 wide", "say “resize the photo”");
  expect(await fileSize(page)).toEqual(before);
});

test("Day 5: export as JPEG at 60 percent quality opens Export with both picked", async ({ page }, info) => {
  await open(page);
  await speak(page, "export as jpeg at 60 percent quality", "Export as JPEG at 60 percent quality");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Download JPEG" })).toBeVisible();
  expect(await page.evaluate(async () => await window.__annotationTool.export_quality())).toBe(60);
  await page.screenshot({ path: info.outputPath("voice-export.png") });
});

test("Day 6: crop, then Export of the cropped photo, in one breath", async ({ page }) => {
  await open(page);
  await speak(page, "crop to a square and export as png", "Crop to a square, then export as PNG");
  await expect(page.getByRole("dialog").getByRole("button", { name: "Download PNG" })).toBeVisible();
  expect(await fileSize(page)).toEqual([800, 800]);
});
