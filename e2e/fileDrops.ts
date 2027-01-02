// Dropping files on the editor's window, for every spec that does it.
//
// A synthetic drop is not queued: sent while nobody is listening, it goes
// nowhere and the test waits for a photo that never comes. The editor listens
// only once the start surface has let go, which is after the first photo is
// stored. So `dropFilesOnWindow` asks first, the way a browser does.
import { expect, type Page } from "@playwright/test";

/** The editor is listening for a dropped file: it takes the `dragover`, which
 *  is what the browser itself asks before it will deliver a drop. */
async function windowTakesFileDrops(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const dt = new DataTransfer();
          dt.items.add(new File(["x"], "probe.png", { type: "image/png" }));
          return !window.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
        }),
      { message: "the window takes a file drag", timeout: 60_000 },
    )
    .toBe(true);
}

interface DroppedFile {
  name: string;
  bytes: Uint8Array;
  /** The MIME type, where the drop has one. */
  type?: string;
  /** The file's date, as a drop from the desktop carries it. Omitted: now. */
  lastModified?: number;
}

/** Drop files on the window in ONE drop, once it takes them. They carry no
 *  type unless given one, as a desktop drop often does. */
export async function dropFilesOnWindow(page: Page, files: DroppedFile[]): Promise<void> {
  await windowTakesFileDrops(page);
  await dropWithoutWaiting(page, files);
}

/** The drop alone, whether or not anybody is listening: did the editor take it?
 *  Only for the helper's own test: a spec that drops a file wants
 *  `dropFilesOnWindow`. */
export async function dropWithoutWaiting(page: Page, files: DroppedFile[]): Promise<boolean> {
  return page.evaluate(
    (files) => {
      const dt = new DataTransfer();
      for (const { name, b64, type, lastModified } of files) {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        dt.items.add(new File([bytes], name, { type, ...(lastModified !== undefined && { lastModified }) }));
      }
      const send = (type: string) => !window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      send("dragenter");
      send("dragover");
      return send("drop");
    },
    files.map(({ name, bytes, type, lastModified }) => ({ name, type, b64: Buffer.from(bytes).toString("base64"), lastModified })),
  );
}

interface HeldDrops {
  /** File drags the window was asked about while nobody was listening. */
  asked: number;
  release: () => void;
}

/** Hold back the window's file-drag listeners, as a loaded machine does, until
 *  `release()`. `asked()` resolves once a drag has met a window that wasn't
 *  listening. Before `goto`. */
export async function holdDropListeners(page: Page): Promise<{ asked: () => Promise<void>; release: () => Promise<void> }> {
  await page.addInitScript(() => {
    const fileDrags = new Set(["dragenter", "dragover", "dragleave", "drop"]);
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    let waiting: { type: string; fn: EventListener; opts?: AddEventListenerOptions }[] = [];
    let holding = true;
    const held: HeldDrops = {
      asked: 0,
      release: () => {
        holding = false;
        for (const { type, fn, opts } of waiting) add(type, fn, opts);
        waiting = [];
      },
    };
    add("dragover", () => { if (holding) held.asked++; });
    (window as unknown as { __heldDrops: HeldDrops }).__heldDrops = held;
    window.addEventListener = ((type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      if (holding && fileDrags.has(type)) waiting.push({ type, fn, opts });
      else add(type, fn, opts);
    }) as typeof window.addEventListener;
    window.removeEventListener = ((type: string, fn: EventListener, opts?: EventListenerOptions) => {
      waiting = waiting.filter((w) => w.type !== type || w.fn !== fn);
      remove(type, fn, opts);
    }) as typeof window.removeEventListener;
  });
  return {
    asked: async () => {
      await page.waitForFunction(() => (window as unknown as { __heldDrops: HeldDrops }).__heldDrops.asked > 0);
    },
    release: () => page.evaluate(() => (window as unknown as { __heldDrops: HeldDrops }).__heldDrops.release()),
  };
}
