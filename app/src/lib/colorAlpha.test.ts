// Real opacity for the colors the engine used to store as RGB only (op log
// v18, ADR-114): the text color and a shape's stroke. These are the boundary
// crossings — the alpha going into the engine, and coming back out of its JSON
// so a reselect or a re-edit does not re-commit it opaque.
import { describe, expect, it } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { textColorAlphaEngineArg } from "./textOverlaySettings";
import { editStateFromShape, hexWithAlpha, type ShapeMeta } from "./drawEditState";
import { placeStamp } from "./stamps";

describe("text color alpha → set_text_color_alpha", () => {
  it("reads the alpha byte itself, not a rounded percent", () => {
    expect(textColorAlphaEngineArg("#ff000080")).toBe(128);
    expect(textColorAlphaEngineArg("#FF000001")).toBe(1);
    expect(textColorAlphaEngineArg("#ff0000ff")).toBe(255);
  });
  it("is opaque for every color without one, and 0 for the transparent step", () => {
    expect(textColorAlphaEngineArg("#ff0000")).toBe(255);
    expect(textColorAlphaEngineArg("rgb(1, 2, 3)")).toBe(255);
    expect(textColorAlphaEngineArg("transparent")).toBe(0);
  });
});

describe("the engine's alpha back into the panel", () => {
  it("hexWithAlpha keeps a translucent byte and leaves opaque and older payloads plain", () => {
    expect(hexWithAlpha(1, 2, 3, 128)).toBe("#01020380");
    expect(hexWithAlpha(1, 2, 3, 255)).toBe("#010203");
    expect(hexWithAlpha(1, 2, 3, undefined)).toBe("#010203");
    expect(hexWithAlpha(1, 2, 3, 0)).toBe("transparent");
  });

  const shape = (a?: number): ShapeMeta => ({
    id: 4, kind: 4, x0: 0, y0: 0, x1: 50, y1: 20, r: 37, g: 99, b: 235, a,
    stroke_width: 6, arrow_style: 0, number: 0,
    fill_kind: 0, fill_r: 0, fill_g: 0, fill_b: 0, fill_a: 255,
    fill2_r: 0, fill2_g: 0, fill2_b: 0, fill2_a: 255, fill_angle: 0, fill_block: 16, points: [],
  });
  it("a reselected translucent arrow re-commits at its own alpha, not opaque", () => {
    expect(editStateFromShape(shape(0x40)).style?.strokeColor).toBe("#2563eb40");
    expect(editStateFromShape(shape()).style?.strokeColor).toBe("#2563eb");
  });
});

describe("placeStamp at an opacity", () => {
  it("sends the word's alpha and gives the border the same one, in one step", async () => {
    const calls: string[] = [];
    let rev = 0;
    const tool = {
      measure_text: () => [200, 40],
      oplog_edit_revision: () => rev,
      continue_step: () => calls.push("continue_step"),
      add_text_annotation: () => {
        rev++;
        calls.push("add");
        return 7;
      },
      set_text_align: () => calls.push("align"),
      set_text_border: (_id: number, _w: number, color: string, alpha: number) =>
        calls.push(`border ${color} ${alpha}`),
      set_text_color_alpha: (id: number, alpha: number) => calls.push(`alpha ${id} ${alpha}`),
    } as unknown as ImageHorseTool;
    expect(await placeStamp(tool, { label: "Half", color: "#dc262680", size: 48 }, 100, 100)).toBe(7);
    expect(calls).toContain("border #dc262680 128");
    expect(calls).toContain("alpha 7 128");
    // Every setter after the add joins its step.
    expect(calls.filter((c) => c === "continue_step")).toHaveLength(3);
  });
});
