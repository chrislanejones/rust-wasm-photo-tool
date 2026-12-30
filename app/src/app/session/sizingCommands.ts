// The spoken edits that change the photo's size (docs/19 Day 5): "crop to a
// square", "take 100 pixels off the left", "resize to 1920 wide", "quality 80".
//
// The same roads the panels end in: `cropTracked` (so an SVG's own crop is
// kept), the Resize panel's Apply (session/useResizeCompress), and the Quality
// slider's release. Every size is the PHOTO's, never the canvas border's.
import type { ImageHorseTool } from "stamp_tool";
import { anchoredCropRect } from "@/lib/batchCrop";
import type { CanvasCommandOutcome, CropSide, PhotoSize, Rect, SizingCommand } from "@/lib/canvasCommands";
import { theCropBox, theResizePhoto } from "@/lib/photoGeometry";
import { cropTracked } from "@/stores/useSvgSourceStore";
import { useToolStore } from "@/stores/useToolStore";

/** The longest side a spoken resize makes: past it, canvases start failing. */
export const MAX_RESIZE_SIDE = 12_000;

/** Where the picture a save writes sits in the document. */
async function photoBox(tool: ImageHorseTool): Promise<Rect> {
  const b = await tool.export_bounds();
  return { x: b[0]!, y: b[1]!, width: b[2]!, height: b[3]! };
}

const px = (w: number, h: number) => `${w} by ${h} pixels`;

/** The part of a `w` × `h` photo a crop keeps, or why it can't. */
export function cropRect(cmd: Extract<SizingCommand, { do: "crop" | "crop-side" }>, w: number, h: number): Rect | string {
  if (cmd.do === "crop-side") return cutSides(cmd.side, cmd.by, cmd.unit, w, h);
  if ("ratio" in cmd) {
    const r = anchoredCropRect(w, h, cmd.ratio[0], cmd.ratio[1], cmd.keep);
    return r.width === w && r.height === h ? "The photo is already that shape" : r;
  }
  const [cw, ch] = cmd.px;
  if (cw > w || ch > h) return `The photo is only ${px(w, h)}`;
  if (cw === w && ch === h) return "The photo is already that size";
  const col = cmd.keep.endsWith("left") ? 0 : cmd.keep.endsWith("right") ? 1 : 0.5;
  const row = cmd.keep.startsWith("top") ? 0 : cmd.keep.startsWith("bottom") ? 1 : 0.5;
  return { x: Math.round((w - cw) * col), y: Math.round((h - ch) * row), width: cw, height: ch };
}

function cutSides(side: CropSide, by: number, unit: "pixels" | "percent", w: number, h: number): Rect | string {
  const off = (at: CropSide, length: number) =>
    side !== at && side !== "every" ? 0 : unit === "pixels" ? by : Math.round((length * by) / 100);
  const [l, r, t, b] = [off("left", w), off("right", w), off("top", h), off("bottom", h)];
  if (l + r + t + b === 0) return "Nothing changed";
  if (w - l - r < 1 || h - t - b < 1) return `That's more than there is — the photo is ${px(w, h)}`;
  return { x: l, y: t, width: w - l - r, height: h - t - b };
}

/** The size a resize comes to, or why it can't. */
export function resizeTo(to: PhotoSize, w: number, h: number): { w: number; h: number } | string {
  const at = (scale: number) => ({ w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) });
  let size: { w: number; h: number };
  if ("percent" in to) size = at(to.percent / 100);
  else if ("w" in to && "h" in to) {
    // A pixel or two of rounding is the same shape. More would stretch it.
    if (Math.abs(to.w / to.h / (w / h) - 1) > 0.01) return `That would stretch the photo — say “resize to ${to.w} wide”, or crop it first`;
    size = { w: to.w, h: to.h };
  } else size = "w" in to ? { w: to.w, h: at(to.w / w).h } : { w: at(to.h / h).w, h: to.h };
  if (size.w === w && size.h === h) return "The photo is already that size";
  if (Math.max(size.w, size.h) > MAX_RESIZE_SIDE) return `That's too big — ${MAX_RESIZE_SIDE} pixels a side is the most`;
  return size;
}

export async function runSizing(tool: ImageHorseTool, cmd: SizingCommand): Promise<CanvasCommandOutcome> {
  switch (cmd.do) {
    case "crop-box": {
      const box = theCropBox();
      if (!box || !useToolStore.getState().cropSelectionActive) return "Draw a crop box first, or say “crop to a square”";
      await box.apply();
      return null;
    }
    case "crop":
    case "crop-side": {
      const photo = await photoBox(tool);
      const r = cropRect(cmd, photo.width, photo.height);
      if (typeof r === "string") return r;
      await cropTracked(tool, photo.x + r.x, photo.y + r.y, r.width, r.height);
      theCropBox()?.clear();
      return null;
    }
    case "resize": {
      const photo = await photoBox(tool);
      const size = resizeTo(cmd.to, photo.width, photo.height);
      if (typeof size === "string") return size;
      const resize = theResizePhoto();
      if (!resize) return "Resize isn't available right now";
      theCropBox()?.clear();
      return resize(size.w, size.h);
    }
    case "quality": {
      if (cmd.value < 10 || cmd.value > 100) return "Quality goes from 10 to 100";
      if ((await tool.export_quality()) === cmd.value) return `Quality is already ${cmd.value}`;
      tool.commit_export_quality(cmd.value);
      return null;
    }
  }
}
