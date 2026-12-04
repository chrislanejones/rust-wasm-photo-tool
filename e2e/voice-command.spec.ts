import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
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
      onstart = null;
      start() {
        const w = window as unknown as { __say: string; __starts: number };
        w.__starts = (w.__starts ?? 0) + 1;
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
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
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
  await expect(bubble(page)).toContainText("make it pop");
  expect(await zoom.textContent()).toBe(after);
});

test("compact: the master bar's mic, say 'gallery', and the Gallery tab opens", async ({ page }) => {
  await open(page, 768);
  const bar = page.getByRole("region", { name: "Master bar" });
  const gallery = bar.getByRole("button", { name: "Gallery", exact: true });
  await expect(bar.getByRole("button", { name: "Tools", exact: true })).toHaveAttribute("aria-pressed", "true");

  await say(page, "open the gallery");
  await bar.getByRole("button", { name: "Microphone", exact: true }).click();
  await expect(gallery).toHaveAttribute("aria-pressed", "true");
  await expect(bubble(page)).toContainText("Gallery");
});
