import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { deflateSync } from "node:zlib";

// A Smart stroke's op log is refused when a text it would replay against is
// in a face that didn't load (PARKING_LOT 12-19-2026, CodeRabbit on #659).
//
// `Op::SmartStroke` replay rebuilds its edges from the composite, text
// included. A text whose face misses the restore's bounded wait is drawn in
// the embedded Sans, so the stroke could come back with other pixels than
// were painted. The restore refuses such a log and the resume uses the saved
// edit (the working copy), with a line in Diagnostics.
//
//   F1  Smart stroke + Mono text, Mono blocked on the reload → the log is
//       refused, the saved edit opens with the painted pixels, and the
//       console has the refusal.
//   F2  The same with Mono loading → the op log replays, byte for byte.
//   F3  A Regular stroke + Mono text, Mono blocked → the op log replays as
//       today (no Smart stroke, nothing to refuse).
//
// Reads the ENGINE's layer bytes, never a screenshot; waits on state.

test.describe.configure({ mode: "parallel" });
test.setTimeout(120_000);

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

/** Pixels whose bytes differ. A layer of another size, an empty one included,
 *  differs everywhere: `active_layer_rgba` answers `[]` with no active layer,
 *  and a loop over the shorter array alone would call that a match. */
const changed = (a: number[], b: number[]) => {
  if (a.length !== b.length || a.length === 0) return Math.max(a.length, b.length, 4) / 4;
  let n = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++;
  }
  return n;
};


const REFUSAL = "op log refused: Smart stroke near text in a face that didn't load";

/** Document y of the photo's top edge. */
const photoTop = async (page: Page) => ((await engine<number>(page, "return await t.height();")) - H) / 2;

/** Click at DOCUMENT pixels. */
async function clickDoc(page: Page, x: number, y: number) {
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / (await width(page));
  await page.mouse.click(box.x + x * s, box.y + y * s);
}

/** A committed text in Liberation Mono, just left of the edge. */
async function monoText(page: Page) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Text", exact: true }).first().click();
  const face = page.locator("select").filter({ has: page.locator('option[value="liberation-mono"]') });
  await face.first().selectOption("liberation-mono");
  const left = await photoLeft(page);
  const top = await photoTop(page);
  const before = await undoCount(page);
  await clickDoc(page, left + EDGE_X - 70, top + 140);
  const box = page.locator("textarea").first();
  await expect(box, "the text input opened").toBeVisible({ timeout: 10_000 });
  await box.fill("MMM");
  // Commit: click away, then Escape the fresh input that click opens.
  await clickDoc(page, left + 20, top + 300);
  await page.keyboard.press("Escape");
  await expect.poll(() => undoCount(page), { message: "the text is a step" }).toBeGreaterThan(before);
  const faces = await engine<string>(page, "return JSON.stringify((await t.get_text_annotations()));");
  expect(faces, "the text is in Mono").toContain("liberation-mono");
}

/** A stroke down the light side of the edge, through the text. */
async function strokeThroughText(page: Page, smart: boolean) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const toggle = page.getByRole("button", { name: /^Smart Brush/ });
  if ((await toggle.getAttribute("aria-pressed")) !== String(smart)) await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", String(smart));
  const x = (await photoLeft(page)) + EDGE_X - 50;
  const top = await photoTop(page);
  await drag(page, [
    [x, top + 80],
    [x, top + 150],
    [x, top + 220],
  ]);
}

/** The op log and the saved edit both hold the document as it is now. */
async function bothSaved(page: Page) {
  const at = await cursor(page);
  expect(at).toBeGreaterThan(0);
  await expect
    .poll(() => savedCursor(page), { message: "the op log is saved, fresh, at the stroke", timeout: 30_000 })
    .toBe(at);
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            new Promise<number>((resolve) => {
              const req = indexedDB.open("image-horse-edits");
              req.onupgradeneeded = () => req.transaction!.abort(); // read-only: never create it
              req.onerror = () => resolve(-1);
              req.onsuccess = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains("edits")) { db.close(); resolve(-1); return; }
                const all = db.transaction("edits").objectStore("edits").getAll(IDBKeyRange.bound("edit-", "edit-\uffff"));
                all.onsuccess = () => {
                  db.close();
                  resolve(Math.max(-1, ...all.result.map((r: { undoStack: unknown[] }) => r.undoStack.length)));
                };
              };
            }),
        ),
      { message: "the saved edit holds every step", timeout: 30_000 },
    )
    .toBe(await undoCount(page));
}

async function reloadResume(page: Page, blockMono: boolean): Promise<string[]> {
  const lines: string[] = [];
  page.on("console", (m) => lines.push(m.text()));
  if (blockMono) await page.route("**/fonts/LiberationMono-*.ttf", (r) => r.abort());
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  return lines;
}

const opCount = (page: Page) => engine<number>(page, "return await t.oplog_op_count();");

test("F1 a Smart stroke near Mono text, Mono blocked: the log is refused, the saved edit opens", async ({ page }) => {
  await open(page);
  await monoText(page);
  await strokeThroughText(page, true);
  const painted = await layer(page);
  await bothSaved(page);
  const lines = await reloadResume(page, true);
  await expect.poll(() => lines.some((l) => l.includes(REFUSAL)), { message: "Diagnostics says why" }).toBe(true);
  expect(await opCount(page), "Resume read the saved edit, not the log").toBe(0);
  expect(changed(await layer(page), painted), "the saved edit holds the painted pixels").toBe(0);
});

test("F2 the same with Mono loading: the op log replays, byte for byte", async ({ page }) => {
  await open(page);
  await monoText(page);
  await strokeThroughText(page, true);
  const painted = await layer(page);
  await bothSaved(page);
  const lines = await reloadResume(page, false);
  expect(await logLive(page), "the document came back from the op log").toBe(true);
  expect(await opCount(page)).toBeGreaterThan(0);
  expect(changed(await layer(page), painted), "pixels the replay drew differently").toBe(0);
  expect(lines.some((l) => l.includes(REFUSAL))).toBe(false);
});

test("F3 a Regular stroke near Mono text, Mono blocked: the op log replays as today", async ({ page }) => {
  await open(page);
  await monoText(page);
  await strokeThroughText(page, false);
  await bothSaved(page);
  const lines = await reloadResume(page, true);
  expect(await logLive(page), "the document came back from the op log").toBe(true);
  expect(await opCount(page)).toBeGreaterThan(0);
  expect(lines.some((l) => l.includes(REFUSAL))).toBe(false);
});
