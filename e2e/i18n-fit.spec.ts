import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { editorES } from "../shared/i18n/editor/es";
import { editorFR } from "../shared/i18n/editor/fr";
import { withoutTags } from "../shared/i18n/without-tags";

// Spanish and French fit their boxes: every tool panel with its sections open,
// every Settings tab, the top bar's menus and panes, the canvas menu, the help
// sheets, and the phone app. A label may wrap; it may not be cut, end in an
// ellipsis, or run past its box.
//
// One page per language and width, and the places in a loop on it, because
// starting the editor costs more than looking at a panel. A photo's name is the
// person's own word and may be cut.
//
// `pnpm i18n:pack` runs the same walk with I18N_SHOTS set, to photograph every
// place for the reviewer and note which words are in it. The gate never sets it.

type Words = Record<string, string | undefined>;
const LANGS = [
  { lang: "es", locale: "es-ES", words: editorES as Words },
  { lang: "fr", locale: "fr-FR", words: editorFR as Words },
];
const FIXTURES = ["sky-building.png", "checker.png"].map((f) => join(__dirname, "fixtures", f));

// Read from the app's own lists, so a new tool or tab is swept the day it lands.
const source = (path: string) => readFileSync(join(__dirname, "..", "app", "src", path), "utf8");
const TOOLS = (() => {
  const ids: string[] = [];
  let group = "";
  for (const [, indent, id] of source("features/tools/toolGroups.ts").matchAll(/^( {2}| {6})id: "([\w-]+)",$/gm)) {
    if (indent!.length === 2) group = id!;
    else ids.push(`${group}/${id}`);
  }
  return ids;
})();
const TABS = [...source("features/routing/routes.ts").matchAll(/^ {2}\w+: "settings\.tab\.(\w+)",$/gm)].map((m) => m[1]!);

/** Cut off when the sweep was written (docs/PARKING_LOT.md, 12-31-2026). The
 *  sweep passes over them and a `fixme` below stands for each; take a line out
 *  of both when its row is fixed. */
const KNOWN = ["tools.perspective.status.layer"];

/** Every label on screen that doesn't fit, as `what|label`. */
const look = (page: Page) =>
  page.evaluate(() => {
    const found = new Set<string>();
    const label = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 70);
    if (document.documentElement.scrollWidth > innerWidth) found.add("the page scrolls sideways|");
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const own = n.parentElement!;
      if (!n.textContent!.trim() || own.closest("[aria-hidden=true],.sr-only,svg,script,style,select,textarea,[inert]")) continue;
      range.selectNodeContents(n);
      const text = range.getBoundingClientRect();
      if (text.width < 2 || !own.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      // Up to the first thing that scrolls: what is past its edge can be reached.
      for (let el: HTMLElement | null = own; el && el !== document.body; el = el.parentElement) {
        const s = getComputedStyle(el);
        if (/auto|scroll/.test(s.overflowX)) break;
        if (s.display === "inline" || s.display === "contents") continue;
        const box = el.getBoundingClientRect();
        if (box.width < 2) break;
        const clips = /hidden|clip/.test(s.overflowX);
        if (el === own && el.scrollWidth > el.clientWidth + 1) { found.add(`${clips ? "cut off" : "wider than its box"}|${label(own)}`); break; }
        if ((clips || el.matches("button,a")) && (text.right > box.right + 1 || text.left < box.left - 1)) { found.add(`${clips ? "cut off" : "runs out of its button"}|${label(own)}`); break; }
      }
    }
    return [...found];
  });

/** The words on screen have stopped changing. */
async function settled(page: Page) {
  let last = "";
  await expect.poll(async () => {
    const now = await page.evaluate(() => document.body.innerText + document.querySelectorAll("[aria-busy=true]").length);
    const same = now === last;
    last = now;
    return same;
  }, { intervals: [60, 60, 60, 100] }).toBe(true);
}

const SHOTS = process.env.I18N_SHOTS;

