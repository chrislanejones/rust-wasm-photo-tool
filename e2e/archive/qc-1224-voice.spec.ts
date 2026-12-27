import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe, stillScreenPoints } from "../annotation-benchmark-harness";

// QC 12-24-2026 (docs/qc/qc-1224.md), the voice branch's rows its own specs
// leave open. By hand, on the voice branch merged locally with master. Only the
// recognizer is a stub: it hears `__say` once. V6 is red on master too.
test.setTimeout(120_000);

async function stub(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("image-horse-voice-online-note", "1");
    localStorage.setItem("image-horse-voice-tip-seen", "1");
    class StubRecognition {
      lang = "";
      onresult: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        this.onstart?.();
        const w = window as unknown as { __say?: string; __lang?: string };
        w.__lang = this.lang;
        const words = w.__say;
        w.__say = undefined;
        if (words === undefined) return;
        setTimeout(() => {
          this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: words }], { isFinal: true })] });
          this.onend?.();
        }, 50);
      }
      stop() {}
      abort() { this.onend?.(); }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = StubRecognition;
  });
}
async function open(page: Page) {
  await stub(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(join(__dirname, "..", "fixtures", "sky-building.png"));
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe("1220");
  await installAnnotationProbe(page);
}
const bubble = (page: Page) => page.getByTestId("voice-bubble");
async function speak(page: Page, words: string, shown: string | RegExp) {
  await page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words);
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText(shown);
}
type S = { r: number; g: number; b: number; fill_r: number; fill_g: number; fill_b: number };
const shapes = (page: Page) => page.evaluate(async () => JSON.parse(await window.__annotationTool.get_shape_annotations())) as Promise<S[]>;
const layers = (page: Page) => page.evaluate(async () => JSON.parse(await window.__annotationTool.get_layers()).length) as Promise<number>;
const undo = (page: Page) => page.evaluate(async () => Number(await window.__annotationTool.undo_count()));
const zoom = (page: Page) => page.getByRole("toolbar", { name: "Editor controls" }).getByText(/^\d+%$/).textContent();
const ctrlZ = async (page: Page) => { await expect(bubble(page)).toBeHidden({ timeout: 6000 }); await page.locator("body").press("Control+z"); };

for (const words of ["make it brighter", "increase brightness by 20", "black and white"]) {
  test(`V1 "${words}" is one undo step`, async ({ page }) => {
    await open(page);
    const start = await undo(page);
    await speak(page, words, /brightness|black and white/i);
    await expect.poll(() => undo(page)).toBe(start + 1);
    await ctrlZ(page);
    await expect.poll(() => undo(page)).toBe(start);
  });
}

// A new circle is already this red, so blue is what shows the order of undo.
for (const color of ["red", "blue"]) test(`V2 draw a circle and make it ${color}: both run, two steps, undone in order`, async ({ page }) => {
  await open(page);
  const start = await undo(page);
  await speak(page, `draw a circle and make it ${color}`, new RegExp(color, "i"));
  await expect.poll(() => undo(page)).toBe(start + 2);
  const [red] = await shapes(page);
  if (color === "red") expect(red!.fill_r).toBeGreaterThan(red!.fill_b + 80);
  else expect(red!.fill_b).toBeGreaterThan(red!.fill_r + 80);
  await ctrlZ(page);
  await expect.poll(() => undo(page)).toBe(start + 1);
  const [plain] = await shapes(page);
  if (color === "blue") expect([plain!.fill_r, plain!.fill_g, plain!.fill_b, plain!.r]).not.toEqual([red!.fill_r, red!.fill_g, red!.fill_b, red!.r]);
  await page.locator("body").press("Control+z");
  await expect.poll(async () => (await shapes(page)).length).toBe(0);
});

