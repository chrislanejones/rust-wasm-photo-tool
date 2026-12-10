import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// Voice commands (features/voice), in the real app. A headless browser can't
// hear, so the browser's recognizer is replaced by a stub that "hears"
// whatever `window.__say` holds. Everything after the transcript is real:
// Alt+M and the mic button, the matcher, the command running with no confirm
// step, and the bubble saying what it did.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");

async function open(page: Page, width: number) {
  await page.addInitScript(() => {
    // Shown once, then remembered; keep it out of the way here.
    localStorage.setItem("image-horse-voice-online-note", "1");
    class StubRecognition {
      lang = "";
      continuous = true;
      interimResults = false;
      maxAlternatives = 1;
      onaudiostart: (() => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        const w = window as unknown as { __say: string; __starts: number };
        w.__starts = (w.__starts ?? 0) + 1;
        // A real recognizer answers `start` at once; until it does the
        // bubble says "Starting the microphone…" (docs/19 Day 1).
        this.onstart?.();
        // Nothing to say yet: keep listening (the Esc / ✕ test).
        if (w.__say === undefined) return;
        setTimeout(() => {
          this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: w.__say }], { isFinal: true })] });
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
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  if (width <= 1000) await page.getByRole("button", { name: "Continue", exact: true }).click();
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(PHOTO);
  const canvas = page.locator("canvas.main-canvas");
  await canvas.waitFor({ state: "visible", timeout: 30_000 });
  // Then let the import finish laying out: the panels slide in after it and
  // the view is re-fit, which throws away a zoom made before it (voice or
  // Alt+=, measured: lost inside ~300 ms of the canvas showing, kept 3 s
  // later). Rest = the same canvas box for a full second, as
  // zoom-reset-pan.spec.ts waits. Without it the desktop test's "zoom in"
  // ran, said so, and left 100% under CI load.
  let last = "";
  let same = 0;
  await expect
    .poll(
      async () => {
        const r = (await canvas.boundingBox())!;
        const now = [r.x, r.y, r.width, r.height].map(Math.round).join(",");
        same = now === last ? same + 1 : 0;
        last = now;
        return same;
      },
      { intervals: [250] },
    )
    .toBeGreaterThanOrEqual(4);
}

const say = (page: Page, words: string) =>
  page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words);
const bubble = (page: Page) => page.getByTestId("voice-bubble");

test("desktop: Alt+M, say 'zoom in', and it zooms — no confirm", async ({ page }) => {
  await open(page, 1440);
  const zoom = page.getByRole("toolbar", { name: "Editor controls" }).getByText(/^\d+%$/);
  const before = parseInt((await zoom.textContent())!, 10);

  await say(page, "Zoom in, please");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("Zoom in");
  await expect.poll(async () => parseInt((await zoom.textContent())!, 10)).toBeGreaterThan(before);

  // Words that name no command do nothing, and the bubble says so.
  await expect(bubble(page)).toBeHidden({ timeout: 5000 });
  const after = await zoom.textContent();
  await say(page, "make it pop");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("Didn't match a command");
  // …with what was heard in a field: fix it and press Enter, and it runs.
  const field = bubble(page).getByRole("textbox", { name: "Voice command words" });
  await expect(field).toHaveValue("make it pop");
  expect(await zoom.textContent()).toBe(after);
  await field.fill("zoom in");
  await field.press("Enter");
  await expect(bubble(page)).toContainText("Zoom in");
  await expect.poll(async () => parseInt((await zoom.textContent())!, 10)).toBeGreaterThan(parseInt(after!, 10));
});

