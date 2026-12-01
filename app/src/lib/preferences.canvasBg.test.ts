import { describe, expect, it } from "vitest";
import { canvasBgToRgba } from "./preferences";

describe("canvasBgToRgba — the backing canvas keeps the row's opacity", () => {
  it("transparent is alpha 0; #rrggbb opaque; #rrggbbaa its own alpha", () => {
    expect(canvasBgToRgba("transparent")).toEqual({ r: 0, g: 0, b: 0, a: 0 });
    expect(canvasBgToRgba("#ff0010")).toEqual({ r: 255, g: 0, b: 16, a: 255 });
    expect(canvasBgToRgba("#ff001080")).toEqual({ r: 255, g: 0, b: 16, a: 128 });
    expect(canvasBgToRgba("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 255 });
  });
});
