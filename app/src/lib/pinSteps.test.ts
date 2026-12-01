import { describe, it, expect } from "vitest";
import { nextAfterDrop, nextPinNumber, parsePinLabel, pinSequence } from "./pinSteps";
import { pinLabelFontPx, pinLabelKind, pinLabelText } from "./pinLabel";

const pin = (number: number) => ({ kind: 5, number });

describe("pinSequence", () => {
  it("reads the active layer's pins and ignores other shapes", () => {
    expect(pinSequence([pin(1), { kind: 0, number: 0 }, pin(2), pin(3)])).toEqual({ max: 3, gaps: false });
    expect(pinSequence([])).toEqual({ max: 0, gaps: false });
  });

  it("a hole, a repeat or a sequence not starting at 1 is a gap", () => {
    expect(pinSequence([pin(1), pin(3), pin(4)]).gaps).toBe(true);
    expect(pinSequence([pin(1), pin(2), pin(2)]).gaps).toBe(true);
    expect(pinSequence([pin(2), pin(3)]).gaps).toBe(true);
    expect(pinSequence([pin(3), pin(1), pin(2)]).gaps).toBe(false); // drawn out of order is fine
  });
});

describe("nextPinNumber", () => {
  it("defaults to after the last pin", () => {
    expect(nextPinNumber(4, null)).toBe(5);
    expect(nextPinNumber(0, null)).toBe(1);
  });

  it("a requested number inserts, kept inside 1…max + 1", () => {
    expect(nextPinNumber(4, 3)).toBe(3);
    expect(nextPinNumber(4, 9)).toBe(5);
    expect(nextPinNumber(4, 0)).toBe(1);
  });
});

describe("nextAfterDrop", () => {
  it("an insert keeps inserting after itself, then falls back to the default", () => {
    expect(nextAfterDrop(3, 5, 3)).toBe(4);
    expect(nextAfterDrop(5, 5, 5)).toBeNull();
    expect(nextAfterDrop(5, 5, null)).toBeNull();
  });
});

describe("Roman pin labels (kind 2)", () => {
  it("draws and reads back I … MMMCMXCIX; digits outside that range", () => {
    expect(pinLabelText(4, 2)).toBe("IV");
    expect(pinLabelText(1994, 2)).toBe("MCMXCIV");
    expect(pinLabelText(4000, 2)).toBe("4000");
    for (const n of [1, 4, 9, 14, 40, 90, 400, 1994, 3999]) {
      expect(parsePinLabel(pinLabelText(n, 2), "roman")).toBe(n);
    }
  });

  it("the style decides an ambiguous label: C is the 3rd letter, or 100", () => {
    expect(parsePinLabel("C")).toBe(3);
    expect(parsePinLabel("c", "roman")).toBe(100);
    expect(parsePinLabel("12", "roman")).toBe(12);
    expect(parsePinLabel("IIII", "roman")).toBeNull();
    expect(parsePinLabel("VX", "roman")).toBeNull();
    expect(parsePinLabel("AB", "roman")).toBeNull();
  });

  it("the stored kind byte per style", () => {
    expect([pinLabelKind("numbers"), pinLabelKind("letters"), pinLabelKind("roman"), pinLabelKind(undefined)]).toEqual([0, 1, 2, 0]);
  });
});

describe("parsePinLabel", () => {
  it("reads digits and letters, the inverse of pinLabelText", () => {
    expect(parsePinLabel("3")).toBe(3);
    expect(parsePinLabel(" c ")).toBe(3);
    for (const n of [1, 26, 27, 52, 703]) expect(parsePinLabel(pinLabelText(n, 1))).toBe(n);
  });

  it("refuses what is neither", () => {
    expect(parsePinLabel("")).toBeNull();
    expect(parsePinLabel("0")).toBeNull();
    expect(parsePinLabel("3b")).toBeNull();
    expect(parsePinLabel("-2")).toBeNull();
  });
});

describe("pinLabelFontPx — the preview's label fits its disc", () => {
  it("a short label keeps the engine's size; a long one shrinks until its box fits", () => {
    expect(pinLabelFontPx("7", 20)).toBe(24); // 1.2 r
    expect(pinLabelFontPx("12", 20)).toBe(19); // 1.9 r / 2
    for (const label of ["LXXXVIII", "MMMDCCCLXXXVIII", "1000"]) {
      for (const r of [11, 20, 38]) {
        const fs = pinLabelFontPx(label, r);
        const reach = Math.hypot((label.length * 0.62 * fs) / 2, (0.72 * fs) / 2);
        expect(reach, `${label} @ r ${r}`).toBeLessThanOrEqual(r * 0.92 + 1e-9);
      }
    }
  });
});
