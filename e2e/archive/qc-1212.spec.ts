import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// imagehorse-qc, automated slice: 12-12-2026, against master 4f1ae868 (v9.98),
// covering v9.90 – v9.98 (#569 – #608).
//
// Production build, logged out (placeholder Convex/Clerk, every off-localhost
// request blocked). A keyless build has no sign-in, so the signed-in pass
// (the full-screen gallery) is owed to a person: see docs/qc/qc-1212.md.
// Kept in archive/ as the record of the run, not part of the suite.
// Screenshots go to QC_SHOTS (default /tmp/qc1212/shots).
//
// What the suite's own specs do NOT already pin, and this adds:
//   Q1 boot logged out at a phone and three desktop widths, no page errors;
//   Q2 Voice (Beta) at 1280 and 1920: zoom, a miss, a flip, help, Esc;
//      at 768 the master bar's Voice opens Gallery;
//   Q3 every tile of Enhance / Select / Create / Edit / Batch at
//      1280 and 1920 wide × 720 / 800 / 900 / 1080 tall: nothing sideways,
//      the last control reachable, the frame on the body's band, presets
//      only in a comfortable body, the commit at the foot when there is room;
//   Q4 the full-screen gallery button: absent in a keyless build;
//   Q5 narrow windows: Undo / Redo / Zoom on the master bar at 600, 768,
//      999 and 1000 px, and on the top bar at 1001;
//   Q6 Canvas Size's inline Scale: Escape after typing, lock off
//      (the 12-11 parking-lot bug, expected to fail on master);
//   Q7 the app in light and dark at 1280×800 (screenshots, by eye);
//   Q8 marketing (QC_MARKETING_URL): every internal link resolves, Voice on
//      the feature pages, the Beta lists, ink-3 text at AA on its real
//      background.
//
// Run: build the marketing site first (`pnpm build:marketing`), then use a
// throwaway playwright.qc.config.ts at the repo root, the one this run used:
//
//   import { devices } from "@playwright/test";
//   import base from "./playwright.config";
//   const launchOptions = process.env.PW_CHROMIUM_PATH
//     ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};
//   export default {
//     ...base,
//     testDir: "./e2e/archive", testIgnore: [], testMatch: /qc-1212\.spec\.ts$/,
//     workers: 1,
//     // REPLACE the base projects: `chromium` ignores **/archive/** and
//     // `serial` matches only the timing specs, so with them no test is
//     // selected (a project's own testIgnore/testMatch wins over the root's).
//     projects: [{ name: "qc", use: { ...devices["Desktop Chrome"], launchOptions } }],
//     webServer: [base.webServer, {
//       command: "pnpm -C marketing exec vite preview --host 127.0.0.1 --port 4935 --strictPort",
//       url: "http://127.0.0.1:4935/", reuseExistingServer: false, timeout: 60_000,
//     }],
//   };
//
// then
//   PW_CHROMIUM_PATH=… QC_MARKETING_URL=http://127.0.0.1:4935 \
//   PW_PORT=4934 pnpm exec playwright test --config playwright.qc.config.ts
// (globalSetup comes with the base config.)
// ─────────────────────────────────────────────────────────────────────────────
test.setTimeout(600_000);

const E2E = join(__dirname, "..");
const SHOTS = process.env.QC_SHOTS ?? "/tmp/qc1212/shots";
mkdirSync(SHOTS, { recursive: true });
const FIXTURES = [join(E2E, "fixtures", "checker.png"), join(E2E, "fixtures", "sky-building.png")];
const MARKETING = process.env.QC_MARKETING_URL ?? "";

// The placeholder Clerk host never answers; its loader's failure is the one
// known page error of a keyless build (pair-send.spec.ts, qc-1204).
const CLERK_LOADER = /clerk/i;

async function blockExternal(page: Page) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
}

function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    if (!CLERK_LOADER.test(String(e.message))) errors.push(String(e.message));
  });
  return errors;
}

