import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { deflateSync } from "node:zlib";

// ADR-116, op log v19: a Smart Brush stroke survives a reload WITH its
// containment. Until v19 it recorded as a plain `Op::Stroke`, so the log no
// longer matched the engine after one Smart stroke: the save retired it, and
// a replay (a reload, or op-log undo past it) drew a Regular Brush stroke
// that spilled over the edge it had stopped at.
//
// Reads the ENGINE's layer bytes (`active_layer_rgba`), never a screenshot.
// The Rust twin is `tests/oplog_v19_smart_stroke.rs`.
//
//   S1  Smart Brush along a hard edge → the op log is saved, fresh, at the
//       stroke → reload → the layer is byte for byte the painted one.
//   S2  After that reload, undo and redo the Smart stroke on the op log.

test.describe.configure({ mode: "parallel" });

const W = 480;
const H = 320;
/** The dark block starts here; everything left of it is light. */
const EDGE_X = 240;

/** A light field with a hard dark block on the right: an edge to stop at. */
function edgePng(): Buffer {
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
  const row = Buffer.alloc(W * 4 + 1);
  for (let x = 0; x < W; x++) row.set(x < EDGE_X ? [210, 205, 195, 255] : [35, 40, 50, 255], 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: H }, () => row));
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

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

const engine = <T>(page: Page, body: string): Promise<T> =>
  page.evaluate(async (src) => {
    const t = (window as unknown as { __ihTool: unknown }).__ihTool;
    const r = await new Function("t", `return (async () => { ${src} })()`)(t);
    return (r instanceof Uint8Array ? Array.from(r) : r) as never;
  }, body);

const layer = (page: Page) => engine<number[]>(page, "return await t.active_layer_rgba();");
const undoCount = (page: Page) => engine<number>(page, "return await t.undo_count();");
const width = (page: Page) => engine<number>(page, "return await t.width();");
const cursor = (page: Page) => engine<number>(page, "return await t.oplog_cursor();");
const logLive = (page: Page) =>
  engine<boolean>(page, "return (await t.oplog_active()) && !(await t.oplog_is_broken());");

/** The cursor of the photo's fresh (not retired) persisted op log, or -1. */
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

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem("ih_smart_edge", "1"));
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles({ name: "edge.png", mimeType: "image/png", buffer: edgePng() });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => width(page)).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  await page.getByRole("button", { name: /^Smart Brush/ }).click();
  await expect(page.getByRole("button", { name: "Smart Brush: on" })).toBeVisible();
  const size = page.getByRole("spinbutton", { name: "Size" }).or(page.getByRole("textbox", { name: "Size" })).first();
  await size.fill("48");
  await size.press("Enter");
}

/** Document x of the photo's left edge (the default import pads it onto a Canvas). */
const photoLeft = async (page: Page) => ((await width(page)) - W) / 2;

/** A real-mouse drag in DOCUMENT pixels; resolves when the engine has the step. */
async function drag(page: Page, pts: [number, number][]) {
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / (await width(page));
  const at = (p: [number, number]) => [box.x + p[0] * s, box.y + p[1] * s] as const;
  const before = await undoCount(page);
  await page.mouse.move(...at(pts[0]!));
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...at(p), { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { message: "the stroke landed as an undo step" }).toBe(before + 1);
}

/** Pixels whose bytes differ. */
const changed = (a: number[], b: number[]) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++;
  }
  return n;
};

/** Paint a Smart stroke down the light side of the edge, 14 px from it. */
async function smartStroke(page: Page) {
  const x = (await photoLeft(page)) + EDGE_X - 14;
  const top = ((await engine<number>(page, "return await t.height();")) - H) / 2;
  await drag(page, [
    [x, top + 60],
    [x, top + 160],
    [x, top + 260],
  ]);
}

async function reload(page: Page) {
  const at = await cursor(page);
  expect(at).toBeGreaterThan(0);
  await expect
    .poll(() => savedCursor(page), { message: "the op log is saved, fresh, at the stroke", timeout: 30_000 })
    .toBe(at);
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
  expect(await logLive(page), "the document came back from the op log").toBe(true);
}

test("S1 a Smart Brush stroke reloads with its containment", async ({ page }) => {
  await open(page);
  const bare = await layer(page);
  await smartStroke(page);
  const painted = await layer(page);
  // The premise: the brush reached across the edge and the edge stopped it.
  const w = await width(page);
  const edge = (await photoLeft(page)) + EDGE_X;
  const top = ((await engine<number>(page, "return await t.height();")) - H) / 2;
  const i = ((top + 160) * w + edge + 4) * 4;
  expect(painted.slice(i, i + 4), "4 px past the edge stays dark").toEqual(bare.slice(i, i + 4));
  expect(changed(bare, painted), "the stroke painted").toBeGreaterThan(1000);

  await reload(page);
  const replayed = await layer(page);
  expect(replayed.length).toBe(painted.length);
  expect(changed(replayed, painted), "pixels the reload drew differently").toBe(0);
});

test("S2 undo and redo a Smart Brush stroke after a reload", async ({ page }) => {
  await open(page);
  const bare = await layer(page);
  await smartStroke(page);
  const painted = await layer(page);
  await reload(page);

  const steps = await undoCount(page);
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(steps - 1);
  expect(changed(await layer(page), bare), "undo takes the stroke off").toBe(0);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => undoCount(page)).toBe(steps);
  expect(changed(await layer(page), painted), "redo puts it back, contained").toBe(0);
  expect(await logLive(page), "still on the op log").toBe(true);
});
