import { describe, expect, it } from "vitest";
import { NAV_SIZE, placePhotoNav, type NavBox, type NavStage } from "./photoNavPlacement";

// 1440×900 with Tools open: the stage right of it, the strip's top at 665.
const free: NavBox = { l: 284, t: 0, r: 1440, b: 665 };
const fit: NavBox = { l: 316, t: 32, r: 1408, b: 720 };
const LANDSCAPE = { w: 3000, h: 2000 };
const PORTRAIT = { w: 2000, h: 3000 };
const PANORAMA = { w: 4000, h: 1000 };
const drawn = (w: number, h: number): NavBox => {
  const s = Math.min(1, 1092 / w, 688 / h);
  return { l: 862 - (w * s) / 2, r: 862 + (w * s) / 2, t: 376 - (h * s) / 2, b: 376 + (h * s) / 2 };
};
const stage = (over: Partial<NavStage> = {}): NavStage => ({ free, fit, photos: [LANDSCAPE, PORTRAIT], canvas: null, ...over });

describe("placePhotoNav", () => {
  it("uses the gutters when every photo leaves them clear", () => {
    const p = placePhotoNav(stage());
    expect(p).toEqual({ mode: "gutter", prevX: 292, nextX: 1440 - 8 - NAV_SIZE, y: 376 - NAV_SIZE / 2 });
  });

  it("stays put whichever photo is open", () => {
    const at = [LANDSCAPE, PORTRAIT].map(({ w, h }) => placePhotoNav(stage({ canvas: drawn(w, h) })));
    expect(at[0]).toEqual(at[1]);
    // One photo too wide for the gutters moves the pair for all of them.
    const set = { photos: [LANDSCAPE, PORTRAIT, PANORAMA] };
    for (const { w, h } of set.photos) {
      expect(placePhotoNav(stage({ ...set, canvas: drawn(w, h) }))).toEqual({ mode: "bar" });
    }
  });

  it("goes under the photo when only the sides are taken", () => {
    const p = placePhotoNav(stage({ photos: [PANORAMA], canvas: drawn(4000, 1000) }));
    expect(p.mode).toBe("below");
    if (p.mode !== "below") return;
    expect(p.y).toBeGreaterThan(drawn(4000, 1000).b);
    expect(p.y + NAV_SIZE).toBeLessThan(free.b);
    expect(p.x + p.width / 2).toBe(862);
  });

  it("never sits on the canvas as drawn, zoomed or panned", () => {
    expect(placePhotoNav(stage({ canvas: { l: 0, t: -300, r: 1700, b: 1000 } }))).toEqual({ mode: "bar" });
    // Panned over one arrow only: the pair moves together.
    expect(placePhotoNav(stage({ canvas: { l: 200, t: 32, r: 900, b: 660 } }))).toEqual({ mode: "bar" });
  });

  it("gives way to an edit handle in the gutter", () => {
    const handle: NavBox = { l: 300, t: 370, r: 312, b: 382 };
    const blocked = (b: NavBox) => b.l < handle.r && b.r > handle.l && b.t < handle.b && b.b > handle.t;
    expect(placePhotoNav(stage({ blocked })).mode).not.toBe("gutter");
  });

  it("the rulers belong to the photo: their strip is kept clear, whichever photo is open", () => {
    // 3:2 leaves 62px on the left, and the 20px ruler would run under the arrow.
    const at = [LANDSCAPE, PORTRAIT].map(({ w, h }) => placePhotoNav(stage({ rulers: 20, canvas: drawn(w, h) })));
    expect(at).toEqual([{ mode: "bar" }, { mode: "bar" }]);
    expect(placePhotoNav(stage({ rulers: 20, photos: [PORTRAIT], canvas: drawn(2000, 3000) })).mode).toBe("gutter");
  });

  it("a small photo is never enlarged, and a stage with no room uses the bar", () => {
    expect(placePhotoNav(stage({ photos: [{ w: 100, h: 80 }] })).mode).toBe("gutter");
    expect(placePhotoNav(stage({ fit: { l: 0, t: 0, r: 0, b: 0 } }))).toEqual({ mode: "bar" });
  });
});
