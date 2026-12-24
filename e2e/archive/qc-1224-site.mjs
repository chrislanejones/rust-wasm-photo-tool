// QC 12-24-2026 (docs/qc/qc-1224.md): every translated page of the website, in
// every language. By hand, not in the suite, against a served production build:
//
//   pnpm -C marketing run build && pnpm -C marketing exec vite preview --host 127.0.0.1 --port 4391 --strictPort
//   node e2e/archive/qc-1224-site.mjs http://127.0.0.1:4391 out-folder
//
// A finding in es or fr that the English page has too, at the same width, is
// not counted as a language bug: it is printed with "(en too)".
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const [BASE = "http://127.0.0.1:4391", OUT = "qc-1224-site"] = process.argv.slice(2);
const SITE = "https://imagehorse.app";
const PREFIX = { en: "", "en-GB": "/en-gb", es: "/es", fr: "/fr" };
const WIDTHS = [360, 600, 1024, 1440];
mkdirSync(OUT, { recursive: true });

const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/");
const pages = locs.filter((p) => /^\/es(\/|$)/.test(p)).map((p) => p.replace(/^\/es/, "") || "/");
const at = (lang, page) => (PREFIX[lang] + (page === "/" ? "" : page)) || "/";
const problems = [];
const bad = (what) => problems.push(what);
const titles = {};

// 1. The head, as sent: title, <html lang>, canonical, hreflang, sitemap.
for (const page of pages) {
  for (const lang of Object.keys(PREFIX)) {
    const url = at(lang, page);
    const res = await fetch(BASE + url, { redirect: "manual" });
    const html = await res.text();
    if (res.status !== 200) bad(`${url}: status ${res.status}`);
    const one = (re) => html.match(re)?.[1];
    const title = one(/<title>([^<]*)<\/title>/);
    (titles[page] ??= {})[lang] = title;
    if (!title) bad(`${url}: no title`);
    if (one(/<html lang="([^"]+)"/) !== lang) bad(`${url}: <html lang> ${one(/<html lang="([^"]+)"/)}`);
    if (one(/<link rel="canonical" href="([^"]+)"/)?.replace(/\/$/, "") !== (SITE + url).replace(/\/$/, "")) bad(`${url}: canonical ${one(/<link rel="canonical" href="([^"]+)"/)}`);
    const alts = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/gi)].map((m) => [m[1], m[2].replace(/\/$/, "")]));
    for (const [l] of Object.entries(PREFIX)) if (alts[l] !== (SITE + at(l, page)).replace(/\/$/, "")) bad(`${url}: hreflang ${l} = ${alts[l]}`);
    if (alts["x-default"] !== (SITE + at("en", page)).replace(/\/$/, "")) bad(`${url}: x-default ${alts["x-default"]}`);
    if (!locs.includes(url)) bad(`${url}: not in the sitemap`);
  }
  for (const l of ["es", "fr"]) if (titles[page][l] === titles[page].en) bad(`${at(l, page)}: title is the English one: ${titles[page].en}`);
}
for (const l of ["es", "fr"]) {
  const slash = await fetch(`${BASE}/${l}/`, { redirect: "manual" });
  if (![301, 307, 308].includes(slash.status) || slash.headers.get("location") !== `/${l}`) bad(`/${l}/: ${slash.status} → ${slash.headers.get("location")}`);
  const lost = await fetch(`${BASE}/${l}/no-such-page`);
  if (lost.status !== 404) bad(`/${l}/no-such-page: ${lost.status}`);
}

