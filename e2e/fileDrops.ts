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
}

/** Drop files on the window in ONE drop, once it takes them. They carry no
 *  type, as a desktop drop often does. */
export async function dropFilesOnWindow(page: Page, files: DroppedFile[]): Promise<void> {
  await windowTakesFileDrops(page);
  await page.evaluate(
    (files) => {
      const dt = new DataTransfer();
      for (const { name, b64 } of files) {
        dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name));
      }
      for (const type of ["dragenter", "dragover", "drop"]) {
        window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
      }
    },
    files.map(({ name, bytes }) => ({ name, b64: Buffer.from(bytes).toString("base64") })),
  );
}

/** Attach the window's file-drag listeners `ms` late, as a loaded machine
 *  does: what a drop that didn't wait would have hit. Before `goto`. */
export async function delayDropListeners(page: Page, ms: number): Promise<void> {
  await page.addInitScript((ms) => {
    const late = new Set(["dragenter", "dragover", "dragleave", "drop"]);
    const pending = new Map<unknown, ReturnType<typeof setTimeout>[]>();
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    window.addEventListener = ((type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      if (!late.has(type)) return add(type, fn, opts);
      pending.set(fn, [...(pending.get(fn) ?? []), setTimeout(() => add(type, fn, opts), ms)]);
    }) as typeof window.addEventListener;
    window.removeEventListener = ((type: string, fn: EventListener, opts?: EventListenerOptions) => {
      if (late.has(type)) {
        for (const t of pending.get(fn) ?? []) clearTimeout(t);
        pending.delete(fn);
      }
      remove(type, fn, opts);
    }) as typeof window.removeEventListener;
  }, ms);
}
