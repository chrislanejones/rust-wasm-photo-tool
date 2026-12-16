// A layer's mask and Color Overlay through the real save and resume: the
// BUILT engine's `capture_state`, the app's decoder, the local record and the
// cloud archive, and `restoreLayerStack` / `restoreSavedSteps` into a fresh
// engine, as `useEngineCore.loadFromSaved` does it. Red before capture v4:
// the frame carried neither, so the resumed photo had no mask, no overlay,
// and neither did its undo steps.
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { decodeArchive, encodeArchive } from "./editArchive";
import { decodeCapture, type SavedEdit } from "./editPersistence";
import { isV7Saved, restoreLayerStack, restoreSavedSteps, type PngDecoder } from "./restoreLayerStack";

const WASM = path.resolve(__dirname, "../../..", "pkg/stamp_tool_bg.wasm");

interface Engine {
  load_image(px: Uint8Array): void;
  clear_history(): void;
  active_layer_id(): number;
  add_layer(name: string): number;
  add_layer_mask(id: number): boolean;
  restore_layer_mask(index: number, mask: Uint8Array): boolean;
  set_layer_color_overlay(id: number, r: number, g: number, b: number, opacity: number): boolean;
  get_layer_mask(index: number): Uint8Array;
  get_layers(): string;
  get_image_data(): Uint8Array;
  capture_state(): Uint8Array;
  undo(): boolean;
  redo(): boolean;
  free(): void;
}
interface Wasm {
  initSync(o: { module: Uint8Array }): void;
  ImageHorseTool: new (w: number, h: number) => Engine;
  decode_png_to_rgba(png: Uint8Array): { width: number; height: number; rgba: Uint8Array; free(): void };
}

if (!fs.existsSync(WASM)) {
  throw new Error("pkg/stamp_tool_bg.wasm is missing — run `pnpm run build:wasm` first.");
}
const wasm = (await import("stamp_tool")) as unknown as Wasm;
wasm.initSync({ module: fs.readFileSync(WASM) });

const W = 16;
const H = 12;

const decode: PngDecoder = async (png) => {
  const d = wasm.decode_png_to_rgba(png);
  const out = { rgba: new Uint8ClampedArray(d.rgba), w: d.width, h: d.height };
  d.free();
  return out;
};

/** A photo, then: Add Mask (painted with every byte different), a second
 *  layer, a Color Overlay on the photo. Three undo steps. */
function masked(): { t: Engine; mask: Uint8Array } {
  const t = new wasm.ImageHorseTool(W, H);
  const px = new Uint8Array(W * H * 4);
  for (let i = 0; i < px.length; i += 4) px.set([i % 251, 90, 200 - (i % 199), 255], i);
  t.load_image(px);
  t.clear_history();
  const id = t.active_layer_id();
  expect(t.add_layer_mask(id)).toBe(true);
  const mask = Uint8Array.from({ length: W * H }, (_, i) => (i * 7) & 0xff);
  expect(t.restore_layer_mask(0, mask)).toBe(true);
  t.add_layer("Top");
  expect(t.set_layer_color_overlay(id, 200, 100, 50, 0.5)).toBe(true);
  return { t, mask };
}

const overlays = (t: Engine) =>
  (JSON.parse(t.get_layers()) as Array<Record<string, unknown>>).map((l) => l.overlay ?? null);

/** Resume `saved` into a fresh engine the way `loadFromSaved` does. */
async function resume(saved: SavedEdit): Promise<Engine> {
  const t = new wasm.ImageHorseTool(saved.canvasW, saved.canvasH);
  const { rgba } = await decode(saved.canvasPng);
  t.load_image(new Uint8Array(rgba.buffer as ArrayBuffer));
  const tool = t as unknown as ImageHorseTool;
  expect(isV7Saved(saved)).toBe(true);
  await restoreSavedSteps(tool, saved, decode);
  await restoreLayerStack(tool, saved.layers, saved.activeLayerId, decode, { keepHistory: true, keepTextIds: true });
  return t;
}

/** The two engines show the same thing: pixels, mask, overlays. */
function same(a: Engine, b: Engine, when: string): void {
  expect(Array.from(b.get_image_data()), `${when}: composite`).toEqual(Array.from(a.get_image_data()));
  expect(Array.from(b.get_layer_mask(0)), `${when}: mask`).toEqual(Array.from(a.get_layer_mask(0)));
  expect(overlays(b), `${when}: overlays`).toEqual(overlays(a));
}

describe("a mask and a Color Overlay survive the save and the resume", () => {
  it("the capture carries them, one shared PNG for the mask", () => {
    const { t, mask } = masked();
    const cap = decodeCapture(t.capture_state());
    expect(cap.layers[0].overlay).toEqual({ r: 200, g: 100, b: 50, opacity: 0.5 });
    expect(cap.layers[0].mask).toBeInstanceOf(Uint8Array);
    expect(cap.layers[1].mask).toBeUndefined();
    const stepMasks = cap.undoStack.map((s) => s.layers?.[0]?.mask);
    expect(stepMasks[0]).toBeUndefined(); // before Add Mask
    expect(stepMasks[1]).toBe(cap.layers[0].mask); // the same object, stored once
    expect(stepMasks[2]).toBe(cap.layers[0].mask);
    expect(t.get_layer_mask(0)).toEqual(mask);
    t.free();
  });

  it.each([
    ["the local record", (cap: ReturnType<typeof decodeCapture>): SavedEdit => cap],
    [
      "the cloud archive",
      (cap: ReturnType<typeof decodeCapture>): SavedEdit =>
        decodeArchive(
          encodeArchive(
            cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
            JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
          ),
        ),
    ],
  ])("through %s: the photo, every undo step and the redo come back with them", async (_, through) => {
    const { t } = masked();
    const b = await resume(through(decodeCapture(t.capture_state())));
    same(t, b, "resumed");
    expect(Array.from(b.get_layer_mask(0)).some((v) => v !== 255)).toBe(true);
    for (const step of ["overlay", "second layer", "mask"]) {
      expect(t.undo()).toBe(true);
      expect(b.undo()).toBe(true);
      same(t, b, `undo ${step}`);
    }
    expect(b.get_layer_mask(0).length).toBe(0); // before Add Mask: no mask
    for (let i = 0; i < 3; i++) {
      expect(t.redo()).toBe(true);
      expect(b.redo()).toBe(true);
      same(t, b, `redo ${i + 1}`);
    }
    t.free();
    b.free();
  });
});
