#!/usr/bin/env node
/**
 * The Figma import kit: the five compact Enhance panels as editable SVG (plus
 * 2× PNG references) in both themes, and the editor's tokens as DTCG variable
 * files. For bringing the Figma file ("Image Horse — Design System") up to
 * the panels as they ship; it reads the running app, nothing else.
 *
 *   node scripts/figma-kit/export.mjs [--url http://localhost:4311/]
 *        [--photo e2e/fixtures/sky-building.png] [--out <dir>]
 *
 * Serve a production build first, the same one e2e uses:
 *
 *   node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/gate/e2e-server.mjs 4311
 *
 * PW_CHROMIUM_PATH picks the browser, as it does for e2e.
 *
 * Writes <out>/{svg,png,tokens,check}/, preview-contact-sheet.png and
 * README.md (scripts/figma-kit/kit-readme.md, filled in). <out> defaults to
 * a folder in the OS temp dir, so nothing lands in the repo.
 *
 * Every SVG is rendered back in Chromium and compared with its screenshot,
 * averaged over 4-CSS-px blocks so anti-aliasing washes out and missing ink
 * does not. The run fails if more than MAX_OFF of a frame's blocks are off,
 * so a panel change the vectorizer does not understand is caught here rather
 * than in Figma. A faithful export peaks at 1.2% (the sticky-Apply frame,
 * whose scroll fade is not drawn). Measured by breaking dom2svg.js: dropping
 * the fills, the icons or the text fails most frames; dropping the slider
 * thumbs fails one (2.0%), so a small loss can still pass. Only localhost is reachable from the pages it opens.
 */
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..", "..");
const { values: args } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:4311/" },
    photo: { type: "string", default: join(ROOT, "e2e", "fixtures", "sky-building.png") },
    out: { type: "string", default: join(tmpdir(), "image-horse-figma-kit") },
  },
});
const URL_ = args.url.endsWith("/") ? args.url : `${args.url}/`;
const OUT = resolve(args.out);
/** Share of 8×8-device-px blocks whose mean colour may be off by more than 24 (of 255). */
const MAX_OFF = 0.015;

const PANELS = [
  ["Resize & Compress", "resize-compress"],
  ["Adjustments", "adjustments"],
  ["Levels", "levels"],
  ["Presets", "presets"],
  ["AI", "ai"],
];
const VIEW = { width: 1280, height: 800 };
/** Short enough that Resize overflows and its Apply bar sticks (06.1 §12.3). */
const SHORT = { width: 1280, height: 650 };

const localOnly = (page) =>
  page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    const ok = ["localhost", "127.0.0.1"].includes(u.hostname) || ["blob:", "data:", "about:"].includes(u.protocol);
    return ok ? r.continue() : r.abort();
  });

