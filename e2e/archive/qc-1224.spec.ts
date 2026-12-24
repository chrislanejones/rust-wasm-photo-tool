import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { editorEnUS } from "../../shared/i18n/editor/en-US";
import { editorES } from "../../shared/i18n/editor/es";
import { editorFR } from "../../shared/i18n/editor/fr";
import { TOOL_IDS, SETTINGS_TABS } from "./qc-1224.places";

// QC 12-24-2026 (docs/qc/qc-1224.md): the editor in Spanish and French, logged
// out, on a production build. By hand, not in the suite.
//
//   L1  Every tool, every Settings tab, Gallery, Review, New, Export and the
//       help sheets, at 600, 1024 and 1440 px, plus the phone at 360: what
//       doesn't fit, raw keys, unfilled {variables} and what stays English.
//       US English runs too, as the control: a finding it shares is not a
//       translation bug. Each run writes what it saw to QC_OUT; the reader is
//       qc-1224-read.mjs.
//   L2  `?lang=` opens the editor in the site's language, a reload keeps it,
//       and it leaves the address bar.
//   L3  The bugs this found, each seen red. They are red until the bug is fixed.
//   L4  A toast in Spanish and French fits, at 600 and 1440 px.

test.setTimeout(150_000);
test.use({ actionTimeout: 5_000 });
const OUT = process.env.QC_OUT ?? "test-results/qc-1224";
const LANGS = [
  { lang: "en-US", locale: "en-US", words: editorEnUS },
  { lang: "es", locale: "es-ES", words: editorES },
  { lang: "fr", locale: "fr-FR", words: editorFR },
];
const BAR = ["topbar.gallery", "topbar.review", "topbar.tools", "topbar.new", "topbar.export"] as const;

async function offline(page: Page) {
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(u.hostname) || ["blob:", "data:"].includes(u.protocol) ? route.continue() : route.abort();
  });
}

/** What is on screen: its words, and what is cut off or runs over. */
const look = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element) => el.getBoundingClientRect();
    const seen = (el: Element) => { const r = box(el); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.opacity !== "0"; };
    const texts = new Set<string>();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      const text = n.textContent!.replace(/\s+/g, " ").trim();
      if (text && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) && !el.closest("svg,[lang]:not(html)")) texts.add(text);
    }
    for (const el of document.querySelectorAll("[aria-label],[title],[placeholder]")) {
      for (const a of ["aria-label", "title", "placeholder"]) { const v = el.getAttribute(a); if (v) texts.add(v); }
    }
    const wide = new Set<string>();
    const say = (el: Element) => (el as HTMLElement).innerText?.replace(/\s+/g, " ").trim().slice(0, 60);
    if (document.documentElement.scrollWidth > innerWidth) wide.add("page|scrolls sideways");
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      if (!seen(el) || !say(el) || el.closest("[aria-hidden=true],.sr-only")) continue;
      const s = getComputedStyle(el);
      if (/hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) wide.add(`cut off|${say(el)}`);
      if (el.matches("button,a,[role=radio],[role=tab],[role=menuitem]")) {
        if (s.display !== "inline" && el.clientWidth && el.scrollWidth > el.clientWidth + 1) wide.add(`wider than its button|${say(el)}`);
        const r = box(el);
        if (r.right > innerWidth + 1 && !el.closest("[data-scroll],.overflow-x-auto")) wide.add(`past the right edge|${say(el)}`);
      }
    }
    return { texts: [...texts], wide: [...wide] };
  });

