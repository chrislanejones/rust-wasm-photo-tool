// A file with clear margins and the steps that open, paint, save, reopen and
// export it, for opened-file-size.spec.ts and its rollback drill (ADR-127).
import { expect, type Page } from "@playwright/test";
import { deflateSync } from "node:zlib";
import { readFileSync } from "node:fs";

/** What the op log of a photo with a border starts with (ADR-127): `Op::Frame`,
 *  joined by a `SameGesture` to the first step. In the log's op count and its
 *  cursor, never an undo step: undoing the first step takes the cursor to 0. */
export const FRAME_OPS = 2;

type Box = { x: number; y: number; w: number; h: number };

/** A `w`×`h` PNG, clear but for a solid `box`. */
export function pngWithMargins(w: number, h: number, box: Box): Buffer {
  const table = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = table[(c ^ x) & 255]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length);
    out.write(type, 4, "latin1");
    data.copy(out, 8);
    out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) raw.set([40, 110, 90, 255], y * (w * 4 + 1) + 1 + x * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 6], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** ADR-127's own case: an 800×600 file with a 240×360 picture in it. */
export const ICON = {
  name: "icon.png",
  mimeType: "image/png",
  buffer: pngWithMargins(800, 600, { x: 100, y: 60, w: 240, h: 360 }),
};

/** Only this machine: nothing leaves it. */
export async function localOnly(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
}

/** Park the engine, found through the React fiber tree, on `window.__ihTool`. */
export async function exposeEngine(page: Page): Promise<void> {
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

/** Run `body` with the engine as `t`. */
export const engine = <T>(page: Page, body: string): Promise<T> =>
  page.evaluate(async (src) => {
    const t = (window as unknown as { __ihTool: unknown }).__ihTool;
    const r = await new Function("t", `return (async () => { ${src} })()`)(t);
    return (ArrayBuffer.isView(r) ? Array.from(r as Uint8Array) : r) as never;
  }, body);

/** The size the status bar gives, as "800×600". */
export const photoSize = async (page: Page) =>
  (await page.locator(".status-zoom", { hasText: "Photo:" }).first().innerText()).replace("Photo: ", "");

/** The document with its border, as "820×620". */
export const documentSize = (page: Page) => engine<string>(page, "return (await t.width()) + '×' + (await t.height());");

export const undoCount = (page: Page) => engine<number>(page, "return await t.undo_count();");

/** Pick a Create brush tile and set its size. */
export async function pick(page: Page, tile: "Brush" | "Eraser", size: number): Promise<void> {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: tile, exact: true }).first().click();
  const field = page.getByRole("spinbutton", { name: "Size" }).or(page.getByRole("textbox", { name: "Size" })).first();
  await field.fill(String(size));
  await field.press("Enter");
}

/** A real-mouse stroke in DOCUMENT pixels; resolves once it is an undo step. */
export async function stroke(page: Page, from: [number, number], to: [number, number]): Promise<void> {
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / (await engine<number>(page, "return await t.width();"));
  const before = await undoCount(page);
  await page.mouse.move(box.x + from[0] * s, box.y + from[1] * s);
  await page.mouse.down();
  await page.mouse.move(box.x + to[0] * s, box.y + to[1] * s, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { message: "the stroke landed as an undo step" }).toBe(before + 1);
}

/** Undo steps in the one saved edit, or -1 with none saved. Never opens a
 *  database the app has not made (that would create it, empty). */
export const savedSteps = (page: Page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "image-horse-edits")) return -1;
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open("image-horse-edits");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    try {
      if (!db.objectStoreNames.contains("edits")) return -1;
      const all = await new Promise<{ undoStack: unknown[] }[]>((res, rej) => {
        // The full save, not the quick one beside it ("live-", ADR-129).
        const q = db.transaction("edits").objectStore("edits").getAll(IDBKeyRange.bound("edit-", "edit-\uffff"));
        q.onsuccess = () => res(q.result as { undoStack: unknown[] }[]);
        q.onerror = () => rej(q.error);
      });
      return all[0]?.undoStack.length ?? -1;
    } finally {
      db.close();
    }
  });

/** Reload and take up the edit again. */
export async function resume(page: Page): Promise<void> {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
}

/** Export as PNG through the dialog; the file, and its size as "800×600". */
export async function exportPng(page: Page) {
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "PNG", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: /^Download/ }).last().click(),
  ]);
  const bytes = readFileSync((await download.path())!);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  return { size: `${bytes.readUInt32BE(16)}×${bytes.readUInt32BE(20)}`, bytes };
}

/** The alpha of one pixel of an exported PNG. */
export const alphaAt = (page: Page, png: Buffer, x: number, y: number) =>
  page.evaluate(
    async ({ b64, x, y }) => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "image/png" }));
      const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext("2d")!;
      ctx.drawImage(bmp, 0, 0);
      return ctx.getImageData(x, y, 1, 1).data[3]!;
    },
    { b64: png.toString("base64"), x, y },
  );
