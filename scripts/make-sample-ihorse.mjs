#!/usr/bin/env node
// Build the sample projects. Two of them:
//
//   pnpm sample:ihorse            the landscape, small enough for the end-to-end tests
//                                 to drop on the window: e2e/fixtures/sample-project.ihorse
//   pnpm sample:ihorse naji       "Naji in the Snow", the 15-layer scene the marketing site's
//                                 home page opens as a .psd. Writes naji-in-the-snow.ihorse
//                                 twice, because the editor and the site deploy apart:
//                                 app/public/samples/ (Settings › Import / Export ›
//                                 "Explore a sample project", ADR-117) and
//                                 marketing/public/samples/ (the /ihorse page). Also the
//                                 site's naji-in-the-snow.ora (the .ora pages). The .psd is
//                                 the source, never rewritten.
//
// They are made BY THE APP, not written by hand: the script serves the production
// build (the e2e server), opens a picture that is not anybody's photo, builds the
// document through the engine, and clicks the app's own Export and Save buttons.
// So each file is exactly what Image Horse writes, and re-running this after a
// format change keeps the samples honest.
//
//   PW_CHROMIUM_PATH=… to use another Chromium.
//
// What a project holds, so the page and the Settings button have something to show:
//   the picture    the landscape's one "Photo" layer, or the scene's 15 layers
//   Warm tone      a copy with an orange color overlay, half of it masked away
//   Notes          live text, an arrow and two numbered pins
//   Private notes  a HIDDEN layer: the privacy note's own example
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WHICH = process.argv[2] ?? "landscape";
if (WHICH !== "landscape" && WHICH !== "naji") {
  console.error("usage: make-sample-ihorse.mjs [landscape|naji]");
  process.exit(2);
}
const SAMPLES = join(ROOT, "marketing/public/samples");
const NAJI_PSD = join(SAMPLES, "naji-in-the-snow.psd");
/** Where each file the app hands over goes. */
const OUTPUTS =
  WHICH === "landscape"
    ? { project: [join(ROOT, "e2e/fixtures/sample-project.ihorse")] }
    : { project: [join(ROOT, "app/public/samples/naji-in-the-snow.ihorse"), join(SAMPLES, "naji-in-the-snow.ihorse")], ora: [join(SAMPLES, "naji-in-the-snow.ora")] };
const PORT = Number(process.env.PW_PORT ?? 4319);
const BASE = `http://localhost:${PORT}`;

const server = spawn(
  process.execPath,
  ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/gate/e2e-server.mjs", String(PORT)],
  { cwd: ROOT, stdio: ["ignore", "inherit", "inherit"] },
);
const stop = () => server.kill("SIGTERM");
process.on("exit", stop);

async function waitForServer() {
  for (let i = 0; i < 600; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`the app server did not come up on ${BASE}`);
}

/** A drawn landscape (sky, sun, hills, a lake): nobody's photo, no license. */
async function drawLandscape(page) {
  const png = await page.evaluate(async () => {
    const c = new OffscreenCanvas(1200, 800);
    const g = c.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, "#2b5c9e");
    sky.addColorStop(1, "#f2c48d");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1200, 800);
    g.fillStyle = "#ffe7a3";
    g.beginPath();
    g.arc(860, 300, 70, 0, Math.PI * 2);
    g.fill();
    const hill = (color, base, amp, phase) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 800);
      for (let x = 0; x <= 1200; x += 10) g.lineTo(x, base + amp * Math.sin(x / 140 + phase));
      g.lineTo(1200, 800);
      g.fill();
    };
    hill("#4c6b4a", 470, 40, 0.3);
    hill("#2f4a35", 540, 30, 2.1);
    g.fillStyle = "#3d6f8f";
    g.fillRect(0, 640, 1200, 160);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer());
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  });
  return { name: "Sample project.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") };
}

/** What each sample adds on top of its picture, in engine calls. Positions are
 *  in the picture's own pixels. `base` names the layer Warm tone copies; the
 *  mask stroke at `maskX` (`maskSize` wide, top to bottom) hides that much of
 *  it, with a soft edge when `hardness` is 0. */
const EXTRAS = {
  landscape: {
    rename: "Photo",
    base: null,
    warmth: 0.35,
    maskX: 250,
    maskSize: 520,
    hardness: 1,
    height: 800,
    texts: [
      ["Every word here stays editable", 40, 255, 255, 255, true, 60, 60, 0, 1, 20, 30, 50, 200, 14, 10, 0, ""],
      ["Sunset", 32, 255, 245, 220, true, 690, 160, -4, 0, 0, 0, 0, 0, 0, 0, 0, ""],
    ],
    arrow: [600, 210, 780, 280],
    pins: [
      [300, 560, 344, 604],
      [900, 600, 944, 644],
    ],
    secret: ["Hidden layers travel with the file", 30, 30, 30, 30, false, 60, 700, 0, 1, 255, 240, 150, 230, 12, 8, 0, ""],
  },
  naji: {
    rename: null,
    // The sky behind everything: warmed on Naji's side only.
    base: "Winter dusk sky",
    warmth: 0.16,
    maskX: 1300,
    maskSize: 900,
    hardness: 0,
    height: 1024,
    texts: [
      ["Every word here stays editable", 36, 255, 255, 255, true, 930, 130, 0, 1, 20, 30, 50, 200, 14, 10, 0, ""],
      ["This is Naji", 32, 255, 245, 220, true, 880, 268, -4, 0, 0, 0, 0, 0, 0, 0, 0, ""],
    ],
    // From the label to his forehead.
    arrow: [868, 296, 796, 318],
    pins: [
      [612, 556, 656, 600], // the buckle of his halter
      [1243, 420, 1287, 464], // the barn, lamps lit
    ],
    secret: ["Hidden layers travel with the file", 30, 30, 30, 30, false, 70, 950, 0, 1, 255, 240, 150, 230, 12, 8, 0, ""],
  },
};

