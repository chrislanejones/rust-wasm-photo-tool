// @vitest-environment jsdom
//
// Fit / 100% in the full-screen gallery's photo view, end to end through the
// real component: nothing zooms until the stored file has decoded; 100% is one
// decoded pixel per CSS pixel; a drag at 100% pans and never flips; a touch
// swipe flips only at Fit; a cancelled or two-finger gesture never flips;
// Shift+arrows pan only while the stage has focus; a flip starts at Fit; and
// none of it decodes the photo again. jsdom has no layout, so the stage's size
// (ResizeObserver) and the decode (Image) are stubbed; the arithmetic is
// viewerZoom.test.ts's.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { PhotoEntry } from "./GalleryBar";

vi.mock("@/lib/dexie/originalsAdapter", () => ({
  getOriginalAsBlobUrl: vi.fn(async (key: string) => `blob:${key}`),
}));
vi.mock("@/components/ui/decoded-image", () => ({
  DecodedImage: ({ alt }: { alt: string }) => <span data-testid="thumb" data-alt={alt} />,
}));

import { GalleryViewer } from "./GalleryViewer";

const decodes = { n: 0 };
const realImage = globalThis.Image;
const realRO = globalThis.ResizeObserver;
const realRevoke = URL.revokeObjectURL;
beforeAll(() => {
  // A 4000×3000 original, in a 1000×600 stage: Fit is 20%.
  globalThis.Image = class {
    decoding = "";
    src = "";
    naturalWidth = 4000;
    naturalHeight = 3000;
    decode() {
      decodes.n++;
      return Promise.resolve();
    }
  } as unknown as typeof Image;
  globalThis.ResizeObserver = class {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {
      this.cb([{ contentRect: { width: 1000, height: 600 } } as ResizeObserverEntry], this as never);
    }
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
  URL.revokeObjectURL = () => {};
});
afterAll(() => {
  globalThis.Image = realImage;
  globalThis.ResizeObserver = realRO;
  URL.revokeObjectURL = realRevoke;
});

const photo = (id: string): PhotoEntry => ({
  id,
  name: `${id}.jpg`,
  mimeType: "image/jpeg",
  byteSize: 1000,
  originalByteSize: 1000,
  origWidth: 4000,
  origHeight: 3000,
  workingWidth: 4000,
  workingHeight: 3000,
  thumbBlob: new Blob([new Uint8Array([1])], { type: "image/webp" }),
  originalKey: `key-${id}`,
});
const photos = ["a", "b", "c"].map(photo);

async function openPhoto(name: string, n: number) {
  render(
    <GalleryViewer open onOpenChange={() => {}} photos={photos} startId="a" onOpenInEditor={() => {}} />,
  );
  fireEvent.click(screen.getByRole("button", { name: `${name}.jpg, ${n} of 3` }));
  // Let the read and the decode settle.
  await act(async () => {});
  await act(async () => {});
}

const title = () => screen.getByRole("dialog").querySelector("h2")?.textContent;
const stage = () => screen.getByTestId("gallery-viewer-stage");
const box = () => screen.getByTestId("gallery-viewer-photo-box");
const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const pointer = (type: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", x: number, y = 0, id = 1, kind = "touch") =>
  fireEvent[type](stage(), { pointerId: id, pointerType: kind, clientX: x, clientY: y, button: 0 });

describe("GalleryViewer — zoom", () => {
  it("opens at Fit; 100% draws one decoded pixel per CSS pixel; Fit comes back", async () => {
    await openPhoto("a", 1);
    expect(btn("Fit").getAttribute("aria-pressed")).toBe("true");
    expect(box().style.width).toBe("800px"); // 4000 × 20%
    fireEvent.click(btn("100%"));
    expect(btn("100%").getAttribute("aria-pressed")).toBe("true");
    expect(box().style.width).toBe("4000px");
    expect(box().style.height).toBe("3000px");
    fireEvent.click(btn("Fit"));
    expect(box().style.width).toBe("800px");
  });

  it("between stops, the readout is the real percentage", async () => {
    await openPhoto("a", 1);
    fireEvent.click(btn("Zoom in")); // 25%
    expect(btn("25%")).toBeTruthy();
    expect(box().style.width).toBe("1000px");
  });

  it("double-click toggles Fit and 100%", async () => {
    await openPhoto("a", 1);
    fireEvent.doubleClick(stage(), { clientX: 0, clientY: 0 });
    expect(box().style.width).toBe("4000px");
    fireEvent.doubleClick(stage(), { clientX: 0, clientY: 0 });
    expect(box().style.width).toBe("800px");
  });

  it("a drag at 100% pans and never flips; nothing decodes again", async () => {
    await openPhoto("b", 2);
    const before = decodes.n;
    fireEvent.click(btn("100%"));
    const t0 = box().style.transform;
    pointer("pointerDown", 500, 300, 1, "mouse");
    pointer("pointerMove", 300, 300, 1, "mouse");
    pointer("pointerUp", 300, 300, 1, "mouse");
    expect(box().style.transform).not.toBe(t0);
    expect(title()).toBe("b.jpg");
    // A touch drag at 100% is a pan as well, not a swipe.
    pointer("pointerDown", 600, 300);
    pointer("pointerMove", 400, 300);
    pointer("pointerUp", 400, 300);
    expect(title()).toBe("b.jpg");
    expect(decodes.n).toBe(before);
  });

  it("a touch swipe at Fit flips; a cancelled one or a pinch does not", async () => {
    await openPhoto("b", 2);
    pointer("pointerDown", 600);
    pointer("pointerCancel", 400);
    expect(title()).toBe("b.jpg");
    pointer("pointerDown", 600, 0, 1);
    pointer("pointerDown", 650, 0, 2);
    pointer("pointerUp", 300, 0, 1);
    pointer("pointerUp", 300, 0, 2);
    expect(title()).toBe("b.jpg");
    // A mouse drag at Fit is not a swipe.
    pointer("pointerDown", 600, 0, 3, "mouse");
    pointer("pointerUp", 300, 0, 3, "mouse");
    expect(title()).toBe("b.jpg");
    pointer("pointerDown", 600, 0, 4);
    pointer("pointerUp", 500, 0, 4);
    expect(title()).toBe("c.jpg");
  });

  it("Shift+arrows pan only while the stage has focus; plain arrows still flip and reset to Fit", async () => {
    await openPhoto("b", 2);
    fireEvent.click(btn("100%"));
    const dialog = screen.getByRole("dialog");
    const t0 = box().style.transform;
    // Zoomed, the stage is a Tab stop; focused, Shift+→ pans.
    stage().focus();
    expect(stage().tabIndex).toBe(0);
    fireEvent.keyDown(dialog, { key: "ArrowRight", shiftKey: true });
    expect(box().style.transform).not.toBe(t0);
    expect(title()).toBe("b.jpg");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(title()).toBe("c.jpg");
    await act(async () => {});
    await act(async () => {});
    expect(btn("Fit").getAttribute("aria-pressed")).toBe("true");
  });
});
