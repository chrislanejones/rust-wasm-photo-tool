import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// Every test builds its own page and document; none reads another's result.
test.describe.configure({ mode: "parallel" });

// P0 12-03-2026: "brown, coffee-like marks" with the Brush and Smart Brush.
//
// Reads the ENGINE's layer bytes (`active_layer_rgba`, straight alpha), never
// a screenshot, so a canvas or GPU round-trip can't hide or invent a color.
// The Rust twins are `src/paint_color_tests.rs` (I1–I8, B1–B3).
//
//   C1  Brush and Smart Brush, a soft 50% stroke on white, black, transparent
//       and a photo: every changed channel lies between what was there and the
//       picked color (I2), and over transparency it IS the picked color (I3).
//   C2  Paint on its own layer leaves the photo layer's bytes alone (I7).
//   C3  The Brush panel's Pixelate over paint on its own layer keeps the color
//       (the brown that reproduced: red came out maroon). Red on 6eddf33.
//   C4  The stroke you painted is the stroke a reload replays (I8).

const PICK = [0xef, 0x44, 0x44]; // the default brush color, #ef4444
const PHOTO = join(__dirname, "fixtures", "sky-building.png");

/** A solid-color PNG, so the test needs no binary fixtures for the plain backgrounds. */
function solidPng(w: number, h: number, rgba: number[]): Buffer {
  const t = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = t[(c ^ x) & 255]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const row = Buffer.alloc(w * 4 + 1);
  for (let x = 0; x < w; x++) row.set(rgba, 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

type Bg = { name: string; file: string | { name: string; mimeType: string; buffer: Buffer } };
const BGS: Bg[] = [
  { name: "white", file: { name: "white.png", mimeType: "image/png", buffer: solidPng(480, 320, [255, 255, 255, 255]) } },
  { name: "black", file: { name: "black.png", mimeType: "image/png", buffer: solidPng(480, 320, [0, 0, 0, 255]) } },
  { name: "transparent", file: { name: "clear.png", mimeType: "image/png", buffer: solidPng(480, 320, [0, 0, 0, 0]) } },
  { name: "photo", file: PHOTO },
];

/** The engine through the React fiber tree, parked on `window.__ihTool`. */
async function exposeEngine(page: Page): Promise<void> {
  const found = () =>
    page.evaluate(() => {
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) =>
        !!v && typeof (v as { active_layer_rgba?: unknown }).active_layer_rgba === "function";
      let tool: unknown = null;
      const walk = (f: Fiber | undefined, d: number) => {
        if (!f || tool || d > 600) return;
        let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | undefined;
        for (let i = 0; s && i < 80; i++) {
          const v = s.memoizedState as { current?: unknown } | undefined;
          if (v && isTool(v.current)) {
            tool = v.current;
            return;
          }
          s = s.next as typeof s;
        }
        walk(f.child, d + 1);
        walk(f.sibling, d + 1);
      };
      walk(root[key] as Fiber, 0);
      (window as unknown as { __ihTool: unknown }).__ihTool = tool;
      return !!tool;
    });
  await expect.poll(found, { message: "engine handle reachable", timeout: 30_000 }).toBe(true);
}

/** Run `body` against the engine; a returned Uint8Array comes back as numbers. */
const engine = <T>(page: Page, body: string): Promise<T> =>
  page.evaluate(async (src) => {
    const t = (window as unknown as { __ihTool: unknown }).__ihTool;
    const r = await new Function("t", `return (async () => { ${src} })()`)(t);
    return (r instanceof Uint8Array ? Array.from(r) : r) as never;
  }, body);

const layer = (page: Page) => engine<number[]>(page, "return await t.active_layer_rgba();");
const undoCount = (page: Page) => engine<number>(page, "return await t.undo_count();");
const width = (page: Page) => engine<number>(page, "return await t.width();");

async function open(page: Page, file: Bg["file"], smart = false) {
  if (smart) await page.addInitScript(() => localStorage.setItem("ih_smart_edge", "1"));
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(file);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => width(page)).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  if (smart) {
    await page.getByRole("button", { name: /^Smart Brush/ }).click();
    await expect(page.getByRole("button", { name: "Smart Brush: on" })).toBeVisible();
  }
}