for (const { lang, locale, words } of LANGS) {
  test.describe(lang, () => {
    test.use({ locale });
    for (const width of [600, 1024, 1440]) {
      test(`L1 ${lang} at ${width}`, async ({ page }) => {
        await offline(page);
        const errors: string[] = [];
        // The build has no sign-in keys, so Clerk never loads here.
        page.on("pageerror", (e) => { if (!/failed_to_load_clerk_js/.test(e.message)) errors.push(e.message); });
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/");
        const input = page.locator('input[type="file"]').first();
        const go = page.getByRole("button", { name: /^(Continue|Continuar|Continuer)$/ });
        if (width <= 1000) await go.click({ timeout: 30_000 });
        await input.waitFor({ state: "attached", timeout: 30_000 });
        await input.setInputFiles([join(__dirname, "..", "fixtures", "sky-building.png"), join(__dirname, "..", "fixtures", "checker.png")]);
        await page.locator("canvas.main-canvas").waitFor({ timeout: 30_000 });
        await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe(lang);
        const dir = join(OUT, `${lang}-${width}`);
        mkdirSync(dir, { recursive: true });
        const saw: Record<string, unknown> = {};
        const note = async (place: string) => {
          await page.waitForTimeout(250);
          saw[place] = await look(page);
          await page.screenshot({ path: join(dir, `${place.replaceAll("/", "-")}.png`), animations: "disabled" });
        };
        await note("start");
        for (const id of TOOL_IDS) {
          await page.evaluate((h) => { location.hash = h; }, `#/${id}`);
          await note(id);
        }
        // Batch covers the canvas: back to a tool that shows it.
        await page.evaluate(() => { location.hash = "#/select/rectangle"; });
        await page.waitForTimeout(400);
        // At 600 px the docked panel covers it.
        if (width > 1000) await page.locator("canvas.main-canvas").click({ button: "right", position: { x: 300, y: 300 } });
        await note("canvas-menu");
        await page.keyboard.press("Escape");
        for (const tab of SETTINGS_TABS) {
          await page.evaluate((h) => { location.hash = h; }, `#/settings/${tab}`);
          await note(`settings/${tab}`);
        }
        await page.keyboard.press("Escape");
        for (const key of BAR) {
          const name = words[key];
          const b = page.getByRole("button", { name, exact: true }).first();
          if (!(await b.isVisible().catch(() => false))) { saw[key] = { texts: [], wide: ["not shown|" + name] }; continue; }
          if (!(await b.click().then(() => true, () => false))) { saw[key] = { texts: [], wide: ["could not click|" + name] }; continue; }
          await note(key);
          await page.keyboard.press("Escape");
        }
        writeFileSync(join(dir, "words.json"), JSON.stringify(words));
        writeFileSync(join(dir, "saw.json"), JSON.stringify({ lang, width, errors, saw }));
        expect(errors).toEqual([]);
      });
    }

    test(`L1 ${lang} on a phone at 360: the phone app, and no engine`, async ({ page }) => {
      await offline(page);
      const engine: string[] = [];
      page.on("request", (r) => { if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) engine.push(r.url()); });
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto("/");
      await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe(lang);
      const dir = join(OUT, `${lang}-360`);
      mkdirSync(dir, { recursive: true });
      const saw: Record<string, unknown> = {};
      const note = async (place: string) => {
        await page.waitForTimeout(400);
        saw[place] = await look(page);
        await page.screenshot({ path: join(dir, `${place}.png`), animations: "disabled" });
      };
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible({ timeout: 30_000 });
      await note("notice");
      await dialog.getByRole("button").last().click();
      await expect(dialog).toHaveCount(0);
      await note("empty");
      await page.locator('input[type="file"]').first().setInputFiles([join(__dirname, "..", "fixtures", "sky-building.png"), join(__dirname, "..", "fixtures", "checker.png")]);
      await expect(page.locator("button img").first()).toBeVisible({ timeout: 30_000 });
      await note("grid");
      const buttons = page.getByRole("button");
      for (let i = 0; i < Math.min(await buttons.count(), 12); i++) {
        const b = buttons.nth(i);
        if (!(await b.isVisible())) continue;
        await b.click({ timeout: 3000 }).catch(() => {});
        await note(`button-${i}`);
        await page.keyboard.press("Escape");
      }
      writeFileSync(join(dir, "saw.json"), JSON.stringify({ lang, width: 360, errors: [], saw }));
      expect(engine).toEqual([]);
    });

    test(`L2 ?lang=${lang} from the site wins over an English browser, and lasts`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ locale: "en-US", baseURL });
      const page = await ctx.newPage();
      await offline(page);
      const at = () => page.evaluate(() => document.documentElement.lang);
      await page.goto(`/?lang=${lang}`);
      await expect.poll(at).toBe(lang);
      expect(page.url()).not.toContain("lang=");
      await page.reload();
      await expect.poll(at).toBe(lang);
      await ctx.close();
    });
  });
}

async function open(page: Page, width: number) {
  await offline(page);
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  if (width <= 1000) await page.getByRole("button", { name: /^(Continue|Continuar|Continuer)$/ }).click({ timeout: 30_000 });
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached", timeout: 30_000 });
  await input.setInputFiles([join(__dirname, "..", "fixtures", "sky-building.png"), join(__dirname, "..", "fixtures", "checker.png")]);
  await page.locator("canvas.main-canvas").waitFor({ timeout: 30_000 });
}

for (const { lang, locale, words } of LANGS.slice(1)) {
  test.describe(`${lang} bugs`, () => {
    test.use({ locale });

    test(`L3a ${lang}: the photo arrows in the Gallery bar are named in the language`, async ({ page }) => {
      await open(page, 1440);
      const batch = page.getByRole("toolbar", { name: words["commands.toolbar.subTools"]!.replace("{group}", words["commands.tool.batch"]!) });
      // An address set before the editor listens goes nowhere.
      await expect(async () => {
        await page.evaluate(() => { location.hash = "#/edit/crop"; location.hash = "#/batch/logo"; });
        await expect(batch).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 15_000 });
      await expect(page.getByTestId("photo-nav-bar")).toHaveAccessibleName(words["gallery.nav.group"]!);
    });

    test(`L3b ${lang}: the canvas menu's actions are not cut off`, async ({ page }) => {
      await open(page, 1440);
      await page.evaluate(() => { location.hash = "#/select/rectangle"; });
      await page.waitForTimeout(400);
      await page.locator("canvas.main-canvas").click({ button: "right", position: { x: 300, y: 300 } });
      await page.waitForTimeout(400);
      expect((await look(page)).wide.filter((w) => w.startsWith("cut off"))).toEqual([]);
    });

    for (const width of [600, 1440]) {
      test(`L4 ${lang} at ${width}: a toast fits`, async ({ page }, info) => {
        await open(page, width);
        await expect(async () => {
          await page.evaluate(() => {
            const dt = new DataTransfer();
            dt.items.add(new File(["x"], "notes.txt", { type: "text/plain" }));
            for (const type of ["dragenter", "dragover", "drop"]) window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
          });
          await expect(page.getByText(words["shell.toast.notAnImage"]!).first()).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 15_000 });
        const box = (await page.getByText(words["shell.toast.notAnImage"]!).first().boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        await page.screenshot({ path: info.outputPath("toast.png") });
      });
    }
  });
}
