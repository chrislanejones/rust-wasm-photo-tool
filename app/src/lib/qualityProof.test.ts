import { describe, expect, it, vi } from "vitest";
import { WrongFormatError, canProof, encodeCandidate, proofRegion, stepRegion } from "./qualityProof";

describe("proofRegion", () => {
  it("is the tile's size around the center, in whole px", () => {
    expect(proofRegion({ x: 0.5, y: 0.5 }, 200.7, 100.2, 1200, 900)).toEqual({ x: 500, y: 400, w: 200, h: 100 });
  });
  it("keeps its size at every edge", () => {
    expect(proofRegion({ x: 0, y: 0 }, 200, 100, 1201, 899)).toEqual({ x: 0, y: 0, w: 200, h: 100 });
    expect(proofRegion({ x: 1, y: 1 }, 200, 100, 1201, 899)).toEqual({ x: 1001, y: 799, w: 200, h: 100 });
  });
  it("shows a small image whole, and nothing in a tile with no room", () => {
    expect(proofRegion({ x: 1, y: 0 }, 200, 100, 64, 48)).toEqual({ x: 0, y: 0, w: 64, h: 48 });
    expect(proofRegion({ x: 0.5, y: 0.5 }, -10, 100, 64, 48)).toBeNull();
  });
});

it("arrows move a quarter of the region, Shift all of it, and stop at the edge", () => {
  const r = { x: 0, y: 400, w: 200, h: 100 };
  const at = (key: string, shift = false) => proofRegion(stepRegion(r, key, shift, 1200, 900)!, 200, 100, 1200, 900);
  expect(at("ArrowRight")).toMatchObject({ x: 50, y: 400 });
  expect(at("ArrowDown", true)).toMatchObject({ x: 0, y: 500 });
  expect(at("ArrowLeft")).toMatchObject({ x: 0, y: 400 });
  expect(stepRegion(r, "Enter", false, 1200, 900)).toBeNull();
});

it("measures the finalized file, and refuses another format's bytes", async () => {
  const finalize = vi.fn(async (b: Blob) => new Blob([b, "exif"], { type: b.type }));
  const as = (type: string) => ({ encode: async () => new Blob(["1234"], { type }), finalize });
  expect((await encodeCandidate(as("image/webp"), "webp", 70)).size).toBe(8);
  await expect(encodeCandidate(as("image/png"), "avif", 70)).rejects.toBeInstanceOf(WrongFormatError);
  expect(finalize).toHaveBeenCalledTimes(1);
  expect(canProof("png")).toBe(false);
});