// 2. In a browser: words, fit, errors, and an English line marked as English.
const readPage = () => {
  const seen = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.opacity !== "0"; };
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    const text = n.textContent.replace(/\s+/g, " ").trim();
    if (!text || !el || /^(SCRIPT|STYLE|NOSCRIPT|CODE|PRE)$/.test(el.tagName) || el.closest("code, pre, svg")) continue;
    texts.push({ text, lang: el.closest("[lang]")?.getAttribute("lang"), seen: seen(el) });
  }
  const name = (el) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(" ")[0]} "${(el.innerText ?? "").replace(/\s+/g, " ").slice(0, 50)}"`;
  const wide = [];
  if (document.documentElement.scrollWidth > innerWidth) wide.push(`the page scrolls sideways (${document.documentElement.scrollWidth} > ${innerWidth})`);
  for (const el of document.querySelectorAll("body *")) {
    if (!seen(el) || !el.innerText?.trim() || el.closest("[aria-hidden=true], .sr-only")) continue;
    const s = getComputedStyle(el);
    if (/hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) wide.push(`cut off: ${name(el)}`);
    if (/^(A|BUTTON)$/.test(el.tagName) && s.display !== "inline" && el.scrollWidth > el.clientWidth + 1 && el.clientWidth) wide.push(`text wider than its button: ${name(el)}`);
  }
  return { texts, wide: [...new Set(wide)] };
};
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const work = pages.flatMap((page) => [page]);
const words = {};
async function worker() {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  const tab = await ctx.newPage();
  let where = "";
  tab.on("pageerror", (e) => bad(`${where}: script error ${e.message}`));
  tab.on("console", (m) => m.type() === "error" && /hydrat|Minified React/i.test(m.text()) && bad(`${where}: ${m.text().slice(0, 120)}`));
  for (let page = work.shift(); page; page = work.shift()) {
    const en = {};
    for (const lang of ["en", "en-GB", "es", "fr"]) {
      where = at(lang, page);
      await tab.setViewportSize({ width: 1440, height: 900 });
      await tab.goto(BASE + where, { waitUntil: "load" });
      for (const width of WIDTHS) {
        await tab.setViewportSize({ width, height: 900 });
        await tab.waitForTimeout(120);
        let { texts, wide } = await tab.evaluate(readPage);
        // Still settling after the resize? Only what is there a second later counts.
        if (wide.length) {
          await tab.waitForTimeout(1000);
          const later = await tab.evaluate(readPage);
          wide = wide.filter((w) => later.wide.includes(w));
        }
        if (lang === "en") en[width] = { wide, texts: new Set(texts.map((t) => t.text)) };
        const mine = wide.filter((w) => !/sideways/.test(w) || !en[width].wide.some((e) => /sideways/.test(e)));
        const known = new Set(en[width].wide.map((w) => w.replace(/ ".*/, "")));
        for (const w of mine) if (lang !== "en") bad(`${where} @${width}: ${w}${known.has(w.replace(/ ".*/, "")) ? " (en too)" : ""}`);
        if (lang !== "en" && mine.some((w) => !known.has(w.replace(/ ".*/, "")))) await tab.screenshot({ path: `${OUT}/${lang}${page.replaceAll("/", "-")}-${width}.png`, fullPage: false });
        if (width !== 1440) continue;
        for (const { text, lang: l } of texts) {
          if (/\{[a-zA-Z]+\}/.test(text) || /^[a-z]+(\.[a-zA-Z0-9-]+){2,}$/.test(text) && !text.endsWith("imagehorse.app")) bad(`${where}: raw text ${text}`);
          if ((lang === "es" || lang === "fr") && !l?.startsWith("en") && en[width].texts.has(text) && /[a-z]{3}/i.test(text) && / /.test(text)) (words[`${lang}: ${text}`] ??= new Set()).add(page);
        }
      }
    }
  }
  await ctx.close();
}
await Promise.all([worker(), worker(), worker()]);

// 3. The picker, without scripts.
const still = await browser.newContext({ javaScriptEnabled: false });
const tab = await still.newPage();
await tab.goto(`${BASE}/es/pricing`);
await tab.locator(".ih-langs").getByRole("link", { name: /Français/ }).click();
if (new URL(tab.url()).pathname !== "/fr/pricing") bad(`the picker without scripts went to ${tab.url()}`);
await browser.close();

const report = [
  `${pages.length} pages × 4 languages, ${WIDTHS.join("/")} px`,
  "", `PROBLEMS (${problems.length})`, ...problems.sort(),
  "", "SAME AS THE ENGLISH PAGE AND NOT MARKED lang=en", ...Object.entries(words).map(([w, on]) => `${w}  [${[...on].slice(0, 4).join(" ")}${on.size > 4 ? ` +${on.size - 4}` : ""}]`).sort(),
].join("\n");
writeFileSync(`${OUT}/report.txt`, report);
console.log(report);
