#!/usr/bin/env node
// Prints /design-system, both tabs, to public/design-system.pdf: the "Download
// it as a PDF" button in the page's "Take it with you" box.
//
//   pnpm -C marketing run build                        first: it prints the built site
//   node marketing/scripts/gen-design-system-pdf.mjs   writes the PDF
//   node marketing/scripts/gen-design-system-pdf.mjs --html <file>
//        also writes the same two tabs as one self-contained HTML file (CSS,
//        fonts and images inlined), each tab a `.ds-sheet`, for a Figma
//        import: html_to_figma with cssSelector ".ds-sheet" makes one frame
//        per tab.
//
// Committed, not built, for the reason gen-og-images.mjs gives: a deploy
// should not download a browser to redraw one file. Re-run it after a change to
// the page or to data/designSystem.ts, and commit the PDF with the change.
//
// It serves dist/ with vite's preview server, opens each tab the way a reader
// does (a click on its tile), lifts out the opening and the tab's sections, and
// lays the two tabs one after the other on one page with the site's own
// stylesheet. The page is 1280px wide so the desktop layout prints, and a box,
// a card or a table row never splits across a page break.
//
// The `page.evaluate` bodies run IN THE PAGE, not in Node; these are the
// browser names they use, and only in those bodies.
/* global document, getComputedStyle, FileReader, location */
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const marketing = resolve(here, "..");
const OUT = join(marketing, "public", "design-system.pdf");
// Where a link to this site points in the PDF: the public site, never the
// preview server it was printed from.
const SITE_URL = "https://imagehorse.app";
const htmlAt = process.argv.indexOf("--html");
const htmlArg = htmlAt > 0 ? process.argv[htmlAt + 1] : undefined;
if (htmlAt > 0 && (!htmlArg || htmlArg.startsWith("--"))) {
  console.error("usage: gen-design-system-pdf.mjs [--html <file>]   (--html needs a file name)");
  process.exit(1);
}
const HTML_OUT = htmlArg ? resolve(htmlArg) : null;

if (!existsSync(join(marketing, "dist", "design-system", "index.html"))) {
  console.error("gen-design-system-pdf prints the built site: pnpm -C marketing run build first.");
  process.exit(1);
}

let chromium, preview;
try {
  ({ chromium } = await import("@playwright/test"));
  ({ preview } = await import("vite"));
} catch {
  console.error("gen-design-system-pdf needs the repo's dev dependencies: pnpm install at the root.");
  process.exit(1);
}

const server = await preview({ root: marketing, logLevel: "silent", preview: { port: 0, open: false } });
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

const WIDTH = 1280;
// Print-only rules, added to the page that is printed.
const PRINT_CSS = `
  .ih-header, .ih-footer, .pf-banner, .ih-skip, .skip { display: none !important; }
  .ds-sheet + .ds-sheet { break-before: page; }
  .ds-sheet .ih-open__tiles { display: none; }
  .ds-sheet .ih-open { grid-template-areas: "lead lede" "take take"; }
  .ds-sheet .ih-open__take { max-width: 26rem; justify-self: end; }
  .dt-sec__side, .dt-card, .dt-box, .dt-specimen, .dt-sheet, .dt-cmp tr, .dt-rules li, .dt-five li, .dt-sw, .ih-take { break-inside: avoid; }
  .dt-sub { break-after: avoid; }
  .ds-sheet__tab { padding: 24px var(--page-gutter) 0; font: 700 var(--text-xs) var(--font-outlier); letter-spacing: .08em; text-transform: uppercase; color: oklch(44% 0.17 45); }
`;