// Day 2 (docs/19): the real AppShell roads behind the newer commands — Ctrl+]'s
// brush step, the Eraser's own fields, Alt+F's flip — which the unit tests
// reach only through spies.
test("Brush, then Eraser, by voice: each size lands on its own tool, and a flip flips", async ({ page }) => {
  await open(page, 1440);
  const speak = async (words: string, shown: string | RegExp) => {
    await say(page, words);
    await page.locator("body").press("Alt+m");
    await expect(bubble(page)).toContainText(shown);
  };

  await speak("select brush", "Brush");
  const brushSize = page.getByRole("textbox", { name: "Brush Size value" }).or(page.getByRole("spinbutton", { name: "Brush Size value" }));
  await expect(brushSize).toBeVisible();
  const before = Number((await brushSize.inputValue()).replace(/\D/g, ""));
  await speak("make the brush bigger", `Brush size ${before + 5}`);
  await expect.poll(async () => Number((await brushSize.inputValue()).replace(/\D/g, ""))).toBe(before + 5);

  // Named for the Eraser while the Brush is on: nothing changes.
  await speak("eraser size 30", "select eraser");
  await speak("select eraser", "Eraser");
  const eraserSize = page.getByRole("slider", { name: "Eraser Size" });
  await expect(eraserSize).not.toHaveAttribute("aria-valuetext", "30");
  await speak("eraser size thirty", "Eraser size 30");
  await expect(eraserSize).toHaveAttribute("aria-valuetext", "30");

  // Each flip changes the picture (once per command: "again" is the same
  // road). Byte-equal PNGs of a re-drawn canvas are too strict to prove the
  // second one restores it, so each is checked against the one before.
  const canvas = page.locator("canvas.main-canvas");
  const original = await canvas.screenshot();
  await speak("flip horizontally", "Flip horizontal");
  await expect.poll(async () => (await canvas.screenshot()).equals(original)).toBe(false);
  await expect(bubble(page)).toBeHidden({ timeout: 5000 });
  const flipped = await canvas.screenshot();
  await speak("flip horizontally", "Flip horizontal");
  await expect.poll(async () => (await canvas.screenshot()).equals(flipped)).toBe(false);
});

test("Esc and ✕ close the voice tool, run nothing, and give focus back to Voice", async ({ page }) => {
  await open(page, 1440);
  const voice = page.getByRole("toolbar", { name: "Editor controls" }).getByRole("button", { name: "Voice (Beta)", exact: true });
  const zoom = page.getByRole("toolbar", { name: "Editor controls" }).getByText(/^\d+%$/);
  const before = await zoom.textContent();

  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("Listening");
  await expect(bubble(page).getByTestId("voice-esc-cap")).toHaveText("Esc");
  await page.keyboard.press("Escape");
  await expect(bubble(page)).toHaveCount(0);
  await expect(voice).toBeFocused();
  await expect(voice).not.toHaveAttribute("aria-pressed", "true");

  await voice.click();
  await expect(bubble(page)).toContainText("Listening");
  await bubble(page).getByRole("button", { name: "Close voice" }).click();
  await expect(bubble(page)).toHaveCount(0);
  await expect(voice).toBeFocused();
  expect(await zoom.textContent()).toBe(before);
});

test("compact: the master bar's mic, say 'gallery', and the Gallery tab opens", async ({ page }) => {
  await open(page, 768);
  const bar = page.getByRole("region", { name: "Master bar" });
  const gallery = bar.getByRole("button", { name: "Gallery", exact: true });
  // Below 900 px the tab's box is a drawer that starts closed, so no tab is
  // pressed yet; asking for the gallery opens the drawer on it.
  await expect(bar.getByRole("button", { name: "Tools", exact: true })).toHaveAttribute("aria-pressed", "false");

  await say(page, "open the gallery");
  await bar.getByRole("button", { name: "Voice (Beta)", exact: true }).click();
  await expect(gallery).toHaveAttribute("aria-pressed", "true");
  await expect(bubble(page)).toContainText("Gallery");
});

// ── The bars' order, with the mic in them ───────────────────────────────────
// Wide (>1000): one top bar, Undo · Redo · Zoom … Voice · Tools · Gallery ·
// Review … New · Export · Settings · user, Voice leading the panel toggles in
// their one group (Zoom moved from the right end to after History on
// 12-09-2026, UI Refinement Day 2). Narrow (≤1000): the master bar is three rows
// of four rectangles, Voice · Tools · Gallery · Review over New · Export ·
// Settings · user over Undo · Redo · Zoom out · Zoom in, column for column, and
// the docked panel flush below its 116px strip.

/** The left-to-right order of these controls inside `scope`, by their boxes.
 *  "user" is the account slot: Sign in, or its skeleton while Clerk loads
 *  (always, here: the e2e build's Clerk host is a placeholder that never answers). */
async function orderByX(scope: Locator, names: string[]) {
  const control = (name: string) =>
    name === "user"
      ? scope.getByRole("button", { name: "Sign in", exact: true }).or(scope.getByTestId("auth-slot-skeleton"))
      : scope.getByRole("button", { name, exact: true });
  return Promise.all(names.map(async (name) => ({ name, box: (await control(name).first().boundingBox())! })));
}

