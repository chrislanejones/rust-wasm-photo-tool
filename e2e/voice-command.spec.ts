import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// Voice commands (features/voice), in the real app. A headless browser can't
// hear, so the browser's recognizer is replaced by a stub that "hears"
// whatever `window.__say` holds. Everything after the transcript is real:
// Alt+M and the mic button, the matcher, the command running with no confirm
// step, and the bubble saying what it did.
//
// The stub is a browser WITH on-device recognition (the `available` /
// `install` statics), and these tests choose "On-device only": the one voice
// mode that runs with online features off, which is how the e2e build starts.
// The stub records, per start, whether it was told to stay on the device.

const PHOTO = join(__dirname, "fixtures", "sky-building.png");

async function open(page: Page, width: number, mode: "local" | null = "local") {
  await page.addInitScript((mode) => {
    // Shown once, then remembered; keep it out of the way here.
    localStorage.setItem("image-horse-voice-online-note", "1");
    // Settings › Security › Voice commands. Only on the first load of the
    // test, so a choice made in Settings survives a reload.
    if (mode && !localStorage.getItem("image-horse-voice-mode")) localStorage.setItem("image-horse-voice-mode", mode);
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
      processLocally = false;
      static available() {
        return Promise.resolve("available");
      }
      static install() {
        return Promise.resolve(true);
      }
      start() {
        const w = window as unknown as { __say: string; __starts: number; __local: boolean[] };
        w.__starts = (w.__starts ?? 0) + 1;
        (w.__local ??= []).push(this.processLocally === true);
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
  }, mode);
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
const starts = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __starts?: number; __local?: boolean[] };
    return { count: w.__starts ?? 0, local: w.__local ?? [] };
  });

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

// ── The bars' order, with the mic in them ───────────────────────────────────
// Wide (>1000): one top bar, Undo · Redo … Microphone · Tools · Gallery ·
// Review … Zoom … New · Export · Settings · user, the mic leading the panel
// toggles. Narrow (≤1000): the master bar is ONE row, master's own (New ·
// Tools · Gallery · Review · Export · Settings · user) with the mic placed
// just before Tools, and the docked panel flush below its 50px strip.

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
  test(`wide ${width}: the top bar reads Undo · Redo … Mic · Tools · Gallery · Review … Zoom … New · Export · Settings · user`, async ({ page }) => {
    await open(page, width);
    const bar = page.getByRole("toolbar", { name: "Editor controls" });
    const boxes = await orderByX(bar, [
      "Undo", "Redo", "Microphone", "Tools", "Gallery", "Review",
      "Zoom out", "Zoom in", "New", "Export", "Settings", "user",
    ]);
    const xs = boxes.map((b) => b.box.x);
    expect(boxes.map((b) => b.name), `x: ${xs.join(", ")}`).toEqual(
      [...boxes].sort((a, b) => a.box.x - b.box.x).map((b) => b.name),
    );
  });
}

test("narrow 800: the master bar is one row, New · Mic · Tools · Gallery · Review · Export · Settings · user", async ({ page }) => {
  await open(page, 800);
  const bar = page.getByRole("region", { name: "Master bar" });
  // The bar slides in on load: measure it at rest (`fixed left-2`, 8 px), not
  // mid-slide (it was read once at x = -28).
  await expect.poll(() => bar.evaluate((el) => el.getBoundingClientRect().left)).toBe(8);
  const boxes = await orderByX(bar, ["New", "Microphone", "Tools", "Gallery", "Review", "Export", "Settings", "user"]);
  const xs = boxes.map((b) => Math.round(b.box.x));
  // Left to right in this order …
  expect(boxes.map((b) => b.name), `x: ${xs.join(", ")}`).toEqual(
    [...boxes].sort((a, b) => a.box.x - b.box.x).map((b) => b.name),
  );
  // … on one row …
  const mid = (b: { box: { y: number; height: number } }) => b.box.y + b.box.height / 2;
  for (const b of boxes) expect(Math.abs(mid(b) - mid(boxes[0])), b.name).toBeLessThanOrEqual(1);
  // … inside master's 50px strip, every button whole (none clipped by the 252px box).
  const strip = (await bar.boundingBox())!;
  expect(strip.height).toBe(50);
  for (const b of boxes) {
    expect(b.box.x, b.name).toBeGreaterThanOrEqual(strip.x);
    expect(b.box.x + b.box.width, b.name).toBeLessThanOrEqual(strip.x + strip.width);
  }

  // Alt+M still toggles listening from here.
  const gallery = bar.getByRole("button", { name: "Gallery", exact: true });
  await say(page, "open the gallery");
  await page.locator("body").press("Alt+m");
  await expect(gallery).toHaveAttribute("aria-pressed", "true");
});

// ── The capability policy, in the real app (ADR-115 addendum) ───────────────

test("a new device has not chosen: the mic opens Settings › Security and nothing listens", async ({ page }) => {
  await open(page, 1440, null);
  await say(page, "zoom in");
  await page.getByRole("toolbar", { name: "Editor controls" }).getByRole("button", { name: "Microphone", exact: true }).click();
  const voice = page.getByTestId("security-voice");
  await expect(voice).toBeVisible();
  await expect(voice.getByTestId("voice-status")).toContainText("Not chosen yet");
  for (const name of ["Off", "On-device only", "Browser recognition"]) {
    await expect(voice.getByRole("radio", { name, exact: true })).toHaveAttribute("aria-checked", "false");
  }
  expect((await starts(page)).count).toBe(0);
});

test("policy: on-device runs with online features off and stays local; Browser recognition is then blocked, with no recognizer started", async ({ page }) => {
  await open(page, 1440);
  const zoom = page.getByRole("toolbar", { name: "Editor controls" }).getByText(/^\d+%$/);
  const before = parseInt((await zoom.textContent())!, 10);

  // Online features are off (the shipped default), and on-device voice works.
  await say(page, "zoom in");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("Zoom in");
  await expect.poll(async () => parseInt((await zoom.textContent())!, 10)).toBeGreaterThan(before);
  const ran = await starts(page);
  expect(ran.count).toBeGreaterThan(0);
  // Every start was told to stay on this device.
  expect(ran.local.every(Boolean), `processLocally per start: ${ran.local.join(", ")}`).toBe(true);
  await expect(bubble(page)).toBeHidden({ timeout: 5000 });

  // The transition: choose Browser recognition while online features are off.
  await page.evaluate(() => (location.hash = "#/settings/security"));
  const voice = page.getByTestId("security-voice");
  await voice.getByRole("radio", { name: "Browser recognition", exact: true }).click();
  await expect(voice.getByTestId("voice-status")).toHaveAttribute("data-reason", "remote-needs-online");
  await page.keyboard.press("Escape");
  await expect(voice).toBeHidden();

  // The mic now explains instead of listening, and no recognizer is started.
  const zoomed = await zoom.textContent();
  await say(page, "zoom in");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("needs Online features on");
  expect((await starts(page)).count).toBe(ran.count);
  expect(await zoom.textContent()).toBe(zoomed);
});

test("a typed command: 'brush size 40 pixels' moves the Brush panel's own slider", async ({ page }) => {
  await open(page, 1440);
  await say(page, "brush");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("Brush");
  await expect(bubble(page)).toHaveAttribute("data-kind", "done");
  await expect(bubble(page)).toBeHidden({ timeout: 5000 });

  await say(page, "Brush size forty pixels");
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText("→ 40 px");
  await expect(page.getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", "40");
});