// ── Tokens ──────────────────────────────────────────────────────────────────
// From marketing/src/data/editorTokens.ts, which is generated from
// app/src/styles.css and drift-tested against it.
function writeTokens() {
  const src = readFileSync(join(ROOT, "marketing", "src", "data", "editorTokens.ts"), "utf8");
  const tokens = JSON.parse(src.slice(src.indexOf("{"), src.lastIndexOf("}") + 1));
  const dir = join(OUT, "tokens");
  mkdirSync(dir, { recursive: true });

  const color = (v) => {
    let r, g, b, a = 1;
    v = v.trim();
    if (v.startsWith("#")) [r, g, b] = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
    else {
      const p = v.match(/rgba?\(([^)]+)\)/)[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      [r, g, b] = p;
      if (p.length > 3) a = p[3];
    }
    const hex = "#" + [r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
    const unit = (c) => Math.round((c / 255) * 1e4) / 1e4;
    return { $type: "color", $value: { colorSpace: "srgb", components: [unit(r), unit(g), unit(b)], alpha: a, hex } };
  };
  const GROUPS = {
    surface: ["bg-primary", "bg-secondary", "bg-tertiary", "bg-elevated", "background", "card", "popover", "muted", "accent-ui", "secondary"],
    text: ["text-primary", "text-secondary", "text-muted", "foreground", "card-foreground", "popover-foreground", "muted-foreground", "accent-ui-foreground", "secondary-foreground", "on-photo"],
    accent: ["accent", "accent-foreground", "accent-dim", "accent-glow", "primary", "primary-foreground", "primary-strong", "ring", "border-active"],
    line: ["border", "input", "focus-ring"],
    status: ["success", "warning", "destructive", "destructive-foreground", "destructive-strong", "confirm", "confirm-foreground", "confirm-danger", "compare-tint"],
  };
  const counts = {};
  for (const theme of ["light", "dark"]) {
    const t = tokens[theme];
    const Mode = theme[0].toUpperCase() + theme.slice(1);
    const doc = { $description: `Image Horse editor colors, ${Mode} mode, from app/src/styles.css. Import as the '${Mode}' mode of one collection.` };
    const seen = new Set();
    for (const [group, keys] of Object.entries(GROUPS)) {
      doc[group] = Object.fromEntries(keys.filter((k) => k in t).map((k) => [k, color(t[k])]));
      keys.forEach((k) => seen.add(k));
    }
    const rest = Object.entries(t).filter(([k]) => !seen.has(k));
    if (rest.length) doc.other = Object.fromEntries(rest.map(([k, v]) => [k, color(v)]));
    counts[theme] = Object.keys(t).length;
    writeFileSync(join(dir, `editor-color.${theme}.tokens.json`), JSON.stringify({ color: doc }, null, 2) + "\n");
  }

  const px = (value, $description) => ({ $type: "dimension", $value: { value, unit: "px" }, ...($description ? { $description } : {}) });
  const family = (s) => s.split(",").map((f) => f.trim().replace(/^"|"$/g, ""));
  // The panel measurements are 06.1 §12's; each names where the app keeps it.
  const base = {
    $description: "Image Horse editor: radius, type and the panel measurements (docs/06.1-UI-Consistency.md §12). One mode.",
    radius: Object.fromEntries(Object.entries(tokens.radius).map(([k, v]) => [k, px(parseFloat(v))])),
    font: {
      family: {
        sans: { $type: "fontFamily", $value: family(tokens.fonts.sans) },
        mono: { $type: "fontFamily", $value: family(tokens.fonts.mono), $description: "Panel titles, value boxes, kbd, status bar" },
      },
      size: { "2xs": px(10), xs: px(12), sm: px(14), base: px(16) },
    },
    panel: {
      "card-width-floating": px(260, "Floating Tools card (ToolsSidebar)"),
      "card-width-docked": px(252, "Docked box at 1000px wide or less (MASTER_BAR_CONTENT_BOX)"),
      "card-height-inset": px(60, "Floating card height is the window less this"),
      edge: px(16, "--spacing-panel: every panel edge"),
      "gap-regular": px(16, "ToolPanel: space between parts (§8)"),
      "gap-compact": px(12, "ToolPanel density=compact: the five Enhance panels (§12)"),
      "cluster-row-gap": px(8, "ControlCluster: between rows"),
      "value-box-width": px(48, "ScrubNumberField value box in a compact row"),
      "touch-target": px(44, "Least height for a tile or action row (min-h-11)"),
      "narrow-fallback": px(200, "Under this content width a row drops its track to a second line"),
      "rail-height-floating": px(136, "Chapter rail, tool rail and title, floating"),
      "rail-height-docked": px(132, "Same, docked"),
      "settings-floor": px(144, "SETTINGS_FLOOR_REM (9rem): least height for the settings body; the sticky Apply bar and the pinned histogram give way below it"),
      "histogram-min": px(144, "HistogramFooter: calc(33.333% - 13px) of the card, never under this"),
      "photo-footer-height": px(36, "PhotoFooter"),
      "body-bottom-padding": px(6, "Scroll body pb-1.5: Apply sits this far off the edge, stuck or not"),
    },
    statusbar: { height: px(36), gap: px(12, "Between the floating panels and the status bar") },
  };
  writeFileSync(join(dir, "editor-base.tokens.json"), JSON.stringify(base, null, 2) + "\n");
  return counts;
}

// ── Capture: 2× PNG + SVG of each panel ─────────────────────────────────────
async function capture(browser) {
  const dom2svg = readFileSync(join(HERE, "dom2svg.js"), "utf8");
  for (const d of ["png", "svg"]) mkdirSync(join(OUT, d), { recursive: true });
  const jobs = [];
  for (const theme of ["light", "dark"]) {
    for (const [name, slug] of PANELS) jobs.push({ theme, name, slug, view: VIEW });
    jobs.push({ theme, name: "Resize & Compress", slug: "resize-compress-short-window-sticky-apply", view: SHORT });
  }
  const files = [];
  let page = null;
  let key = "";
  for (const j of jobs) {
    const k = `${j.theme}-${j.view.width}x${j.view.height}`;
    if (k !== key) {
      await page?.close();
      page = await browser.newPage({ viewport: j.view, deviceScaleFactor: 2, colorScheme: j.theme });
      await localOnly(page);
      await page.addInitScript((theme) => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false, theme })), j.theme);
      await page.goto(URL_);
      await page.locator('input[type="file"]').first().setInputFiles(args.photo);
      await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 90_000 });
      await page.waitForTimeout(1500);
      await page.addScriptTag({ content: dom2svg });
      key = k;
    }
    const opts = page.getByRole("region", { name: "Tool options" });
    await opts.getByRole("button", { name: "Enhance", exact: true }).first().click();
    await opts.getByRole("button", { name: j.name, exact: true }).first().click();
    // Resize measures its output size off the worker; give it longer.
    await page.waitForTimeout(j.name.startsWith("Resize") ? 2500 : 1500);
    await page.mouse.move(900, 300); // off the panel: no hover state in the frame
    await page.waitForTimeout(300);
    const file = `${j.slug}--${j.theme}${j.view === SHORT ? `--${j.view.width}x${j.view.height}` : ""}`;
    await opts.screenshot({ path: join(OUT, "png", `${file}.png`) });
    const title = `Image Horse · ${j.name} · ${j.theme} · ${j.view.width}×${j.view.height}`;
    writeFileSync(join(OUT, "svg", `${file}.svg`), await opts.evaluate((el, t) => window.__dom2svg(el, t), title));
    files.push(file);
  }
  await page?.close();
  return files;
}