async function setField(page: Page, label: string, value: string) {
  const f = page.getByRole("spinbutton", { name: label }).or(page.getByRole("textbox", { name: label })).first();
  await f.fill(value);
  await f.press("Enter");
}

/** A real-mouse drag in IMAGE pixels; resolves when the engine has the step. */
async function drag(page: Page, pts: [number, number][]) {
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / (await width(page));
  const at = (p: [number, number]) => [box.x + p[0] * s, box.y + p[1] * s] as const;
  const before = await undoCount(page);
  await page.mouse.move(...at(pts[0]!));
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...at(p), { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { message: "the stroke landed as an undo step" }).toBe(before + 1);
}

/** Channels outside [min(base, pick), max(base, pick)] ±1, or not the pick over transparency. */
function colorViolations(before: number[], after: number[]) {
  let changed = 0;
  const bad: string[] = [];
  for (let i = 0; i < after.length; i += 4) {
    if ([0, 1, 2, 3].every((k) => before[i + k] === after[i + k])) continue;
    changed++;
    for (let k = 0; k < 3; k++) {
      const b = before[i + k]!;
      const a = after[i + k]!;
      const [lo, hi] = before[i + 3] === 0 ? [PICK[k]!, PICK[k]!] : [Math.min(b, PICK[k]!), Math.max(b, PICK[k]!)];
      if (a < lo - 1 || a > hi + 1) {
        if (bad.length < 5) bad.push(`px ${i / 4} ch ${k}: ${before.slice(i, i + 4)} → ${after.slice(i, i + 4)}`);
        break;
      }
    }
  }
  return { changed, bad };
}

for (const smart of [false, true]) {
  for (const bg of BGS) {
    test(`C1 ${smart ? "Smart Brush" : "Brush"} on ${bg.name}: a soft 50% stroke never darkens past the pick or the background`, async ({
      page,
    }) => {
      await open(page, bg.file, smart);
      await setField(page, "Opacity", "50");
      await setField(page, "Hardness", "30");
      const w = await width(page);
      const h = await engine<number>(page, "return await t.height();");
      const before = await layer(page);
      await drag(page, [
        [w * 0.15, h * 0.5],
        [w * 0.5, h * 0.35],
        [w * 0.85, h * 0.55],
      ]);
      const { changed, bad } = colorViolations(before, await layer(page));
      expect(changed, "the stroke painted").toBeGreaterThan(2000);
      expect(bad, "no channel outside the background→pick range").toEqual([]);
    });
  }
}

test("C2 paint on its own layer leaves the photo layer's bytes alone", async ({ page }) => {
  await open(page, PHOTO);
  const photo = await layer(page);
  const photoId = await engine<number>(page, "return await t.active_layer_id();");
  await engine(page, "const id = await t.add_layer('Paint'); await t.set_active_layer(id);");
  await drag(page, [
    [300, 300],
    [900, 320],
  ]);
  const paint = await layer(page);
  for (let i = 0; i < paint.length; i += 4) {
    if (paint[i + 3]! > 0) expect([paint[i], paint[i + 1], paint[i + 2]], `px ${i / 4} over transparency`).toEqual(PICK);
  }
  await engine(page, `await t.set_active_layer(${photoId});`);
  expect(await layer(page)).toEqual(photo);
});

test("C3 Pixelate over paint on its own layer keeps the paint's color", async ({ page }) => {
  await open(page, PHOTO);
  await engine(page, "const id = await t.add_layer('Paint'); await t.set_active_layer(id);");
  await drag(page, [
    [300, 300],
    [900, 300],
  ]);
  await page.getByRole("button", { name: "Blur Brush", exact: true }).click();
  await page.getByText("Pixelate", { exact: true }).click();
  await drag(page, [
    [300, 300],
    [900, 300],
  ]);
  const px = await layer(page);
  let straddling = 0;
  const bad: string[] = [];
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3]!;
    if (a > 0 && a < 255) straddling++;
    if (a >= 16 && [0, 1, 2].some((k) => Math.abs(px[i + k]! - PICK[k]!) > 3) && bad.length < 5) {
      bad.push(`px ${i / 4}: ${px.slice(i, i + 4)}`);
    }
  }
  expect(straddling, "cells that straddle the stroke's edge exist").toBeGreaterThan(0);
  expect(bad, "pixelated paint stays #ef4444 and only fades (it came out maroon)").toEqual([]);
});