for (const width of [1440, 1100]) {
  test(`wide ${width}: the top bar reads Undo · Redo · Zoom … Voice · Tools · Gallery · Review … New · Export · Settings · user`, async ({ page }) => {
    await open(page, width);
    const bar = page.getByRole("toolbar", { name: "Editor controls" });
    // Voice is Beta: the pill after its label, and the name says it once.
    await expect(bar.getByRole("button", { name: "Voice (Beta)", exact: true }).locator("[data-beta-badge]")).toHaveText("Beta");
    const boxes = await orderByX(bar, [
      "Undo", "Redo", "Zoom out", "Zoom in", "Voice (Beta)", "Tools", "Gallery", "Review",
      "New", "Export", "Settings", "user",
    ]);
    const xs = boxes.map((b) => b.box.x);
    expect(boxes.map((b) => b.name), `x: ${xs.join(", ")}`).toEqual(
      [...boxes].sort((a, b) => a.box.x - b.box.x).map((b) => b.name),
    );
  });
}

test("narrow 800: the master bar is three rows of four, Voice · Tools · Gallery · Review over New · Export · Settings · user over Undo · Redo · Zoom out · Zoom in", async ({ page }) => {
  await open(page, 800);
  const bar = page.getByRole("region", { name: "Master bar" });
  // The bar slides in on load: measure it at rest (`fixed left-2`, 8 px), not
  // mid-slide (it was read once at x = -28).
  await expect.poll(() => bar.evaluate((el) => el.getBoundingClientRect().left)).toBe(8);
  const top = await orderByX(bar, ["Voice (Beta)", "Tools", "Gallery", "Review"]);
  const bottom = await orderByX(bar, ["New", "Export", "Settings", "user"]);
  const appWide = await orderByX(bar, ["Undo", "Redo", "Zoom out", "Zoom in"]);
  const midY = (b: { box: { y: number; height: number } }) => b.box.y + b.box.height / 2;
  const midX = (b: { box: { x: number; width: number } }) => b.box.x + b.box.width / 2;
  for (const row of [top, bottom, appWide]) {
    // Left to right in this order, on one row …
    expect(row.map((b) => b.name), `x: ${row.map((b) => Math.round(b.box.x)).join(", ")}`).toEqual(
      [...row].sort((a, b) => a.box.x - b.box.x).map((b) => b.name),
    );
    for (const b of row) expect(Math.abs(midY(b) - midY(row[0]!)), b.name).toBeLessThanOrEqual(1);
  }
  // … each row below the one before, column for column …
  expect(midY(bottom[0]!)).toBeGreaterThan(midY(top[0]!) + 20);
  expect(midY(appWide[0]!)).toBeGreaterThan(midY(bottom[0]!) + 20);
  for (let i = 0; i < 4; i++) {
    expect(Math.abs(midX(bottom[i]!) - midX(top[i]!)), `${top[i]!.name} over ${bottom[i]!.name}`).toBeLessThanOrEqual(1);
    expect(Math.abs(midX(appWide[i]!) - midX(bottom[i]!)), `${bottom[i]!.name} over ${appWide[i]!.name}`).toBeLessThanOrEqual(1);
  }
  // … the top row stretched into rectangles, not 30px squares …
  for (const b of top) expect(b.box.width, b.name).toBeGreaterThan(50);
  // … inside the 116px strip, every button whole (none clipped by the 252px box).
  const strip = (await bar.boundingBox())!;
  expect(strip.height).toBe(116);
  for (const b of [...top, ...bottom, ...appWide]) {
    expect(b.box.x, b.name).toBeGreaterThanOrEqual(strip.x);
    expect(b.box.x + b.box.width, b.name).toBeLessThanOrEqual(strip.x + strip.width);
    expect(b.box.y + b.box.height, b.name).toBeLessThanOrEqual(strip.y + strip.height);
  }
  // … and the docked panel (MASTER_BAR_CONTENT_BOX, `top-[124px]`) starts
  // where the strip ends, so the two still read as one panel. Below 900 px it
  // is a drawer that starts closed: open it on Tools first.
  await bar.getByRole("button", { name: "Tools", exact: true }).click();
  const dock = (await page.locator('[class*="top-[124px]"]').first().boundingBox())!;
  expect(Math.abs(dock.y - (strip.y + strip.height)), "docked panel flush below the strip").toBeLessThanOrEqual(0.5);

  // Alt+M still toggles listening from here.
  const gallery = bar.getByRole("button", { name: "Gallery", exact: true });
  await say(page, "open the gallery");
  await page.locator("body").press("Alt+m");
  await expect(gallery).toHaveAttribute("aria-pressed", "true");
});
