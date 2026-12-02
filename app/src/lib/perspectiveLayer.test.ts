import { describe, it, expect } from "vitest";
import {
  frameToQuad,
  layerFrame,
  planLayerWarp,
  readLayerContents,
  unwarpedBase,
  type LayerContents,
} from "./perspectiveLayer";
import { IDENTITY_QUAD, unitSquareTo, type Quad } from "./perspective";

/** The rect as a quad, so "no warp" can be written without arithmetic. */
const rectQuad = (x: number, y: number, w: number, h: number): Quad => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];

/** A keystone: the top edge pulled in by 20 px each side. */
const keystone = (x: number, y: number, w: number, h: number): Quad => [
  { x: x + 20, y },
  { x: x + w - 20, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];

const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 4);

describe("layerFrame — what the layer quad starts on", () => {
  it("unions the pixels with every object, rounded OUT to whole pixels", () => {
    const c: LayerContents = {
      raster: { x: 10, y: 10, w: 100, h: 80 },
      texts: [{ id: 1, frame: { x: 90.4, y: 5.6, w: 40, h: 20 }, quad: IDENTITY_QUAD }],
      shapes: [{ id: 1, basis: { x: 0, y: 50, w: 20, h: 60 }, quad: IDENTITY_QUAD }],
    };
    expect(layerFrame(c)).toEqual({ x: 0, y: 5, w: 131, h: 105 });
  });

  it("is the objects alone on a layer with no pixels — a text layer", () => {
    // The pixel box must not widen it to the document: that is the whole
    // reason `active_layer_content_bounds` answers EMPTY for a clear layer.
    const c: LayerContents = {
      raster: null,
      texts: [{ id: 3, frame: { x: 40, y: 40, w: 60, h: 20 }, quad: IDENTITY_QUAD }],
      shapes: [],
    };
    expect(layerFrame(c)).toEqual({ x: 40, y: 40, w: 60, h: 20 });
  });

  it("is null for an empty layer, so there is no box to drag", () => {
    expect(layerFrame({ raster: null, texts: [], shapes: [] })).toBeNull();
  });

  it("covers a shape's DRAWN corners, not just its basis, once it is warped", () => {
    // A shape whose stored quad reaches past its own bbox must still sit
    // inside the frame — otherwise H would be extrapolated onto it.
    const c: LayerContents = {
      raster: null,
      texts: [],
      shapes: [
        {
          id: 1,
          basis: { x: 100, y: 100, w: 100, h: 100 },
          quad: [
            { x: -0.5, y: 0 },
            { x: 1.5, y: 0 },
            { x: 1, y: 1 },
            { x: 0, y: 1 },
          ],
        },
      ],
    };
    expect(layerFrame(c)).toEqual({ x: 50, y: 100, w: 200, h: 100 });
  });
});

