import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe } from "./annotation-benchmark-harness";

// Drawing and editing by voice (docs/19 Day 3), on the real engine. As in
// voice-command.spec.ts only the recognizer is a stub: words go in through the
// real Alt+M, matcher and canvas runner, and the shapes are read back from the
// engine itself.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");

interface EngineShape {
  id: number; kind: number; x0: number; y0: number; x1: number; y1: number;
  r: number; g: number; b: number; fill_r: number; fill_g: number; fill_b: number;
}
interface EngineText { id: number; text: string; x: number; y: number; tile_w: number; font_size: number; r: number; g: number; b: number }

async function open(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("image-horse-voice-online-note", "1");
    localStorage.setItem("image-horse-voice-tip-seen", "1");
    class StubRecognition {
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        this.onstart?.();
        const words = (window as unknown as { __say: string }).__say;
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
  expect(await undoCount(page)).toBe(start + 1);

  // "It" is what was just drawn.
  await speak(page, "make it blue", /blue/i);
  await expect.poll(async () => (await shapes(page))[0]!.fill_b).toBeGreaterThan(drawn.fill_b);
  expect(await undoCount(page)).toBe(start + 2);

  await speak(page, "make it bigger", /bigger/i);
  await expect.poll(async () => width((await shapes(page))[0]!)).toBeGreaterThan(width(drawn));
  expect(await undoCount(page)).toBe(start + 3);

  await speak(page, "put it in the bottom right", /bottom right/i);
  await expect.poll(async () => midX((await shapes(page))[0]!)).toBeGreaterThan(photoW / 2);
  expect(midY((await shapes(page))[0]!)).toBeGreaterThan(photoH / 2);
  expect(await undoCount(page)).toBe(start + 4);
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
  expect(await undoCount(page)).toBe(steps);
  await page.screenshot({ path: info.outputPath("written.png") });
});