// ── Check: render each SVG back and compare it with its PNG ─────────────────
async function check(browser, files) {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await localOnly(page);
  await page.goto(`${URL_}fonts/LICENSE.txt`); // same origin as the fonts below
  mkdirSync(join(OUT, "check"), { recursive: true });
  const results = [];
  for (const file of files) {
    const svg = readFileSync(join(OUT, "svg", `${file}.svg`), "utf8");
    const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/);
    await page.setViewportSize({ width: +w, height: +h });
    await page.setContent(`<!doctype html><style>
      @font-face{font-family:"DM Sans";src:url(${URL_}fonts/dm-sans-latin.woff2) format("woff2");font-weight:100 1000}
      @font-face{font-family:"JetBrains Mono";src:url(${URL_}fonts/jetbrains-mono-latin.woff2) format("woff2");font-weight:100 800}
      html,body{margin:0}</style>${svg}`);
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.locator("svg").first().screenshot({ path: join(OUT, "check", `${file}.svg-render.png`) });
    const png = readFileSync(join(OUT, "png", `${file}.png`));
    const diff = await page.evaluate(async ([a, b]) => {
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
      const px = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const [da, db] = [px(ia), px(ib)];
      let sum = 0, over = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        sum += d;
        if (d > 40) over++;
      }
      const B = 8, bw = Math.floor(w / B), bh = Math.floor(h / B);
      let off = 0;
      for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        const m = [0, 0, 0, 0, 0, 0];
        for (let y = by * B; y < by * B + B; y++) for (let x = bx * B; x < bx * B + B; x++) {
          const i = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) { m[c] += da[i + c]; m[c + 3] += db[i + c]; }
        }
        if (Math.max(...[0, 1, 2].map((c) => Math.abs(m[c] - m[c + 3]))) / (B * B) > 24) off++;
      }
      return { mean: sum / (w * h), over: over / (w * h), off: off / (bw * bh) };
    }, [`data:image/png;base64,${png.toString("base64")}`, `data:image/png;base64,${shot.toString("base64")}`]);
    results.push({ file, kb: Math.round(Buffer.byteLength(svg) / 1024), ...diff });
  }
  await page.close();
  writeFileSync(join(OUT, "check", "report.json"), JSON.stringify(results, null, 2) + "\n");
  return results;
}

// ── Contact sheet: every PNG on one page ────────────────────────────────────
async function contactSheet(browser, files) {
  const page = await browser.newPage({ viewport: { width: 1728, height: 800 } });
  const cell = (f) => `<figure><img src="data:image/png;base64,${readFileSync(join(OUT, "png", `${f}.png`)).toString("base64")}"><figcaption>${f}</figcaption></figure>`;
  await page.setContent(`<!doctype html><style>
    body{margin:0;padding:24px;background:#8a8580;font:12px system-ui;display:grid;grid-template-columns:repeat(6,1fr);gap:16px;align-items:start}
    figure{margin:0}img{width:100%;display:block}figcaption{color:#fff;margin-top:6px;overflow-wrap:anywhere}</style>${files.map(cell).join("")}`);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: join(OUT, "preview-contact-sheet.png"), fullPage: true });
  await page.close();
}

// ── Run ─────────────────────────────────────────────────────────────────────
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const counts = writeTokens();
// PW_CHROMIUM_PATH: as playwright.config.ts, for a Chromium Playwright did not install.
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
let results;
let files;
try {
  files = await capture(browser);
  results = await check(browser, files);
  await contactSheet(browser, files);
} finally {
  await browser.close();
}

const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return "?"; } };
const dirty = git("status", "--porcelain") ? " (with uncommitted changes)" : "";
const pct = (v) => `${(v * 100).toFixed(1)}%`;
const overs = results.map((r) => r.over);
writeFileSync(
  join(OUT, "README.md"),
  readFileSync(join(HERE, "kit-readme.md"), "utf8")
    .replace("{{SOURCE}}", `branch \`${git("rev-parse", "--abbrev-ref", "HEAD")}\` at \`${git("rev-parse", "--short", "HEAD")}\`${dirty}`)
    .replace("{{PHOTO}}", basename(args.photo))
    .replace("{{COLORS}}", String(counts.light))
    .replace("{{DIFF}}", `${pct(Math.min(...overs))}–${pct(Math.max(...overs))}`),
);

console.log(`Figma kit: ${files.length} frames, ${counts.light} colors per theme → ${OUT}`);
for (const r of results) console.log(`  ${r.file.padEnd(58)} ${String(r.kb).padStart(3)} KB  mean ${r.mean.toFixed(2).padStart(5)}  >40: ${pct(r.over)}  blocks off: ${pct(r.off)}`);
const bad = results.filter((r) => r.off > MAX_OFF);
if (bad.length) {
  console.error(`\n${bad.length} SVG(s) are off from their screenshot in more than ${pct(MAX_OFF)} of 4px blocks; see ${join(OUT, "check")}. dom2svg.js does not understand something the panel now draws.`);
  process.exit(1);
}
