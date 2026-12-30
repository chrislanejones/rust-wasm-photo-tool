// Which part a spoken crop keeps, and what a spoken resize comes to.
import { describe, expect, it } from "vitest";
import { cropRect, MAX_RESIZE_SIDE, resizeTo } from "./sizingCommands";

describe("cropRect, on a 1200 × 800 photo", () => {
  const crop = (c: object) => cropRect(c as never, 1200, 800);
  it("a shape keeps the middle, or the side that was named", () => {
    expect(crop({ do: "crop", ratio: [1, 1], keep: "center" })).toEqual({ x: 200, y: 0, width: 800, height: 800 });
    expect(crop({ do: "crop", ratio: [1, 1], keep: "middle-right" })).toEqual({ x: 400, y: 0, width: 800, height: 800 });
    expect(crop({ do: "crop", ratio: [3, 2], keep: "center" })).toBe("The photo is already that shape");
  });
  it("a size in pixels is that size, and can't be more than there is", () => {
    expect(crop({ do: "crop", px: [600, 400], keep: "bottom-left" })).toEqual({ x: 0, y: 400, width: 600, height: 400 });
    expect(crop({ do: "crop", px: [1300, 400], keep: "center" })).toContain("only 1200 by 800");
  });
  it("cuts one side, or all four", () => {
    expect(crop({ do: "crop-side", side: "left", by: 100, unit: "pixels" })).toEqual({ x: 100, y: 0, width: 1100, height: 800 });
    expect(crop({ do: "crop-side", side: "bottom", by: 10, unit: "percent" })).toEqual({ x: 0, y: 0, width: 1200, height: 720 });
    expect(crop({ do: "crop-side", side: "every", by: 10, unit: "percent" })).toEqual({ x: 120, y: 80, width: 960, height: 640 });
    expect(crop({ do: "crop-side", side: "every", by: 400, unit: "pixels" })).toContain("more than there is");
  });
});

describe("resizeTo, on a 1200 × 800 photo", () => {
  const to = (t: object) => resizeTo(t as never, 1200, 800);
  it("one side brings the other", () => {
    expect(to({ w: 600 })).toEqual({ w: 600, h: 400 });
    expect(to({ h: 1600 })).toEqual({ w: 2400, h: 1600 });
    expect(to({ percent: 25 })).toEqual({ w: 300, h: 200 });
  });
  it("two sides must keep the photo's shape", () => {
    expect(to({ w: 601, h: 400 })).toEqual({ w: 601, h: 400 });
    expect(to({ w: 800, h: 800 })).toContain("stretch");
  });
  it("says why when there is nothing to do, or too much", () => {
    expect(to({ w: 1200 })).toContain("already");
    expect(to({ w: MAX_RESIZE_SIDE + 1 })).toContain("too big");
  });
});
