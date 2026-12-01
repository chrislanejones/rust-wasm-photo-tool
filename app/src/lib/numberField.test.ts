import { describe, expect, it } from "vitest";
import { parseDraft, pxPerStep, quantize, scrubValue, stepDecimals } from "./numberField";

describe("quantize", () => {
  it("integers: snap and clamp", () => {
    expect(quantize(20.4, 1, 50)).toBe(20);
    expect(quantize(20.5, 1, 50)).toBe(21);
    expect(quantize(-3, 1, 50)).toBe(1);
    expect(quantize(999, 1, 50)).toBe(50);
  });
  it("decimals land on the step grid with no float noise", () => {
    expect(quantize(0.1 + 0.2, 0, 1, 0.1)).toBe(0.3);
    expect(quantize(1.234, 0, 3, 0.01)).toBe(1.23);
    expect(stepDecimals(0.05)).toBe(2);
    expect(stepDecimals(1e-7)).toBe(7);
  });
  it("negative ranges and a grid that starts at min", () => {
    expect(quantize(-7, -20, 20, 5)).toBe(-5);
    expect(quantize(-13, -20, 20, 5)).toBe(-15);
    expect(quantize(4, 1, 9, 2)).toBe(5); // 1, 3, 5, 7, 9
  });
  it("large values", () => {
    expect(quantize(123456.7, 0, 1_000_000)).toBe(123457);
  });
  it("never NaN", () => {
    expect(quantize(Number.NaN, 4, 64)).toBe(4);
    expect(quantize(Number.POSITIVE_INFINITY, 4, 64)).toBe(4);
  });
});

describe("scrubbing", () => {
  it("a whole range in about 200px, bounded 1–8px a step", () => {
    expect(pxPerStep(1, 100)).toBe(2.0202020202020203);
    expect(pxPerStep(0, 8)).toBe(8);
    expect(pxPerStep(0, 100_000)).toBe(1);
  });
  it("measures from the start value, so moves don't accumulate rounding", () => {
    // 1–50: ~4.08px a step. Ten 1px moves = one 10px move, not ten zeros.
    const per = (dx: number) => scrubValue(20, dx, 1, 50);
    expect(per(10)).toBe(scrubValue(20, 10, 1, 50));
    expect(per(10)).toBe(22);
    expect(per(-10)).toBe(18);
    expect(per(-10_000)).toBe(1);
    expect(per(10_000)).toBe(50);
  });
});

describe("parseDraft", () => {
  it("half-typed numbers are not numbers yet", () => {
    for (const t of ["", " ", "-", ".", "-.", "1e", "abc"]) expect(parseDraft(t), t).toBeNull();
  });
  it("finished ones are", () => {
    expect(parseDraft("12")).toBe(12);
    expect(parseDraft("-4.5")).toBe(-4.5);
    expect(parseDraft(" 0.25 ")).toBe(0.25);
  });
});
