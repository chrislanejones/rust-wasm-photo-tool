// @vitest-environment jsdom
// The measuring half of the photo arrows' placement, on a stubbed 1440×900 stage.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PhotoEntry } from "./GalleryBar";
import { usePhotoNavPlacement } from "./usePhotoNavPlacement";

const place = (el: HTMLElement, l: number, t: number, r: number, b: number) => {
  el.getBoundingClientRect = () => new DOMRect(l, t, r - l, b - t);
};
const photo = (w: number, h: number) => [{ id: "a", workingWidth: w, workingHeight: h } as PhotoEntry];
const strip = { current: null };
const frame = () => act(() => new Promise<void>((r) => setTimeout(r, 60)));

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal("innerHeight", 900);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  document.body.innerHTML = '<main id="main-canvas"><div class="canvas-wrapper"></div></main>';
  place(document.getElementById("main-canvas")!, 284, 0, 1440, 752);
  place(document.querySelector<HTMLElement>(".canvas-wrapper")!, 316, 32, 1408, 720);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

it("a photo that changes size during a press moves the arrows only on release", async () => {
  const { result, rerender } = renderHook(({ photos }) => usePhotoNavPlacement(photos, strip, false, true, () => {}), {
    initialProps: { photos: photo(3000, 2000) },
  });
  expect(result.current.mode).toBe("gutter");
  window.dispatchEvent(new Event("pointerdown"));
  rerender({ photos: photo(4000, 1000) });
  await frame();
  expect(result.current.mode, "held").toBe("gutter");
  window.dispatchEvent(new Event("pointerup"));
  await frame();
  expect(result.current.mode, "released").toBe("below");
});
