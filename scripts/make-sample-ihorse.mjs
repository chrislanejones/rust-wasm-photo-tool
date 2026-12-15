#!/usr/bin/env node
// Build app/public/samples/sample-project.ihorse, the project that Settings ›
// Import / Export › "Explore a sample project" opens (ADR-117, Night 2), and
// the same bytes at marketing/public/samples/, which the /ihorse page shows
// (Night 3). Two copies because the editor and the site deploy apart.
//
// It is made BY THE APP, not written by hand: the script serves the production
// build (the e2e server), draws a picture that is not anybody's photo, builds a
// document through the engine, and clicks Save project. So the file is exactly
// what Image Horse writes, and re-running this after a format change keeps the
// sample honest.
//
//   pnpm sample:ihorse            (PW_CHROMIUM_PATH=… to use another Chromium)
//
// What is in it, so the page and the Settings button have something to show:
//   Photo          the picture
//   Warm tone      a copy with an orange color overlay, masked to the right half
//   Notes          live text, an arrow and two numbered pins
//   Private notes  a HIDDEN layer: the privacy note's own example
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "app/public/samples/sample-project.ihorse");
const SITE_OUT = join(ROOT, "marketing/public/samples/sample-project.ihorse");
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
  await page.goto(BASE);

  // A drawn landscape (sky, sun, hills, a lake): nobody's photo, no license.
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
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles({ name: "Sample project.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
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

  await page.evaluate(async () => {
    const t = window.__ihTool;
    const layers = JSON.parse(await t.get_layers());
    const photo = layers[layers.length - 1].id;
    await t.rename_layer(photo, "Photo");

    const warm = await t.duplicate_layer(photo);
    await t.rename_layer(warm, "Warm tone");
    await t.set_active_layer(warm);
    await t.set_layer_color_overlay(warm, 255, 140, 40, 0.35);
    // Hide the overlay on the left half: one wide mask stroke, top to bottom.
    await t.mask_paint_down(250, 0, 520, 0, 1, 1, "off");
    for (let y = 40; y <= 800; y += 40) await t.mask_paint_move(250, y);
    await t.mask_paint_up();

    const notes = await t.add_layer("Notes");
    await t.set_active_layer(notes);
    await t.add_text_annotation(
      "Every word here stays editable", 40, 255, 255, 255, true, 60, 60, 0,
      1, 20, 30, 50, 200, 14, 10, 0, "",
    );
    await t.add_text_annotation("Sunset", 32, 255, 245, 220, true, 690, 160, -4, 0, 0, 0, 0, 0, 0, 0, 0, "");
    await t.add_shape_annotation(4, 600, 210, 780, 280, "#ffffff", 6, 0, 0, "#000000", "#000000", 0, 0, 0, 0, 0, new Uint16Array(4));
    await t.insert_pin_annotation(300, 560, 344, 604, 1, "#e0453a", 0);
    await t.insert_pin_annotation(900, 600, 944, 644, 2, "#e0453a", 0);

    const secret = await t.add_layer("Private notes");
    await t.set_active_layer(secret);
    await t.add_text_annotation(
      "Hidden layers travel with the file", 30, 30, 30, 30, false, 60, 700, 0,
      1, 255, 240, 150, 230, 12, 8, 0, "",
    );
    await t.set_layer_visible(secret, false);
    await t.set_active_layer(notes);
  });
  await page.waitForTimeout(500);

  await page.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Import / Export", exact: true }).click();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: "Save project" }).click(),
  ]);
  const bytes = readFileSync(await dl.path());
  for (const out of [OUT, SITE_OUT]) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, bytes);
    console.log(`wrote ${out} (${bytes.length} bytes)`);
  }
  await browser.close();
} finally {
  stop();
}
process.exit(0);