async function boot(page: Page, size: { width: number; height: number }) {
  await blockExternal(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("image-horse-prefs"))
      localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false }));
  });
  await page.setViewportSize(size);
  await page.goto("/");
  if (size.width <= 1000) await page.getByRole("button", { name: "Continue", exact: true }).click();
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  // Sized by the engine to a photo: checker.png is 256×256 and sky-building
  // 1200×800; an unsized canvas element is 300×150.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const c = document.querySelector<HTMLCanvasElement>("canvas.main-canvas");
          return c ? `${c.width}x${c.height}` : "none";
        }),
      { timeout: 60_000 },
    )
    .toMatch(/^(256x256|1200x800)$/);
  // The gallery's thumbnails are drawn where the Gallery panel is: docked
  // beside the canvas above 1000 px, behind its tab at or below.
  if (size.width > 1000) await expect(page.locator(".photo-thumb")).toHaveCount(FIXTURES.length, { timeout: 60_000 });
}

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function settle(page: Page) {
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3_000 })
    .catch(() => {});
  await expect(page.locator("[data-fit-settling]")).toHaveAttribute("data-fit-settling", "false");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function chapter(page: Page, name: string) {
  const row = page.getByRole("toolbar", { name: `${name} sub-tools` });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name, exact: true }).first().click();
  }
  await expect(row).toBeVisible();
}

async function tile(page: Page, chap: string, name: string) {
  await chapter(page, chap);
  await page.getByRole("toolbar", { name: `${chap} sub-tools` }).getByRole("button", { name, exact: true }).click();
  await settle(page);
}

// ── Q1 Boot ─────────────────────────────────────────────────────────────────

test("Q1 phone 390×844: the grid, no engine, no page errors", async ({ page }) => {
  const errors = pageErrors(page);
  const engine: string[] = [];
  page.on("request", (r) => {
    if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) engine.push(r.url());
  });
  await blockExternal(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Got it" }).click({ timeout: 30_000 });
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURES);
  await expect(page.getByRole("button", { name: /^View photo / })).toHaveCount(2, { timeout: 30_000 });
  await page.screenshot({ path: join(SHOTS, "q1-phone-390.png") });
  expect(engine).toEqual([]);
  expect(errors).toEqual([]);
});

for (const width of [1280, 1440, 1920]) {
  test(`Q1 desktop ${width}×900: boots logged out with two photos, no page errors`, async ({ page }) => {
    const errors = pageErrors(page);
    await boot(page, { width, height: 900 });
    await expect(page.getByRole("button", { name: "Sign in", exact: true }).or(page.getByTestId("auth-slot-skeleton")).first()).toBeVisible();
    await page.screenshot({ path: join(SHOTS, `q1-desktop-${width}.png`) });
    expect(errors).toEqual([]);
  });
}

// ── Q2 Voice (Beta) ─────────────────────────────────────────────────────────