/** For the reviewer's pack: what the place looks like, and every word in it. */
async function photograph(page: Page, place: string) {
  const { lang, width, words } = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    width: innerWidth,
    words: [
      document.body.innerText,
      ...[...document.querySelectorAll("body *")].flatMap((el) => [
        ...[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!),
        ...["aria-label", "title", "placeholder"].map((a) => el.getAttribute(a) ?? ""),
      ]),
    ].map((w) => w.replace(/\s+/g, " ").trim()).filter(Boolean),
  }));
  const name = `${width === 360 ? "phone" : "editor"}-${place.replace(/^topbar\./, "").replace(/[^a-z-]+/g, "-")}`;
  mkdirSync(join(SHOTS!, lang), { recursive: true });
  await page.screenshot({ path: join(SHOTS!, lang, `${name}.png`), animations: "disabled" });
  writeFileSync(join(SHOTS!, lang, `${name}.json`), JSON.stringify({ surface: "editor", place, words }));
}

/** Looks at a place, and again until what it saw is no longer an animation's. */
async function sweep(page: Page, words: Words, found: string[], place: string) {
  await settled(page);
  if (SHOTS) await photograph(page, place);
  let cut = await look(page);
  for (let again = 0; cut.length && again < 4; again++) {
    await page.waitForTimeout(150);
    const now = new Set(await look(page));
    cut = cut.filter((c) => now.has(c));
  }
  const known = KNOWN.map((key) => withoutTags(words[key]!).split("{")[0]!);
  for (const c of cut) {
    const label = c.slice(c.indexOf("|") + 1);
    if (!/^(sky-building|checker)(\.png)?$/.test(label) && !known.some((k) => label.startsWith(k))) found.push(`${place}|${c}`);
  }
}

async function offline(page: Page) {
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(u.hostname) || ["blob:", "data:"].includes(u.protocol) ? route.continue() : route.abort();
  });
}

test("the lists this sweep reads are still where it reads them", () => {
  expect(TOOLS.length).toBeGreaterThan(40);
  expect(TABS.length).toBeGreaterThan(14);
});

test("the sweep sees a cut label, an ellipsis, and words past a button's edge", async ({ page }) => {
  await page.setContent(`<style>* { font: 16px monospace; white-space: nowrap }</style>
    <p style="width:60px; overflow:hidden">Cut by its own box</p>
    <p style="width:60px; overflow:hidden; text-overflow:ellipsis">Ends in dots here</p>
    <button style="width:60px; padding:0"><span>Out of its button</span></button>
    <div style="width:60px; overflow:hidden"><b>Cut by a parent</b></div>
    <div style="width:60px; overflow:auto"><b>Can be scrolled to</b></div>
    <p style="width:60px; white-space:normal">May wrap onto lines</p>`);
  const labels = (await look(page)).map((c) => c.split("|")[1]);
  expect(labels).toEqual(["Cut by its own box", "Ends in dots here", "Out of its button", "Cut by a parent"]);
});

