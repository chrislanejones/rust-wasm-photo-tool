// @vitest-environment jsdom
//
// The full-screen gallery's zoom rules (viewerZoom.ts): Fit never upscales,
// Fit and 100% are both stops, pan holds every edge outside the stage and
// centres an axis that fits, double-click zooms around the pointer, and a new
// photo starts at Fit.
import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { clampPan, fitScale, stepZoom, useViewerZoom, zoomAround, zoomStops, type Size } from "./viewerZoom";

const IMG: Size = { w: 4000, h: 3000 };
const STAGE: Size = { w: 1000, h: 600 };

describe("viewerZoom — the arithmetic", () => {
  it("Fit is the whole photo in the stage, never above 100%", () => {
    expect(fitScale(IMG, STAGE)).toBe(0.2);
    expect(fitScale({ w: 400, h: 300 }, STAGE)).toBe(1);
    expect(fitScale(null, STAGE)).toBe(1);
  });

  it("steps through Fit and the fixed levels, 100% among them", () => {
    expect(zoomStops(0.2)).toEqual([0.2, 0.25, 0.5, 1, 2, 4]);
    expect(stepZoom(0.2, 0.2, 1)).toBe(0.25);
    expect(stepZoom(0.5, 0.2, 1)).toBe(1);
    expect(stepZoom(1, 0.2, -1)).toBe(0.5);
    expect(stepZoom(0.25, 0.2, -1)).toBe(0.2);
    // The ends hold.
    expect(stepZoom(0.2, 0.2, -1)).toBe(0.2);
    expect(stepZoom(4, 0.2, 1)).toBe(4);
    // A photo that fits at 100%: Fit is 100%, and zoom in still goes on.
    expect(zoomStops(1)).toEqual([1, 2, 4]);
  });

  it("clamps pan so no edge enters the stage, and centres an axis that fits", () => {
    // 100%: 4000×3000 in 1000×600 → spare 1500 by 1200.
    expect(clampPan({ x: 9999, y: -9999 }, IMG, 1, STAGE)).toEqual({ x: 1500, y: -1200 });
    // A wide strip at 0.25: 1000×750 → x fits exactly (centred), y spares 75.
    expect(clampPan({ x: 40, y: 500 }, IMG, 0.25, STAGE)).toEqual({ x: 0, y: 75 });
  });

  it("keeps the point under the pointer still when zooming around it", () => {
    const at = { x: 200, y: -100 };
    const pan = zoomAround({ x: 0, y: 0 }, 0.2, 1, at);
    // The image point that was under `at` at 0.2 …
    const u = { x: at.x / 0.2, y: at.y / 0.2 };
    // … is under it again at 1.
    expect(pan.x + u.x * 1).toBeCloseTo(at.x);
    expect(pan.y + u.y * 1).toBeCloseTo(at.y);
  });
});

describe("useViewerZoom", () => {
  it("does nothing until the photo has decoded and the stage is measured", () => {
    const { result } = renderHook(() => useViewerZoom("a", null, STAGE));
    expect(result.current.canZoomIn).toBe(false);
    act(() => result.current.toActual());
    expect(result.current.atFit).toBe(true);
  });

  it("goes to 100% and back to Fit; between stops reports the real percentage", () => {
    const { result } = renderHook(() => useViewerZoom("a", IMG, STAGE));
    expect(result.current.atFit).toBe(true);
    expect(result.current.percent).toBe(20);
    act(() => result.current.toActual());
    expect(result.current.atActual).toBe(true);
    expect(result.current.pannable).toBe(true);
    act(() => result.current.zoomOut());
    expect(result.current.percent).toBe(50);
    expect(result.current.atFit || result.current.atActual).toBe(false);
    act(() => result.current.toFit());
    expect(result.current.atFit).toBe(true);
    expect(result.current.pannable).toBe(false);
  });

  it("double-click toggles Fit ↔ 100% around the pointer, clamped", () => {
    const { result } = renderHook(() => useViewerZoom("a", IMG, STAGE));
    act(() => result.current.toggleAt({ x: 100, y: 50 }));
    expect(result.current.atActual).toBe(true);
    // 100 - (100 / 0.2) = -400, inside the 1500 spare.
    expect(result.current.pan).toEqual({ x: -400, y: -200 });
    act(() => result.current.toggleAt({ x: 0, y: 0 }));
    expect(result.current.atFit).toBe(true);
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
  });

  it("pans within bounds, and re-clamps when the stage grows", () => {
    let stage = STAGE;
    const { result, rerender } = renderHook(() => useViewerZoom("a", IMG, stage));
    act(() => result.current.toActual());
    act(() => result.current.panBy(5000, 0));
    expect(result.current.pan.x).toBe(1500);
    // The filmstrip hides, or the window grows: less spare, so less pan.
    stage = { w: 3000, h: 600 };
    rerender();
    expect(result.current.pan.x).toBe(500);
    // The next pan starts from where the photo is shown, not the stored 1500.
    act(() => result.current.panBy(-80, 0));
    expect(result.current.pan.x).toBe(420);
  });

  it("starts the next photo at Fit", () => {
    let key = "a";
    const { result, rerender } = renderHook(() => useViewerZoom(key, IMG, STAGE));
    act(() => result.current.toActual());
    key = "b";
    rerender();
    expect(result.current.atFit).toBe(true);
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
    // And back: the first photo starts at Fit too, not at its old 100%.
    key = "a";
    rerender();
    expect(result.current.atFit).toBe(true);
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
  });

  it("panning at Fit does nothing", () => {
    const { result } = renderHook(() => useViewerZoom("a", IMG, STAGE));
    act(() => result.current.panBy(100, 100));
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
  });
});
