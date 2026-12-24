// What "it" and "the circle" mean, and where a new shape goes (docs/19 Day 3).
import { describe, expect, it } from "vitest";
import { drawBox, type CanvasCommand } from "@/lib/canvasCommands";
import { adjustValues } from "./photoCommands";
import { resolveTarget } from "./useCanvasCommands";

const g = {
  shapes: [{ id: 1, kind: 1 }, { id: 2, kind: 0 }, { id: 3, kind: 0 }],
  texts: [{ id: 1 }],
} as never;
const none = { shapes: [], texts: [] };
const named = (word: string, name: "circle" | "rect" | "arrow") => ({ of: "named" as const, word, names: [name] });

describe("resolveTarget", () => {
  it('"it" is the pick, and only while it still exists', () => {
    expect(resolveTarget({ of: "any" }, g, { shapes: [2], texts: [] })).toEqual({ shapes: [2], texts: [] });
    expect(resolveTarget({ of: "any" }, g, { shapes: [9], texts: [] })).toContain("Nothing is selected");
  });
  it('"the circle" is the only one, whatever is picked', () => {
    expect(resolveTarget(named("circle", "circle"), g, { shapes: [2], texts: [] })).toEqual({ shapes: [1], texts: [] });
  });
  it("two of them: asks, unless one is picked", () => {
    expect(resolveTarget(named("square", "rect"), g, none)).toContain("more than one square");
    expect(resolveTarget(named("square", "rect"), g, { shapes: [3], texts: [] })).toEqual({ shapes: [3], texts: [] });
  });
  it("none of them: says so", () => {
    expect(resolveTarget(named("arrow", "arrow"), g, { shapes: [1], texts: [] })).toBe("There's no arrow on this layer");
  });
  it("all of them, or all of a kind", () => {
    expect(resolveTarget({ of: "all", word: "everything" }, g, none)).toEqual({ shapes: [1, 2, 3], texts: [1] });
    expect(resolveTarget({ of: "all", word: "square", names: ["rect"] }, g, none)).toEqual({ shapes: [2, 3], texts: [] });
    expect(resolveTarget({ of: "all", word: "text", only: "text" }, g, none)).toEqual({ shapes: [], texts: [1] });
    expect(resolveTarget({ of: "all", word: "arrow", names: ["arrow"] }, g, none)).toBe("There's no arrow on this layer");
  });
  it("shape 1 and text 1 are different things", () => {
    expect(resolveTarget({ of: "text" }, g, { shapes: [1], texts: [] })).toEqual({ shapes: [], texts: [1] });
  });
});

describe("drawBox", () => {
  const photo = { x: 10, y: 10, width: 600, height: 300 };
  const cmd = (over: object) => ({ do: "draw", shape: "circle", size: "medium", ...over }) as Extract<CanvasCommand, { do: "draw" }>;
  it("the middle of the photo, not of the padded canvas", () => {
    expect(drawBox(cmd({}), "circle", photo)).toEqual({ x0: 265, y0: 115, x1: 355, y1: 205 });
  });
  it("a big one in a corner stays on the photo", () => {
    const b = drawBox(cmd({ size: "large", cell: "bottom-right" }), "circle", photo);
    expect(b.x1).toBeLessThanOrEqual(610);
    expect(b.y1).toBe(310);
  });
  it("a second one in the same place steps aside", () => {
    const first = drawBox(cmd({}), "circle", photo);
    expect(drawBox(cmd({}), "circle", photo, [first]).x0).toBeGreaterThan(first.x0);
  });
  it("an arrow ends where it points", () => {
    const left = drawBox(cmd({ direction: "left" }), "arrow", photo);
    expect(left.x1).toBeLessThan(left.x0);
    expect(left.y1).toBe(left.y0);
    const up = drawBox(cmd({ direction: "up" }), "arrow", photo);
    expect(up.y1).toBeLessThan(up.y0);
    expect(up.x1).toBe(up.x0);
  });
});

describe("adjustValues", () => {
  it("moves one slider from where it means “as it is”, inside its ends", () => {
    expect(adjustValues({ contrast: 20 })).toEqual([0, 120, 100, 0, 0, 0, 0]);
    expect(adjustValues({ saturation: -100 })).toEqual([0, 100, 0, 0, 0, 0, 0]);
    expect(adjustValues({ brightness: 500 })).toEqual([100, 100, 100, 0, 0, 0, 0]);
  });
});