for (const { lang, locale, words } of LANGS) {
  test.describe(lang, () => {
    test.use({ locale, reducedMotion: "reduce" });

    for (const width of [1024, 1440]) {
      test(`${lang} at ${width}: nothing in the editor is cut off`, async ({ page }) => {
        await offline(page);
        // A headless browser can't hear: this recognizer always hears "help".
        await page.addInitScript(() => {
          localStorage.setItem("image-horse-voice-online-note", "1");
          class Hears {
            onstart?: () => void; onresult?: (e: unknown) => void; onend?: () => void;
            start() {
              this.onstart?.();
              setTimeout(() => { this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: "what can I say" }], { isFinal: true })] }); this.onend?.(); }, 50);
            }
            stop() {}
            abort() { this.onend?.(); }
          }
          (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = Hears;
        });
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/");
        await page.locator('input[type="file"]').first().setInputFiles(FIXTURES);
        const canvas = page.locator("canvas.main-canvas");
        await expect(canvas).toBeVisible();
        const found: string[] = [];
        // At 1275 px and under, the dock greets once with a notice.
        if (width <= 1275) {
          await sweep(page, words, found, "notice");
          await page.getByRole("button", { name: words["notice.compact.confirm"], exact: true }).click();
        }
        const go = (hash: string) => page.evaluate((h) => { location.hash = h; }, hash);
        const options = page.getByRole("region", { name: words["commands.toolbar.options"], exact: true });
        // An address set before the editor listens goes nowhere.
        await expect(async () => {
          await go("#/edit/crop");
          await go(`#/${TOOLS[0]}`);
          await expect(options.locator('button[aria-pressed="true"]').first()).toBeVisible({ timeout: 1000 });
        }).toPass();

        for (const tool of TOOLS) {
          await go(`#/${tool}`);
          await settled(page);
          const folded = options.locator('button[aria-expanded="false"]:not([aria-haspopup]):visible');
          for (let left = await folded.count(); left > 0; left--) await folded.first().click();
          await sweep(page, words, found, tool);
        }

        // The color picker, from the + after a tool's swatches.
        await go("#/create/brush");
        const dialog = page.getByRole("dialog");
        await options.locator('button[aria-haspopup="dialog"]:visible').first().click();
        await expect(dialog).toBeVisible();
        await sweep(page, words, found, "color picker");
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);

        await go("#/select/rectangle");
        const menu = page.locator("[data-canvas-menu]");
        await expect(async () => {
          await canvas.click({ button: "right", position: { x: 300, y: 300 }, timeout: 1000 });
          await expect(menu).toBeVisible({ timeout: 1000 });
        }).toPass();
        await menu.getByRole("button", { name: words["canvas.menu.more"] }).click();
        await sweep(page, words, found, "canvas menu");
        await page.keyboard.press("Escape");

        for (const key of ["topbar.gallery", "topbar.review", "topbar.new", "topbar.export"]) {
          await page.getByRole("button", { name: words[key], exact: true }).first().click();
          await sweep(page, words, found, key);
          await page.keyboard.press("Escape");
        }
        // One picture dropped on an open photo: a layer, or the Gallery?
        await page.evaluate((b64) => {
          const dt = new DataTransfer();
          dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "checker.png", { type: "image/png" }));
          for (const type of ["dragenter", "dragover", "drop"]) window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
        }, readFileSync(FIXTURES[1]!, "base64"));
        await expect(dialog).toBeVisible();
        await sweep(page, words, found, "add an image");
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        // Voice last: its bubble stays a moment, and takes the first Escape.
        for (const [name, key] of [["shortcuts", "Alt+Slash"], ["command palette", "Alt+Comma"], ["voice help", "Alt+m"]] as const) {
          await page.keyboard.press(key);
          await expect(page.getByRole("dialog").first()).toBeVisible();
          await sweep(page, words, found, name);
          await page.keyboard.press("Escape");
          await expect(page.getByRole("dialog")).toHaveCount(0);
        }

        for (const tab of TABS) {
          await go(`#/settings/${tab}`);
          await sweep(page, words, found, `settings/${tab}`);
        }
        expect(found).toEqual([]);
      });
    }

    for (const key of KNOWN) test.fixme(`${lang}: ${key} is cut off`, () => {});

    test(`${lang} on a phone at 360: nothing in the gallery or Settings is cut off, and no engine`, async ({ page }) => {
      await offline(page);
      const engine: string[] = [];
      page.on("request", (r) => { if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) engine.push(r.url()); });
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto("/");
      const found: string[] = [];
      const notice = page.getByRole("button", { name: words["notice.mobile.confirm"], exact: true });
      await expect(notice).toBeVisible();
      await sweep(page, words, found, "notice");
      await notice.click();
      await expect(notice).toHaveCount(0);
      await sweep(page, words, found, "empty gallery");
      await page.locator('input[type="file"]').first().setInputFiles(FIXTURES);
      const photo = page.getByRole("button", { name: words["mobile.photo.view"]!.replace("{name}", "checker") });
      await expect(photo).toBeVisible();
      await sweep(page, words, found, "gallery");
      await photo.click();
      await expect(page.getByRole("button", { name: words["mobile.photo.download"], exact: true })).toBeVisible();
      await sweep(page, words, found, "one photo");
      await page.keyboard.press("Escape");
      await page.getByTitle(words["mobile.header.settings.tooltip"]!, { exact: true }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await sweep(page, words, found, "settings");
      expect(found).toEqual([]);
      expect(engine).toEqual([]);
    });
  });
}