describe("planLayerWarp — one quad, everything on the layer", () => {
  const frame = { x: 0, y: 0, w: 200, h: 100 };

  it("plans nothing for the objects when the quad is the frame itself", () => {
    const c: LayerContents = {
      raster: frame,
      texts: [{ id: 1, frame: { x: 20, y: 20, w: 50, h: 20 }, quad: IDENTITY_QUAD }],
      shapes: [{ id: 2, basis: { x: 100, y: 40, w: 40, h: 40 }, quad: IDENTITY_QUAD }],
    };
    const plan = planLayerWarp(c, frame, rectQuad(0, 0, 200, 100));
    expect(plan).not.toBeNull();
    // Every call it would make must be a REAL change: a no-op setter does not
    // snap, which would leave the `continue_step` join armed for the user's
    // next, unrelated edit.
    expect(plan!.objects).toEqual([]);
  });

  it("moves an object exactly where the layer's homography moves its corners", () => {
    const quad = keystone(0, 0, 200, 100);
    const c: LayerContents = {
      raster: frame,
      texts: [],
      shapes: [{ id: 7, basis: { x: 100, y: 0, w: 100, h: 50 }, quad: IDENTITY_QUAD }],
    };
    const plan = planLayerWarp(c, frame, quad)!;
    expect(plan.raster).toEqual(frame);
    expect(plan.objects).toHaveLength(1);
    const [o] = plan.objects;
    expect(o).toMatchObject({ kind: "shape", id: 7 });
    // The shape's TR corner is the frame's TR corner, so it lands on the
    // quad's TR corner — expressed as a fraction of the shape's own box.
    close(100 + o.quad[1].x * 100, quad[1].x);
    close(0 + o.quad[1].y * 50, quad[1].y);
    // And an interior point agrees with the frame homography, which is the
    // whole claim: H∘G, not an approximation of it.
    const H = frameToQuad(frame, quad)!;
    const mid = H({ x: 150, y: 50 });
    const local = unitSquareTo(
      o.quad.map((p) => ({ x: 100 + p.x * 100, y: p.y * 50 })) as Quad,
    )!;
    const viaObject = local(0.5, 1);
    close(viaObject.x, mid.x);
    close(viaObject.y, mid.y);
  });

  it("composes onto a text's existing warp instead of replacing it", () => {
    // A text already sheared: its frame is the WARPED box, and the new quad
    // must start from where its corners are drawn now.
    const stored: Quad = [
      { x: 0.1, y: 0 },
      { x: 1.1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const base = { x: 50, y: 20, w: 100, h: 40 };
    const warpedFrame = { x: 50, y: 20, w: 110, h: 40 };
    const got = unwarpedBase(warpedFrame, stored);
    (["x", "y", "w", "h"] as const).forEach((k) => close(got[k], base[k]));

    const c: LayerContents = { raster: null, texts: [{ id: 4, frame: warpedFrame, quad: stored }], shapes: [] };
    // Translate the whole layer 10 px right: a pure translation of the drawn
    // corners, so the stored quad moves by exactly 10/100 in x.
    const plan = planLayerWarp(c, frame, rectQuad(10, 0, 200, 100))!;
    expect(plan.raster).toBeNull();
    const [o] = plan.objects;
    expect(o.kind).toBe("text");
    o.quad.forEach((p, i) => {
      close(p.x, stored[i].x + 0.1);
      close(p.y, stored[i].y);
    });
  });

  it("refuses the whole plan for a crossed quad — nothing half-lands", () => {
    const crossed: Quad = [
      { x: 200, y: 0 },
      { x: 0, y: 0 },
      { x: 200, y: 100 },
      { x: 0, y: 100 },
    ];
    expect(planLayerWarp({ raster: frame, texts: [], shapes: [] }, frame, crossed)).toBeNull();
  });
});

describe("readLayerContents — the engine's JSON, as the layer warp reads it", () => {
  it("tile-offsets text, reads FLAT quads, and treats all-zero as unwarped", () => {
    const texts = JSON.stringify([
      { id: 1, x: 10, y: 20, tile_offset_x: -2, tile_offset_y: -3, tile_w: 50, tile_h: 18, perspective: [0, 0, 0, 0, 0, 0, 0, 0] },
    ]);
    const shapes = JSON.stringify([
      { id: 9, x0: 60, y0: 60, x1: 20, y1: 30, perspective: [0, 0, 1, 0, 1, 1, 0.2, 1] },
      { id: 10, x0: 5, y0: 5, x1: 5, y1: 40, perspective: [0, 0, 1, 0, 1, 1, 0, 1] },
    ]);
    const c = readLayerContents(new Uint32Array([1, 2, 3, 4]), texts, shapes);
    expect(c.raster).toEqual({ x: 1, y: 2, w: 3, h: 4 });
    expect(c.texts).toEqual([{ id: 1, frame: { x: 8, y: 17, w: 50, h: 18 }, quad: IDENTITY_QUAD }]);
    // The zero-width line is skipped (no basis), the triangle-ish one kept.
    expect(c.shapes).toHaveLength(1);
    expect(c.shapes[0].basis).toEqual({ x: 20, y: 30, w: 40, h: 30 });
    expect(c.shapes[0].quad[3]).toEqual({ x: expect.closeTo(0.2, 5), y: 1 });
  });

  it("reads an empty bounds answer as a layer with no pixels", () => {
    expect(readLayerContents(new Uint32Array(0), "[]", "[]").raster).toBeNull();
    expect(readLayerContents(null, "not json", "[]")).toEqual({ raster: null, texts: [], shapes: [] });
  });
});
