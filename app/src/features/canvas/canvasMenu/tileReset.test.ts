import { describe, expect, it } from "vitest";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import type { ToolSettings } from "@/lib/types";
import { resetTileSettings } from "./tileReset";

const edited: ToolSettings = {
  ...defaultToolSettings,
  brushColor: "#123456",
  brushSize: 3,
  brushOpacity: 40,
  brushHardness: 10,
  paintStabilizer: "high",
  blurMode: "solid",
  blurSize: 100,
  eraserSize: 90,
  eraserOpacity: 20,
  textColor: "#abcdef",
};

describe("resetTileSettings", () => {
  it("Brush resets only the brush's own fields", () => {
    const r = resetTileSettings(edited, "brush");
    expect(r.brushColor).toBe(defaultToolSettings.brushColor);
    expect(r.brushSize).toBe(defaultToolSettings.brushSize);
    expect(r.brushOpacity).toBe(defaultToolSettings.brushOpacity);
    expect(r.brushHardness).toBe(defaultToolSettings.brushHardness);
    // The shared stabilizer and every other tool's fields are untouched.
    expect(r.paintStabilizer).toBe("high");
    expect(r.blurSize).toBe(100);
    expect(r.eraserSize).toBe(90);
    expect(r.textColor).toBe("#abcdef");
  });

  it("Blur and Eraser reset their own fields and leave the brush alone", () => {
    const blur = resetTileSettings(edited, "blur-brush");
    expect(blur.blurMode).toBe(defaultToolSettings.blurMode);
    expect(blur.blurSize).toBe(defaultToolSettings.blurSize);
    expect(blur.brushSize).toBe(3);
    const eraser = resetTileSettings(edited, "eraser");
    expect(eraser.eraserSize).toBe(defaultToolSettings.eraserSize);
    expect(eraser.eraserOpacity).toBe(defaultToolSettings.eraserOpacity);
    expect(eraser.paintStabilizer).toBe("high");
    expect(eraser.brushColor).toBe("#123456");
  });

  it("does not mutate its input", () => {
    const copy = { ...edited };
    resetTileSettings(edited, "brush");
    expect(edited).toEqual(copy);
  });
});