try {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 1000 } });
  await page.emulateMedia({ media: "screen", reducedMotion: "reduce" });

  const sheets = [];
  for (const [label, hash, key] of [["The editor", "", "editor"], ["This site", "#site", "site"]]) {
    await page.goto(`${base}/design-system${hash}`, { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: label }).click();
    await page.waitForFunction((l) => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.includes(l), label);
    sheets.push(
      await page.evaluate(
        ({ l, key, site }) => {
          const opening = document.querySelector("header.ih-open");
          const panel = document.querySelector('[role="tabpanel"]');
          if (!opening || !panel) throw new Error("the page has no opening or tab panel");
          const sheet = document.createElement("section");
          sheet.className = "ds-sheet";
          sheet.dataset.tab = l;
          sheet.innerHTML = `<p class="ds-sheet__tab">Image Horse design system · ${l}</p>`;
          sheet.append(opening.cloneNode(true), panel.cloneNode(true));
          // Both tabs end up on one page, and some sections share a kicker
          // ("Color", "Type"), so their heading ids would collide: each id,
          // and everything that points at it, gets the tab's name in front.
          const ids = new Set([...sheet.querySelectorAll("[id]")].map((n) => n.id));
          for (const n of sheet.querySelectorAll("[id]")) n.id = `${key}-${n.id}`;
          for (const attr of ["aria-labelledby", "aria-controls", "aria-describedby", "for"]) {
            for (const n of sheet.querySelectorAll(`[${attr}]`)) {
              n.setAttribute(attr, n.getAttribute(attr).split(/\s+/).map((id) => (ids.has(id) ? `${key}-${id}` : id)).join(" "));
            }
          }
          // A link to this site goes to the public site, not the preview
          // server; an in-page link follows its renamed target.
          for (const a of sheet.querySelectorAll("a[href]")) {
            const raw = a.getAttribute("href");
            if (raw.startsWith("#")) {
              if (ids.has(raw.slice(1))) a.setAttribute("href", `#${key}-${raw.slice(1)}`);
              continue;
            }
            const url = new URL(raw, location.href);
            if (url.origin === location.origin) a.setAttribute("href", site + url.pathname + url.search + url.hash);
          }
          return sheet.outerHTML;
        },
        { l: label, key, site: SITE_URL },
      ),
    );
  }

  // One page with both tabs, under the site's own stylesheet.
  await page.evaluate(
    ({ html, css }) => {
      const main = document.querySelector("main") ?? document.body;
      main.innerHTML = html;
      // The root is the site's dark paper; the page's own paper is the
      // cream board. Margins and the last page's tail take the cream.
      const cream = getComputedStyle(document.querySelector(".board--cream") ?? document.body).backgroundColor;
      const style = document.createElement("style");
      style.textContent = `${css}\n:root { color-scheme: light !important; }\nhtml, body { background: ${cream} !important; }`;
      document.head.append(style);
      document.title = "Image Horse — Design System";
    },
    { html: sheets.join(""), css: PRINT_CSS },
  );
  await page.evaluate(() => document.fonts.ready);
  // Lazy images load before the page is printed.
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = "eager";
    await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)))));
  });

  await page.pdf({ path: OUT, width: `${WIDTH}px`, height: `${Math.round(WIDTH * 1.4142)}px`, printBackground: true, margin: { top: "32px", bottom: "32px" } });
  console.log(`wrote ${OUT}`);

  if (HTML_OUT) {
    const html = await page.evaluate(async () => {
      const toData = async (url) => {
        const blob = await (await fetch(url)).blob();
        return await new Promise((r) => {
          const fr = new FileReader();
          fr.onload = () => r(fr.result);
          fr.readAsDataURL(blob);
        });
      };
      // Every rule the page is drawn with, its url()s made data: URLs.
      let css = "";
      for (const sheet of document.styleSheets) {
        let rules;
        try {
          rules = sheet.cssRules;
        } catch {
          continue;
        }
        for (const rule of rules) {
          let text = rule.cssText;
          for (const m of [...text.matchAll(/url\("?([^")]+)"?\)/g)]) {
            if (m[1].startsWith("data:")) continue;
            const abs = new URL(m[1], sheet.href ?? location.href).href;
            text = text.replace(m[0], `url("${await toData(abs)}")`);
          }
          css += text + "\n";
        }
      }
      for (const img of document.querySelectorAll("img")) {
        img.removeAttribute("srcset");
        img.src = await toData(img.currentSrc || img.src);
      }
      // The page as it stands, its scripts and stylesheet links swapped for
      // the one inlined sheet, so the wrappers the styles hang on survive.
      const doc = document.documentElement.cloneNode(true);
      doc.querySelectorAll("script, link[rel=stylesheet], link[rel=modulepreload], link[rel=preload], style").forEach((n) => n.remove());
      const style = document.createElement("style");
      style.textContent = css;
      doc.querySelector("head").append(style);
      return "<!DOCTYPE html>" + doc.outerHTML;
    });
    writeFileSync(HTML_OUT, html);
    console.log(`wrote ${HTML_OUT} (${Math.round(html.length / 1024)} KB)`);
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