/** Click one of the Import / Export pane's buttons and keep what it downloads. */
async function download(page, name) {
  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Import / Export", exact: true }).click();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 120_000 }),
    dialog.getByRole("button", { name }).click(),
  ]);
  const bytes = readFileSync(await dl.path());
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  return bytes;
}

function write(paths, bytes) {
  for (const out of paths) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, bytes);
    console.log(`wrote ${out} (${bytes.length} bytes)`);
  }
}

try {
  await waitForServer();
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  // Nothing leaves the machine: the sample is made offline.
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    return route.abort();
  });
  // Chrome's own save window would wait for a person: without it the app
  // downloads the file, as it does in Firefox and Safari.
  await page.addInitScript(() => {
    delete window.showSaveFilePicker;
  });
  await page.goto(BASE);

  const picture =
    WHICH === "landscape"
      ? await drawLandscape(page)
      : { name: "Naji in the Snow.psd", mimeType: "image/vnd.adobe.photoshop", buffer: readFileSync(NAJI_PSD) };
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(picture);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(2000);

  // The engine handle, as e2e/ihorse-roundtrip.spec.ts finds it.
  await page.waitForFunction(() => {
    const root = document.querySelector("#root");
    const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"));
    const isTool = (v) => !!v && typeof v.add_layer_mask_from === "function";
    let tool = null;
    const walk = (f, d) => {
      if (!f || tool || d > 600) return;
      let s = f.memoizedState;
      while (s && !tool) {
        const v = s.memoizedState;
        if (isTool(v)) tool = v;
        else if (v && isTool(v.current)) tool = v.current;
        s = s.next;
      }
      walk(f.child, d + 1);
      walk(f.sibling, d + 1);
    };
    walk(root[key], 0);
    window.__ihTool = tool;
    return !!tool;
  }, null, { timeout: 30_000 });

  if (WHICH === "naji") {
    // The .psd opens with every layer: wait for all 15, then hand the .ora
    // pages the scene as it came in, before anything is added on top.
    await page.waitForFunction(
      async () => JSON.parse(await window.__ihTool.get_layers()).filter((l) => l.kind === "content").length >= 15,
      null,
      { timeout: 120_000 },
    );
    write(OUTPUTS.ora, await download(page, "Export as .ora"));
  }

  await page.evaluate(async (x) => {
    const t = window.__ihTool;
    const layers = JSON.parse(await t.get_layers());
    const content = layers.filter((l) => l.kind === "content");
    const base = x.base ? content.find((l) => l.name === x.base) : content[content.length - 1];
    if (!base) throw new Error(`no layer named ${x.base}: ${layers.map((l) => l.name).join(", ")}`);
    if (x.rename) await t.rename_layer(base.id, x.rename);

    const warm = await t.duplicate_layer(base.id);
    await t.rename_layer(warm, "Warm tone");
    await t.set_active_layer(warm);
    await t.set_layer_color_overlay(warm, 255, 140, 40, x.warmth);
    // Hide part of the overlay: one wide mask stroke, top to bottom.
    await t.mask_paint_down(x.maskX, 0, x.maskSize, 0, 1, x.hardness, "off");
    for (let y = 40; y <= x.height; y += 40) await t.mask_paint_move(x.maskX, y);
    await t.mask_paint_up();

    // A new layer goes above the active one, so start from the top of the
    // stack (the list runs bottom to top): the notes sit over the whole
    // picture, however many layers it came in with.
    const all = JSON.parse(await t.get_layers());
    await t.set_active_layer(all[all.length - 1].id);
    const notes = await t.add_layer("Notes");
    await t.set_active_layer(notes);
    for (const args of x.texts) await t.add_text_annotation(...args);
    await t.add_shape_annotation(4, ...x.arrow, "#ffffff", 6, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    let n = 1;
    for (const box of x.pins) await t.insert_pin_annotation(...box, n++, "#e0453a", 0);

    const secret = await t.add_layer("Private notes");
    await t.set_active_layer(secret);
    await t.add_text_annotation(...x.secret);
    await t.set_layer_visible(secret, false);
    await t.set_active_layer(notes);
  }, EXTRAS[WHICH]);
  await page.waitForTimeout(500);

  write(OUTPUTS.project, await download(page, "Save project"));
  await browser.close();
} finally {
  stop();
}
process.exit(0);