async function stubRecognizer(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("image-horse-voice-online-note", "1");
    class StubRecognition {
      lang = "";
      continuous = true;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      onaudiostart: (() => void) | null = null;
      start() {
        const w = window as unknown as { __say?: string };
        this.onstart?.();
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
}

const bubble = (page: Page) => page.getByTestId("voice-bubble");
async function speak(page: Page, words: string, shown: string | RegExp) {
  await page.evaluate((w) => ((window as unknown as { __say: string }).__say = w), words);
  await page.locator("body").press("Alt+m");
  await expect(bubble(page)).toContainText(shown);
}

/** The canvas box has stopped moving (the panels slide in after an import). */
async function canvasAtRest(page: Page) {
  const canvas = page.locator("canvas.main-canvas");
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

for (const width of [1280, 1920]) {
  test(`Q2 Voice (Beta) at ${width}: zoom, a miss, a flip, Esc`, async ({ page }) => {
    const errors = pageErrors(page);
    await stubRecognizer(page);
    await boot(page, { width, height: 900 });
    await canvasAtRest(page);
    const bar = page.getByRole("toolbar", { name: "Editor controls" });
    const voice = bar.getByRole("button", { name: "Voice (Beta)", exact: true });
    await expect(voice).toBeVisible();
    const zoom = bar.getByText(/^\d+%$/);
    const before = parseInt((await zoom.textContent())!, 10);

    await speak(page, "zoom in", "Zoom in");
    await expect.poll(async () => parseInt((await zoom.textContent())!, 10)).toBeGreaterThan(before);
    await expect(bubble(page)).toBeHidden({ timeout: 5000 });

    await speak(page, "make it pop", "Didn't match a command");
    await page.screenshot({ path: join(SHOTS, `q2-voice-miss-${width}.png`) });
    await page.keyboard.press("Escape");
    await expect(bubble(page)).toHaveCount(0);
    await expect(voice).toBeFocused();

    const canvas = page.locator("canvas.main-canvas");
    const original = await canvas.screenshot();
    await speak(page, "flip horizontally", "Flip horizontal");
    await expect.poll(async () => (await canvas.screenshot()).equals(original)).toBe(false);
    expect(errors).toEqual([]);
  });
}

test("Q2 Voice (Beta) at 768: the master bar's Voice opens Gallery", async ({ page }) => {
  await stubRecognizer(page);
  await boot(page, { width: 768, height: 900 });
  await canvasAtRest(page);
  const bar = page.getByRole("region", { name: "Master bar" });
  await page.evaluate(() => ((window as unknown as { __say: string }).__say = "open the gallery"));
  await bar.getByRole("button", { name: "Voice (Beta)", exact: true }).click();
  await expect(bar.getByRole("button", { name: "Gallery", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(bubble(page)).toContainText("Gallery");
});

// ── Q3 Compact panels, presets and the commit's foot ────────────────────────

const CHAPTERS = ["Enhance", "Select", "Create", "Edit", "Batch"];

async function probe(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector<HTMLElement>("[data-settings-body]")!;
    const region = document.querySelector('[role="region"][aria-label="Tool options"]')!;
    const frame = region.querySelector<HTMLElement>("[data-panel-density]");
    const r = (el: Element) => el.getBoundingClientRect();
    const focusables = [...body.querySelectorAll<HTMLElement>("button, input, select, textarea, [tabindex='0']")].filter(
      (el) => r(el).width > 0 && r(el).height > 0 && !el.closest("[hidden]"),
    );
    const last = focusables.at(-1);
    const saved = body.scrollTop;
    body.scrollTop = body.scrollHeight;
    const b = r(body);
    const lastReachable = last ? r(last).bottom <= b.bottom + 1 && r(last).top >= b.top - 1 : true;
    const foot = [...body.querySelectorAll<HTMLElement>("[data-panel-foot]")].find((el) => el.getClientRects().length > 0);
    const cs = getComputedStyle(body);
    const contentBottom = b.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth || "0");
    const footToBottom = foot ? Math.round(contentBottom - r(foot).bottom) : null;
    body.scrollTop = saved;
    const presetGroups = region.querySelectorAll('[role="radiogroup"][aria-label$=" presets"]').length;
    return {
      measured: body.dataset.measuredDensity ?? null,
      frame: frame?.dataset.panelDensity ?? null,
      overflows: body.scrollHeight > body.clientHeight + 1,
      sideways: body.scrollWidth > body.clientWidth,
      lastReachable,
      footToBottom,
      presetGroups,
    };
  });
}

for (const width of [1280, 1920]) {
  test(`Q3 every tile at ${width} wide × 720 / 800 / 900 / 1080 tall`, async ({ page }) => {
    const errors = pageErrors(page);
    await boot(page, { width, height: 900 });
    const rows: string[] = [];
    const off: string[] = [];
    let tiles = 0;
    for (const height of [720, 800, 900, 1080]) {
      await page.setViewportSize({ width, height });
      for (const chap of CHAPTERS) {
        await chapter(page, chap);
        const names = await page
          .getByRole("toolbar", { name: `${chap} sub-tools` })
          .getByRole("button")
          .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim() ?? ""));
        if (height === 720) tiles += names.length;
        for (const name of names) {
          await tile(page, chap, name);
          const p = await probe(page);
          rows.push(
            [height, chap, name, p.measured, p.frame, p.overflows, p.lastReachable, p.footToBottom, p.presetGroups].join("\t"),
          );
          const at = `${width}×${height} ${chap} › ${name}`;
          if (p.sideways) off.push(`${at}: scrolls sideways`);
          if (!p.lastReachable) off.push(`${at}: last control unreachable`);
          if (p.frame !== p.measured) off.push(`${at}: frame ${p.frame} ≠ body ${p.measured}`);
          if (p.frame !== "comfortable" && p.presetGroups > 0) off.push(`${at}: ${p.frame} but ${p.presetGroups} preset rows`);
          if (p.footToBottom !== null && !p.overflows && Math.abs(p.footToBottom) > 1) {
            off.push(`${at}: room to spare, but the commit is ${p.footToBottom}px above the foot`);
          }
        }
      }
      await page.screenshot({ path: join(SHOTS, `q3-${width}x${height}-batch.png`) });
    }
    console.log(
      [`width ${width}`, "height\tchapter\ttile\tmeasured\tframe\toverflows\treachable\tfoot→bottom\tpreset rows", ...rows].join("\n"),
    );
    expect(tiles).toBe(42);
    expect(off, off.join("\n")).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("Q3 a tall window draws presets over their tracks (Brush, Resize & Compress at 1920×1080)", async ({ page }) => {
  await boot(page, { width: 1920, height: 1080 });
  await tile(page, "Create", "Brush");
  await expect(options(page).getByRole("radiogroup", { name: /presets$/ }).first()).toBeVisible();
  await page.screenshot({ path: join(SHOTS, "q3-presets-brush-1920x1080.png") });
  await tile(page, "Enhance", "Resize & Compress");
  await expect(options(page).getByRole("radiogroup", { name: "Scale presets" })).toBeVisible();
  await page.screenshot({ path: join(SHOTS, "q3-presets-resize-1920x1080.png") });
});

// ── Q4 Full-screen gallery ──────────────────────────────────────────────────

test("Q4 full-screen gallery: a keyless build draws no button (signed-in only)", async ({ page }) => {
  await boot(page, { width: 1440, height: 900 });
  await page.getByRole("button", { name: "Gallery", exact: true }).first().click();
  await expect(page.locator(".photo-thumb").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Full-screen gallery/ })).toHaveCount(0);
  await page.screenshot({ path: join(SHOTS, "q4-gallery-keyless-1440.png") });
});

// ── Q5 Narrow windows ───────────────────────────────────────────────────────

for (const width of [600, 768, 999, 1000]) {
  test(`Q5 ${width}×900: Undo, Redo, Zoom out, Zoom in on the master bar, inside the window`, async ({ page }) => {
    await boot(page, { width, height: 900 });
    const bar = page.getByRole("region", { name: "Master bar" });
    const vw = width;
    // The bar slides in after the import: judge it once its box is still
    // (the same box for a full second), as a person sees it.
    let last = "";
    let same = 0;
    await expect
      .poll(
        async () => {
          const r = (await bar.boundingBox())!;
          const now = [r.x, r.y, r.width, r.height].map(Math.round).join(",");
          same = now === last ? same + 1 : 0;
          last = now;
          return same;
        },
        { intervals: [250] },
      )
      .toBeGreaterThanOrEqual(4);
    for (const name of ["Undo", "Redo", "Zoom out", "Zoom in"]) {
      const b = bar.getByRole("button", { name, exact: true });
      await expect(b, name).toBeVisible();
      const box = (await b.boundingBox())!;
      expect(box.x, `${name} left`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${name} right`).toBeLessThanOrEqual(vw);
    }
    await expect(page.getByRole("toolbar", { name: "Editor controls" })).toHaveCount(0);
    await page.screenshot({ path: join(SHOTS, `q5-narrow-${width}.png`) });
  });
}

test("Q5 1001×900: the top bar has them, and there is no master bar", async ({ page }) => {
  await boot(page, { width: 1001, height: 900 });
  const top = page.getByRole("toolbar", { name: "Editor controls" });
  // Both panels docked at 1001 is the compact top bar: the zoom buttons
  // without the percent (topbar-sides.spec.ts).
  for (const name of ["Undo", "Redo", "Zoom out", "Zoom in"]) {
    await expect(top.getByRole("button", { name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "Master bar" })).toHaveCount(0);
});

// ── Q6 Canvas Size's inline Scale ───────────────────────────────────────────

test("Q6 Canvas Size, lock off: W 600 × H 700, type 20 in Scale, Escape → 600 × 700", async ({ page }) => {
  // Filed 12-11-2026 (PARKING_LOT): master restores the percent, and the
  // percent drives both sides, so Escape leaves the proportional size.
  test.fail(true, "known on master 4f1ae868: fixed on fix/scale-escape-both-sides");
  await boot(page, { width: 1280, height: 900 });
  await tile(page, "Edit", "Canvas Size");
  const panel = options(page);
  const lock = panel.getByRole("button", { name: "Lock aspect ratio" });
  if ((await lock.getAttribute("aria-pressed")) === "true") await lock.click();
  await expect(lock).toHaveAttribute("aria-pressed", "false");
  const w = panel.getByLabel("width", { exact: true });
  const h = panel.getByLabel("height", { exact: true });
  await w.fill("600");
  await w.press("Enter");
  await h.fill("700");
  await h.press("Enter");
  await expect(w).toHaveValue("600");
  await expect(h).toHaveValue("700");
  const scale = panel.getByRole("spinbutton", { name: "Scale value" });
  await scale.click();
  await scale.fill("20");
  await scale.press("Escape");
  console.log(`after Escape: ${await w.inputValue()} × ${await h.inputValue()}`);
  await expect(w).toHaveValue("600");
  await expect(h).toHaveValue("700");
});

// ── Q7 Light and dark ───────────────────────────────────────────────────────

for (const theme of ["light", "dark"] as const) {
  test(`Q7 ${theme} at 1280×800: Resize & Compress, Brush, Canvas Size`, async ({ page }) => {
    await boot(page, { width: 1280, height: 800 });
    await page.evaluate((t) => {
      document.documentElement.classList.toggle("dark", t === "dark");
      document.documentElement.style.colorScheme = t;
    }, theme);
    for (const [chap, name] of [["Enhance", "Resize & Compress"], ["Create", "Brush"], ["Edit", "Canvas Size"]] as const) {
      await tile(page, chap, name);
      await page.screenshot({ path: join(SHOTS, `q7-${theme}-${name.replace(/\W+/g, "-").toLowerCase()}.png`) });
    }
  });
}

// ── Q8 Marketing ────────────────────────────────────────────────────────────

test.describe("Q8 marketing", () => {
  test.skip(!MARKETING, "QC_MARKETING_URL not set");

  /** WCAG relative luminance of an `rgb(…)` / `color(srgb …)` string. */
  const contrastIn = (page: Page, selectorColor: string) =>
    page.evaluate((ink3) => {
      const toRgb = (c: string) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const ctx = cv.getContext("2d")!;
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return [d[0], d[1], d[2], d[3] / 255];
      };
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ink = toRgb(ink3);
      const bgOf = (el: Element | null): number[] => {
        for (let e = el; e; e = e.parentElement) {
          const c = toRgb(getComputedStyle(e).backgroundColor);
          if (c[3] > 0.99) return c;
        }
        return toRgb(getComputedStyle(document.body).backgroundColor);
      };
      const out: { text: string; ratio: number }[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
        // Text a person sees now: rendered, and not part of a decorative
        // (aria-hidden) figure. The closed menu sheet is checked on its own.
        if (!el.getClientRects().length || el.closest('[aria-hidden="true"]') || getComputedStyle(el).visibility === "hidden") continue;
        const c = toRgb(getComputedStyle(el).color);
        if (Math.abs(c[0] - ink[0]) > 1 || Math.abs(c[1] - ink[1]) > 1 || Math.abs(c[2] - ink[2]) > 1) continue;
        const bg = bgOf(el);
        const [a, b] = [lum(c), lum(bg)].sort((x, y) => y - x);
        out.push({ text: el.textContent!.trim().slice(0, 40), ratio: (a + 0.05) / (b + 0.05) });
      }
      return out;
    }, selectorColor);

  test("every internal link on every page resolves; ink-3 text is AA on its real background", async ({ page }) => {
    test.setTimeout(900_000);
    await blockExternal(page);
    const seen = new Set<string>(["/"]);
    const queue = ["/"];
    const broken: string[] = [];
    const lowContrast: string[] = [];
    let ink3Checked = 0;
    while (queue.length) {
      const path = queue.shift()!;
      const res = await page.goto(MARKETING + path);
      if (!res || res.status() >= 400) {
        broken.push(`${path} → ${res?.status()}`);
        continue;
      }
      // The SPA's 404 page answers 200: a page that says so is broken too.
      if (await page.getByRole("heading", { name: /not found|404/i }).count()) broken.push(`${path} → NotFound page`);
      const ink3 = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-ink-3").trim());
      for (const c of await contrastIn(page, ink3)) {
        ink3Checked += 1;
        if (c.ratio < 4.5) lowContrast.push(`${path}: "${c.text}" ${c.ratio.toFixed(2)}:1`);
      }
      const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")!));
      for (const href of hrefs) {
        if (!href.startsWith("/") || href.startsWith("//")) continue;
        const clean = href.split("#")[0].split("?")[0] || "/";
        if (/\.[a-z0-9]+$/i.test(clean) && !/\.html$/i.test(clean)) {
          if (seen.has(clean)) continue;
          seen.add(clean);
          const r = await page.request.get(MARKETING + clean);
          if (r.status() >= 400) broken.push(`${path} → ${clean} ${r.status()}`);
          continue;
        }
        if (!seen.has(clean)) {
          seen.add(clean);
          queue.push(clean);
        }
      }
    }
    console.log(`pages and files visited: ${seen.size}; ink-3 text nodes checked: ${ink3Checked}`);
    expect(broken, broken.join("\n")).toEqual([]);
    expect(lowContrast, lowContrast.join("\n")).toEqual([]);
  });

  test("the open menu sheet's section counts (Main 3, Tools 9, Learn 8) are AA", async ({ page }) => {
    // Found by this QC: ink-3 is 4.39:1 on --color-paper-3, where the sheet's
    // 11 px counts sit. Not a regression (ink-3 was 58% before 12-10, lower);
    // PARKING_LOT 12-12.
    test.fail(true, "known on master 4f1ae868: ink-3 on paper-3 is 4.39:1");
    await blockExternal(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(MARKETING + "/");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.locator(".nav-sheet__section-head span").first()).toBeVisible();
    await page.screenshot({ path: join(SHOTS, "q8-marketing-menu-sheet-390.png") });
    const ink3 = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-ink-3").trim());
    const counts = (await contrastIn(page, ink3)).filter((c) => /^\d+$/.test(c.text));
    console.log(`menu sheet counts: ${counts.map((c) => `${c.text} ${c.ratio.toFixed(2)}:1`).join(", ")}`);
    expect(counts.length).toBeGreaterThan(0);
    for (const c of counts) expect(c.ratio, `"${c.text}"`).toBeGreaterThanOrEqual(4.5);
  });

  test("Voice on the pages #590 put it on, and the Beta card matches Settings › Beta", async ({ page }) => {
    await blockExternal(page);
    // #590: /features (a Voice commands (Beta) card), the home page's tool run,
    // the Pricing row, Architecture's optional half, /in-the-works and the
    // privacy policy.
    const missing: string[] = [];
    for (const path of ["/features", "/", "/pricing", "/architecture", "/in-the-works", "/privacy-policy"]) {
      await page.goto(MARKETING + path);
      const text = await page.locator("body").innerText();
      if (!/Voice/.test(text)) missing.push(path);
    }
    expect(missing, `pages without Voice: ${missing.join(", ")}`).toEqual([]);

    await page.goto(MARKETING + "/features");
    await expect(page.getByText(/Voice commands \(Beta\)/).first()).toBeVisible();
    const card = page.locator("article, li, section, div").filter({ has: page.getByText("Beta features", { exact: true }) }).last();
    const cardText = await card.innerText();
    console.log(`marketing Beta card: ${cardText.replace(/\s+/g, " ").slice(0, 600)}`);
    await page.screenshot({ path: join(SHOTS, "q8-marketing-features.png"), fullPage: false });

    // The app's own list: Settings › Beta, one heading per switch.
    await boot(page, { width: 1440, height: 900 });
    await page.getByRole("button", { name: "Settings", exact: true }).first().click();
    await page.getByRole("tab", { name: /Beta/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Beta features" })).toBeVisible();
    const switches = (await dialog.getByRole("heading").allInnerTexts())
      .map((t) => t.trim())
      .filter((t) => t && !/^(beta features|settings)$/i.test(t));
    console.log(`app Settings › Beta (${switches.length}): ${switches.join(" · ")}`);
    await page.screenshot({ path: join(SHOTS, "q8-app-settings-beta.png") });
    expect(cardText).toMatch(/Voice commands are Beta too/);
    // Nine in the Beta pane, plus Voice commands, whose switch the card says
    // is Beta but on by default.
    expect(switches.filter((t) => !/^voice commands/i.test(t)).length, "the card names nine switches").toBe(9);
  });
});