/** The saved op log, read from IndexedDB: resolves once it holds `cursor`. */
const savedCursor = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const req = indexedDB.open("image-horse-dexie");
        req.onerror = () => resolve(-1);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("oplogManifests")) return resolve(-1);
          const all = db.transaction("oplogManifests").objectStore("oplogManifests").getAll();
          all.onsuccess = () => {
            const fresh = (all.result as { cursor: number; stale?: boolean }[]).filter((m) => !m.stale);
            resolve(fresh.length ? Math.max(...fresh.map((m) => m.cursor)) : -1);
            db.close();
          };
          all.onerror = () => resolve(-1);
        };
      }),
  );

test("C4 the stroke a reload replays is the stroke you painted", async ({ page }) => {
  await open(page, PHOTO);
  await setField(page, "Opacity", "50");
  await setField(page, "Hardness", "30");
  await drag(page, [
    [200, 200],
    [1000, 600],
  ]);
  const painted = await layer(page);
  const cursor = await engine<number>(page, "return await t.oplog_cursor();");
  expect(cursor).toBeGreaterThan(0);
  await expect.poll(() => savedCursor(page), { message: "the op log is saved", timeout: 30_000 }).toBe(cursor);
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
  const replayed = await layer(page);
  expect(replayed.length).toBe(painted.length);
  let worst = 0;
  for (let i = 0; i < painted.length; i++) worst = Math.max(worst, Math.abs(painted[i]! - replayed[i]!));
  expect(worst, "replayed within ±1 of painted").toBeLessThanOrEqual(1);
});

test("C5 the Blur Brush keeps paint's color and doesn't darken a photo's edge", async ({ page }) => {
  await open(page, PHOTO);
  // (a) A photo's left edge: the layer's 10 px transparent margin is right beside it.
  await page.getByRole("button", { name: "Blur Brush", exact: true }).click();
  const w = await width(page);
  const edgeBefore = await layer(page);
  await drag(page, [
    [14, 120],
    [14, 380],
  ]);
  const edgeAfter = await layer(page);
  let darkened = 0;
  for (let y = 100; y < 400; y++) {
    for (let x = 0; x < 40; x++) {
      const i = (y * w + x) * 4;
      if (edgeAfter[i + 3]! < 64) continue;
      let lo = 255;
      for (let dy = -12; dy <= 12; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          const j = ((y + dy) * w + (x + dx)) * 4;
          if (x + dx < 0 || edgeBefore[j + 3] === 0) continue;
          lo = Math.min(lo, edgeBefore[j]!, edgeBefore[j + 1]!, edgeBefore[j + 2]!);
        }
      }
      if (lo - Math.min(edgeAfter[i]!, edgeAfter[i + 1]!, edgeAfter[i + 2]!) > 2) darkened++;
    }
  }
  expect(darkened, "visible pixels darker than anything the blur mixed (it was 4,824)").toBe(0);

  // (b) Paint on its own layer, blurred: it fades, it doesn't go brown.
  await engine(page, "const id = await t.add_layer('Paint'); await t.set_active_layer(id);");
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  await drag(page, [
    [300, 300],
    [900, 300],
  ]);
  await page.getByRole("button", { name: "Blur Brush", exact: true }).click();
  await drag(page, [
    [300, 300],
    [900, 300],
  ]);
  const px = await layer(page);
  const bad: string[] = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! >= 16 && [0, 1, 2].some((k) => Math.abs(px[i + k]! - PICK[k]!) > 3) && bad.length < 5) {
      bad.push(`px ${i / 4}: ${px.slice(i, i + 4)}`);
    }
  }
  expect(bad, "blurred paint stays #ef4444 and only fades").toEqual([]);
});
