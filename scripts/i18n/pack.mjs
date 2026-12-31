#!/usr/bin/env node
// pnpm i18n:pack — everything a native reader needs, in docs/i18n: every line
// with its English and where it shows, and a picture of every page and panel.
//
//   review-<lang>.md         how to send corrections, the words to settle, the
//                            most-seen lines, then the list of parts
//   review-<lang>-<n>.md     the rest (one file would be too long to open)
//   shots/<lang>/*.webp      the pictures
//
// About three minutes: it builds the website if needed, runs the walk of
// e2e/i18n-fit.spec.ts (the editor and the phone app) and visits every
// translated page. Run it again when the words have changed.
//   --keep <folder>   keep the walk's PNGs there, and reuse them if they exist
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { allLines, idOf, voiceLines } from "./lines.mjs";
import { partsOf, review, whereOf } from "./pack-rules.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const OUT = join(ROOT, "docs", "i18n");
const SITE = "http://127.0.0.1:4392";
const LANGS = { es: "Spanish", fr: "French" };
const MAX_MB = 20;

const keep = process.argv.indexOf("--keep");
const raw = keep > 0 ? process.argv[keep + 1] : mkdtempSync(join(tmpdir(), "i18n-pack-"));
const launch = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};
const must = (what, cmd, args, env = {}) => {
  console.log(what);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${what}: failed (${cmd} ${args.join(" ")})`);
};

async function photographSite() {
  must("Building the website…", "pnpm", ["-C", "marketing", "run", "build"]);
  const server = spawn("pnpm", ["-C", "marketing", "exec", "vite", "preview", "--host", "127.0.0.1", "--port", "4392", "--strictPort"], { cwd: ROOT, stdio: "ignore", detached: true });
  const browser = await chromium.launch(launch);
  try {
    const up = async () => (await fetch(SITE).catch(() => null))?.ok;
    for (let i = 0; i < 100 && !(await up()); i++) await new Promise((r) => setTimeout(r, 200));
    const sitemap = await (await fetch(`${SITE}/sitemap.xml`)).text();
    const paths = [...sitemap.matchAll(/<loc>https:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1])
      // A post's body is a component, not lines (lines.mjs), so there is nothing to look up in its picture.
      .filter((p) => /^\/(es|fr)(\/(?!blog\/)|$)/.test(p));
    console.log(`Photographing ${paths.length} pages…`);
    const visit = async () => {
      const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
      await ctx.route("**/*", (r) => (/^(data|blob):/.test(r.request().url()) || r.request().url().startsWith(SITE) ? r.continue() : r.abort()));
      const page = await ctx.newPage();
      for (let path = paths.shift(); path; path = paths.shift()) {
        await page.goto(SITE + path, { waitUntil: "load" });
        const words = await page.evaluate(() => {
          for (const d of document.querySelectorAll("details")) d.open = true;
          return [
            document.title,
            document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
            document.body.innerText,
            ...[...document.querySelectorAll("body *")].flatMap((el) => [
              ...[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent),
              ...["aria-label", "title", "placeholder", "alt"].map((a) => el.getAttribute(a) ?? ""),
            ]),
          ].map((w) => w.replace(/\s+/g, " ").trim()).filter(Boolean);
        });
        const [, lang, rest] = path.match(/^\/(es|fr)\/?(.*)$/);
        const name = `site-${rest ? rest.replaceAll("/", "-") : "home"}`;
        mkdirSync(join(raw, lang), { recursive: true });
        await page.screenshot({ path: join(raw, lang, `${name}.png`), fullPage: true, animations: "disabled" });
        writeFileSync(join(raw, lang, `${name}.json`), JSON.stringify({ surface: "site", place: `/${rest}`, words }));
      }
      await ctx.close();
    };
    await Promise.all([visit(), visit(), visit()]);
  } finally {
    await browser.close();
    process.kill(-server.pid);
  }
}

/** PNG to WebP in the browser that is already here, a whole page at 960 px wide. */
async function shrink() {
  const browser = await chromium.launch(launch);
  const page = await browser.newPage();
  for (const lang of Object.keys(LANGS)) {
    rmSync(join(OUT, "shots", lang), { recursive: true, force: true });
    mkdirSync(join(OUT, "shots", lang), { recursive: true });
    for (const file of readdirSync(join(raw, lang)).filter((f) => f.endsWith(".png"))) {
      const webp = await page.evaluate(async ([png, wide]) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
        // WebP stops at 16383 px a side.
        const scale = Math.min(1, wide / image.width, 16383 / image.height);
        const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", 0.45).split(",")[1];
      }, [readFileSync(join(raw, lang, file), "base64"), file.startsWith("site-") ? 960 : 1440]);
      writeFileSync(join(OUT, "shots", lang, file.replace(/png$/, "webp")), Buffer.from(webp, "base64"));
    }
  }
  await browser.close();
}

if (!existsSync(join(raw, "es"))) {
  // One browser job at a time: both want the whole machine.
  await photographSite();
  must("Walking the editor…", "pnpm", ["exec", "playwright", "test", "e2e/i18n-fit.spec.ts", "--project=chromium", "--trace", "off", "-g", "(es|fr) (at 1440|on a phone)"], { I18N_SHOTS: raw });
}
await shrink();

const shots = Object.keys(LANGS).flatMap((l) => readdirSync(join(OUT, "shots", l)).map((f) => statSync(join(OUT, "shots", l, f)).size));
const mb = shots.reduce((a, b) => a + b, 0) / 1e6;
const committed = mb <= MAX_MB;

const { GLOSSARY } = await import("../../shared/i18n/glossary.ts");
const { GLOSSARY_ALLOWED } = await import("../../shared/i18n/glossaryAllowed.ts");
const lines = [...(await allLines()), ...(await voiceLines())];
for (const [lang, language] of Object.entries(LANGS)) {
  for (const f of readdirSync(OUT)) if (new RegExp(`^review-${lang}(-\\d+)?\\.md$`).test(f)) rmSync(join(OUT, f));
  const places = readdirSync(join(raw, lang)).filter((f) => f.endsWith(".json")).map((f) => ({ shot: `shots/${lang}/${f.replace(/json$/, "webp")}`, ...JSON.parse(readFileSync(join(raw, lang, f), "utf8")) }));
  const mine = lines.filter((l) => l[lang] !== undefined);
  const where = whereOf(mine, lang, places);
  const settle = GLOSSARY_ALLOWED.filter((g) => g.locale === lang && g.says).map((g) => ({ term: g.term, word: GLOSSARY[g.term][lang].word, says: g.says, lines: g.lines }));
  const parts = partsOf(mine, where);
  review({ lang, language, parts, where, settle, committed }).forEach((text, i) => writeFileSync(join(OUT, i ? `review-${lang}-${i + 1}.md` : `review-${lang}.md`), text));
  console.log(`${language}: ${mine.length} lines in ${parts.length} files; ${mine.filter((l) => where.get(idOf(l))?.shot).length} have a picture.`);
}
console.log(`${shots.length} pictures, ${mb.toFixed(1)} MB${committed ? "" : `: over ${MAX_MB} MB, so don't commit them`}.`);
if (keep < 0) rmSync(raw, { recursive: true });
