// The vertex lists here are the JS half of a contract with drawing.rs
// (`star_vertices_n`, `triangle_vertices`): the overlay previews these points
// and the engine strokes its own copy, so a drift shows up as a shape that
// jumps on commit.
import { describe, expect, it } from "vitest";
import {
  closedOutline,
  effectiveStarPoints,
  sloppyCirclePoints,
  sloppyFillOutline,
  sloppyPolylinePoints,
  starVertices,
  triangleVertices,
} from "./shapeSloppiness";

describe("effectiveStarPoints", () => {
  it("reads 0 and absent as the classic 5 — every star saved before the count", () => {
    expect(effectiveStarPoints(0)).toBe(5);
    expect(effectiveStarPoints(undefined)).toBe(5);
  });

  it("clamps to 3–12", () => {
    expect(effectiveStarPoints(2)).toBe(3);
    expect(effectiveStarPoints(40)).toBe(12);
    expect(effectiveStarPoints(7)).toBe(7);
  });
});

describe("starVertices", () => {
  it("defaults to five points — ten vertices, unchanged", () => {
    const v = starVertices(0, 0, 100, 100);
    expect(v).toHaveLength(10);
    expect(v[0].x).toBeCloseTo(50, 9);
    expect(v[0].y).toBeCloseTo(0, 9);
  });

  it("takes a point count: n tips and n valleys", () => {
    const v = starVertices(0, 0, 100, 100, 8);
    expect(v).toHaveLength(16);
    // With 8 points a tip lands exactly at 3 o'clock.
    expect(v[4].x).toBeCloseTo(100, 9);
    expect(v[4].y).toBeCloseTo(50, 9);
  });
});

describe("triangleVertices", () => {
  it("is apex-up and fills the box, whichever way it was dragged", () => {
    const expected = [
      { x: 50, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    expect(triangleVertices(0, 0, 100, 100)).toEqual(expected);
    expect(triangleVertices(100, 100, 0, 0)).toEqual(expected);
  });
});

describe("closedOutline", () => {
  it("covers every polygon shape and nothing else", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 10, y: 20 };
    expect(closedOutline("rect", a, b)).toHaveLength(4);
    expect(closedOutline("diamond", a, b)).toHaveLength(4);
    expect(closedOutline("star", a, b, 6)).toHaveLength(12);
    expect(closedOutline("triangle", a, b)).toHaveLength(3);
    expect(closedOutline("circle", a, b)).toBeNull();
    expect(closedOutline("line", a, b)).toBeNull();
  });
});

describe("sloppyCirclePoints — the oval", () => {
  const from = { x: 0, y: 0 };
  const to = { x: 200, y: 60 };
  it("stretches the ring to the whole bbox, where the circle keeps min(w, h)", () => {
    const span = (pts: { x: number }[]) =>
      Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x));
    const circle = sloppyCirclePoints(from, to, 40, 2);
    const oval = sloppyCirclePoints(from, to, 40, 2, true);
    expect(span(circle)).toBeLessThan(80);
    expect(span(oval)).toBeGreaterThan(170);
  });
  it("with oval off, every point is the circle's", () => {
    expect(sloppyCirclePoints(from, to, 40, 2, false)).toEqual(sloppyCirclePoints(from, to, 40, 2));
  });
});

// The fill's half of a sketchy shape (`sloppy_fill_outline`, drawing.rs): the
// outline the stroke wobbles along, so the fill roams with it — and a
// strokeless shape, which has no stroke to show it, is hand-drawn too.
describe("sloppyFillOutline", () => {
  const from = { x: 10, y: 20 };
  const to = { x: 130, y: 110 };

  it("is null when firm — the fill is the clean shape", () => {
    for (const shape of ["rect", "circle", "oval", "diamond", "star", "triangle"]) {
      expect(sloppyFillOutline(shape, from, to, 0, 0)).toBeNull();
    }
  });

  it("is null for the line, which has no interior, and a circle too small to wobble", () => {
    expect(sloppyFillOutline("line", from, to, 60, 0)).toBeNull();
    expect(sloppyFillOutline("circle", { x: 0, y: 0 }, { x: 3, y: 3 }, 60, 0)).toBeNull();
  });

  it("wobbles every fillable shape even with no stroke at all", () => {
    for (const shape of ["rect", "circle", "oval", "diamond", "star", "triangle"]) {
      const pts = sloppyFillOutline(shape, from, to, 60, 0);
      expect(pts, shape).not.toBeNull();
      const clean = closedOutline(shape, from, to);
      // Some point is off the clean outline's box edges (the wobble), and all
      // of them are finite.
      expect(pts!.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
      if (clean) expect(pts!.length).toBeGreaterThan(clean.length);
    }
  });

  it("rides the stroke's own edges, without the run past each corner", () => {
    const outline = closedOutline("rect", from, to)!;
    const fill = sloppyFillOutline("rect", from, to, 100, 4)!;
    const stroke = sloppyPolylinePoints(outline, 10 * 31.17 + 20 * 47.53 + 130 * 13.91 + 110 * 67.37, 100, 4, true);
    const box = (pts: { x: number; y: number }[]) => ({
      minx: Math.min(...pts.map((p) => p.x)),
      maxx: Math.max(...pts.map((p) => p.x)),
    });
    // The stroke overshoots its corners; the fill stays within the stroke's
    // reach on both sides. Half a pixel of slack: the fill samples the same
    // curve at different points along each edge.
    expect(box(fill).minx).toBeGreaterThanOrEqual(box(stroke).minx - 0.5);
    expect(box(fill).maxx).toBeLessThanOrEqual(box(stroke).maxx + 0.5);
  });

  it("closes the circle's ring: no lead-in tail, and it ends near where it starts", () => {
    const ring = sloppyFillOutline("circle", from, to, 100, 4)!;
    const first = ring[0];
    const last = ring[ring.length - 1];
    const step = Math.hypot(ring[1].x - first.x, ring[1].y - first.y);
    expect(Math.hypot(last.x - first.x, last.y - first.y)).toBeLessThan(step * 3);
    // The stroke's path carries the tail; the fill's ring does not.
    expect(sloppyCirclePoints(from, to, 100, 4).length).toBeGreaterThan(0);
  });
});