test('V3 "undo and zoom in" runs nothing', async ({ page }) => {
  await open(page);
  await speak(page, "draw a circle", /circle/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  const before = [await undo(page), await zoom(page)];
  await speak(page, "undo and zoom in", /didn't match|try/i);
  await page.waitForTimeout(500);
  expect([await undo(page), await zoom(page)]).toEqual(before);
  expect(await shapes(page)).toHaveLength(1);
});

test("V4 delete everything and delete this layer ask first; a spoken no does nothing", async ({ page }) => {
  await open(page);
  await speak(page, "add a layer", /add a layer/i);
  await speak(page, "draw a circle", /circle/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  const before = [await undo(page), await layers(page)];
  for (const words of ["delete everything", "delete this layer"]) {
    await page.evaluate((w) => {
      // Heard in turn: the command, then "no" to the question.
      const said = [w, "no"];
      Object.defineProperty(window, "__say", { configurable: true, get: () => said.shift(), set: () => {} });
    }, words);
    await page.locator("body").press("Alt+m");
    await expect(bubble(page)).toContainText(/say yes/i);
    await expect(bubble(page)).not.toContainText(/say yes/i);
    await page.waitForTimeout(500);
    expect([await undo(page), await layers(page)], words).toEqual(before);
    expect(await shapes(page), words).toHaveLength(1);
    await page.evaluate(() => { delete (window as unknown as { __say?: string }).__say; });
  }
});

test('V5 "again" after a delete does not repeat it', async ({ page }) => {
  await open(page);
  await speak(page, "draw a circle", /circle/i);
  await speak(page, "draw a square", /square/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(2);
  await speak(page, "delete the circle", /delete/i);
  await expect.poll(async () => (await shapes(page)).length).toBe(1);
  await page.evaluate(() => ((window as unknown as { __say: string }).__say = "again"));
  await expect(bubble(page)).toBeHidden({ timeout: 6000 });
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toBeVisible();
  await page.waitForTimeout(1500);
  console.log("V5 bubble:", (await bubble(page).count()) ? await bubble(page).innerText() : "(closed)");
  expect((await shapes(page)).length, "the square is still there").toBeGreaterThanOrEqual(1);
  const kinds = (await page.evaluate(async () => JSON.parse(await window.__annotationTool.get_shape_annotations()))) as { kind: number }[];
  expect(kinds.some((k) => k.kind === 0)).toBe(true);
});

test("V6 Esc closes the voice bubble and leaves a shape being drawn", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { location.hash = "#/create/shapes"; });
  await expect(page.getByText("Corner Radius")).toBeVisible();
  const [a, b] = await stillScreenPoints(page, [{ x: 200, y: 200 }, { x: 400, y: 350 }]);
  await page.mouse.move(a!.x, a!.y); await page.mouse.down(); await page.mouse.move(b!.x, b!.y, { steps: 6 }); await page.mouse.up();
  const box = page.locator("svg[data-draw-overlay]");
  await expect(box).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Alt+m");
  await expect(bubble(page)).toContainText("Listening");
  console.log("V6 the open shape while listening:", await box.count(), "undo", await undo(page));
  const held = await box.count();
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveCount(0);
  expect(await box.count(), "the first Esc took only the bubble").toBe(held);
  expect(held).toBeGreaterThan(0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
});

test("V6b Esc closes the voice bubble before it clears a pixel selection", async ({ page }) => {
  await open(page);
  await page.evaluate(() => { location.hash = "#/select/rectangle"; });
  await page.waitForTimeout(500);
  const [a, b] = await stillScreenPoints(page, [{ x: 200, y: 200 }, { x: 400, y: 350 }]);
  await page.mouse.move(a!.x, a!.y); await page.mouse.down(); await page.mouse.move(b!.x, b!.y, { steps: 6 }); await page.mouse.up();
  const selected = () => page.evaluate(async () => Boolean(await (window.__annotationTool as unknown as { has_selection(): Promise<boolean> }).has_selection()));
  await expect.poll(selected).toBe(true);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Alt+m");
  await expect(bubble(page)).toContainText("Listening");
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await selected(), "the Esc took only the bubble").toBe(true);
});

for (const [locale, own] of [["es-ES", "dibuja un círculo"], ["fr-FR", "dessine un cercle"]] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test(`V7 ${locale}: its own words, and the English ones`, async ({ page }) => {
      await open(page);
      for (const words of [own, "draw a circle"]) {
        const n = (await shapes(page)).length;
        await page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words);
        await page.locator("body").press("Alt+m");
        await expect(bubble(page)).toBeVisible();
        await page.waitForTimeout(1500);
        console.log(`V7 ${locale} "${words}": recognizer=${await page.evaluate(() => (window as unknown as { __lang?: string }).__lang)} drew=${(await shapes(page)).length - n} bubble=${JSON.stringify((await bubble(page).count()) ? await bubble(page).innerText() : "")}`);
        await page.keyboard.press("Escape");
      }
    });
  });
}

test("V8 a phone: no engine, and Alt+M opens nothing", async ({ page }) => {
  await stub(page);
  const engine: string[] = [];
  page.on("request", (r) => { if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) engine.push(r.url()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Got it" }).click({ timeout: 30_000 });
  await page.locator('input[type="file"]').first().setInputFiles(join(__dirname, "..", "fixtures", "checker.png"));
  await expect(page.getByRole("button", { name: /^View photo / })).toHaveCount(1, { timeout: 30_000 });
  await page.keyboard.press("Alt+m");
  await page.waitForTimeout(500);
  await expect(bubble(page)).toHaveCount(0);
  expect(engine).toEqual([]);
});
