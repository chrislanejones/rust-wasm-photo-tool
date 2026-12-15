import { describe, expect, it } from "vitest";
import {
  DIFF_GAIN,
  amplifiedDifference,
  differenceRegion,
  dividerInStage,
  editedPixels,
  fitSize,
  stageOffset,
  stepDivider,
  visibleWindow,
} from "./exportCompare";

describe("editedPixels", () => {
  const clearRed = () => new Uint8Array([255, 0, 0, 0, 10, 20, 30, 255]);

  it("mattes a JPEG's transparency the way the encoder does, on a copy", () => {
    const src = clearRed();
    const out = editedPixels(src, "jpeg");
    expect(Array.from(out.slice(0, 4))).toEqual([255, 255, 255, 255]);
    expect(Array.from(out.slice(4))).toEqual([10, 20, 30, 255]);
    expect(Array.from(src), "the search's capture is untouched").toEqual(Array.from(clearRed()));
  });

  it("keeps transparency for formats that carry it", () => {
    for (const f of ["webp", "png", "avif"] as const) {
      expect(Array.from(editedPixels(clearRed(), f))).toEqual(Array.from(clearRed()));
    }
  });
});

describe("fitSize and stageOffset", () => {
  it("contains the image and never enlarges it", () => {
    expect(fitSize(1200, 900, 600, 600)).toEqual({ width: 600, height: 450 });
    expect(fitSize(100, 50, 600, 600)).toEqual({ width: 100, height: 50 });
    expect(fitSize(100, 50, 0, 600)).toEqual({ width: 0, height: 0 });
  });

  it("centers a small stage and pins a large one to the origin", () => {
    expect(stageOffset(400, 600)).toBe(100);
    expect(stageOffset(1200, 600)).toBe(0);
  });
});

describe("visibleWindow and dividerInStage", () => {
  const viewport = { left: 0, top: 0, width: 600, height: 400 };

  it("is the whole stage when it fits — the canvas compare's geometry", () => {
    const stage = { left: 100, top: 25, width: 400, height: 350 };
    const win = visibleWindow(viewport, stage);
    expect(win).toEqual(stage);
    expect(dividerInStage(win, stage, 0.5)).toBe(200);
  });

  it("is the viewport when a 100% stage overflows, so the divider stays in view", () => {
    // Scrolled 300 right and 100 down into a 1200 × 900 image.
    const stage = { left: -300, top: -100, width: 1200, height: 900 };
    const win = visibleWindow(viewport, stage);
    expect(win).toEqual(viewport);
    // Halfway across what is visible = 300 + 300 into the image.
    expect(dividerInStage(win, stage, 0.5)).toBe(600);
    expect(dividerInStage(win, stage, 0)).toBe(300);
    expect(dividerInStage(win, stage, 1)).toBe(900);
  });

  it("is empty when the stage is off screen", () => {
    const win = visibleWindow(viewport, { left: 700, top: 0, width: 100, height: 100 });
    expect(win.width).toBe(0);
  });
});

describe("stepDivider", () => {
  it("moves by 1%, 10% with Shift or Page keys, and jumps with Home/End", () => {
    expect(stepDivider(0.5, "ArrowRight")).toBe(0.51);
    expect(stepDivider(0.5, "ArrowLeft")).toBe(0.49);
    expect(stepDivider(0.5, "ArrowLeft", true)).toBe(0.4);
    expect(stepDivider(0.5, "PageUp")).toBe(0.6);
    expect(stepDivider(0.5, "Home")).toBe(0);
    expect(stepDivider(0.5, "End")).toBe(1);
  });

  it("clamps at the edges and ignores other keys", () => {
    expect(stepDivider(0.995, "ArrowRight")).toBe(1);
    expect(stepDivider(0.05, "PageDown")).toBe(0);
    expect(stepDivider(0.5, "Enter")).toBeNull();
  });
});

describe("differenceRegion", () => {
  it("maps the visible window to image px through the zoom", () => {
    // Fit: a 1200 × 900 image shown at 600 × 450.
    const stage = { left: 0, top: 0, width: 600, height: 450 };
    expect(differenceRegion(stage, stage, 1200, 900, 2000)).toEqual({ x: 0, y: 0, w: 1200, h: 900 });
  });

  it("caps a large view to a small region around its center", () => {
    const stage = { left: 0, top: 0, width: 600, height: 450 };
    expect(differenceRegion(stage, stage, 1200, 900, 512)).toEqual({ x: 344, y: 194, w: 512, h: 512 });
  });

  it("covers only what is in view at 100%", () => {
    const stage = { left: -300, top: -100, width: 1200, height: 900 };
    const win = { left: 0, top: 0, width: 400, height: 300 };
    expect(differenceRegion(win, stage, 1200, 900)).toEqual({ x: 300, y: 100, w: 400, h: 300 });
  });

  it("is null when nothing is visible", () => {
    const stage = { left: 0, top: 0, width: 600, height: 450 };
    expect(differenceRegion({ left: 0, top: 0, width: 0, height: 0 }, stage, 1200, 900)).toBeNull();
  });
});

describe("amplifiedDifference", () => {
  it("is black and counts nothing for identical pixels", () => {
    const px = new Uint8ClampedArray([1, 2, 3, 255, 200, 100, 50, 128]);
    const d = amplifiedDifference(px, px.slice());
    expect(d.changed).toBe(0);
    expect(d.largest).toBe(0);
    expect(Array.from(d.data)).toEqual([0, 0, 0, 255, 0, 0, 0, 255]);
  });

  it("amplifies each channel's change and clamps", () => {
    const a = new Uint8ClampedArray([100, 100, 100, 255, 0, 0, 0, 255]);
    const b = new Uint8ClampedArray([102, 100, 99, 255, 200, 0, 0, 255]);
    const d = amplifiedDifference(a, b);
    expect(Array.from(d.data.slice(0, 4))).toEqual([2 * DIFF_GAIN, 0, DIFF_GAIN, 255]);
    expect(Array.from(d.data.slice(4))).toEqual([255, 0, 0, 255]);
    expect(d.changed).toBe(2);
    expect(d.largest).toBe(200);
  });

  it("shows a change in transparency even when the colors match", () => {
    const a = new Uint8ClampedArray([50, 50, 50, 0]);
    const b = new Uint8ClampedArray([50, 50, 50, 3]);
    const d = amplifiedDifference(a, b);
    expect(Array.from(d.data)).toEqual([3 * DIFF_GAIN, 3 * DIFF_GAIN, 3 * DIFF_GAIN, 255]);
    expect(d.changed).toBe(1);
  });
});
