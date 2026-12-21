// Time Machine branches (ADR-113, the `history-forks` Beta) through the BUILT
// engine's `capture_state` and the app's decoder. Doc 23 step 1: the capture
// carries the branches, as a BRCH tail after the MASK trailer, only with the
// Beta on. Red before it: the engine wrote no branches, and once it did, a
// decoder without the tail threw "frame not fully consumed" on every save.
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { decodeArchive, encodeArchive } from "./editArchive";
import { decodeCapture, type CapturedState } from "./editPersistence";

const WASM = path.resolve(__dirname, "../../..", "pkg/stamp_tool_bg.wasm");

interface Engine {
  load_image(px: Uint8Array): void;
  clear_history(): void;
  set_history_forks(on: boolean): void;
  history_branch_count(): number;
  adjust_brightness(delta: number): void;
  add_layer(name: string): number;
  add_layer_mask(id: number): boolean;
  undo(): boolean;
  capture_state(): Uint8Array;
  free(): void;
}
interface Wasm {
  initSync(o: { module: Uint8Array }): void;
  ImageHorseTool: new (w: number, h: number) => Engine;
}

if (!fs.existsSync(WASM)) {
  throw new Error("pkg/stamp_tool_bg.wasm is missing — run `pnpm run build:wasm` first.");
}
const wasm = (await import("stamp_tool")) as unknown as Wasm;
wasm.initSync({ module: fs.readFileSync(WASM) });

const W = 16;
const H = 12;

/** Two layers, the top one masked; three brightness steps; undo two; one
 *  more edit, which (Beta on) keeps the two undone steps as a branch. */
function forked(forks: boolean): Engine {
  const t = new wasm.ImageHorseTool(W, H);
  t.set_history_forks(forks);
  t.load_image(new Uint8Array(W * H * 4).fill(100));
  t.clear_history();
  const top = t.add_layer("top");
  expect(t.add_layer_mask(top)).toBe(true);
  t.adjust_brightness(10 / 255);
  t.adjust_brightness(5 / 255);
  t.adjust_brightness(3 / 255);
  expect(t.undo()).toBe(true);
  expect(t.undo()).toBe(true);
  t.adjust_brightness(7 / 255);
  expect(t.history_branch_count()).toBe(forks ? 1 : 0);
  return t;
}

describe("the capture carries the Time Machine branches", () => {
  it("decodes the branch: where it forks, its steps, their layers and masks", () => {
    const t = forked(true);
    const cap = decodeCapture(t.capture_state());
    expect(cap.branches).toHaveLength(1);
    const [b] = cap.branches!;
    // It forks at the state the edit was made on: now the top undo step.
    expect(b.fork).toEqual({ kind: 0, index: cap.undoStack.length - 1 });
    expect(b.label).toBe("Brightness");
    expect(b.steps).toHaveLength(2);
    for (const step of b.steps) {
      expect(step.layers).toHaveLength(2);
      expect(step.layers![1].mask).toBeInstanceOf(Uint8Array);
      // The mask is the live layer's, unchanged: the same object, stored once.
      expect(step.layers![1].mask).toBe(cap.layers[1].mask);
      expect(step.exportQuality).toBe(cap.exportQuality);
    }
    t.free();
  });

  it("names pixels the frame already carries instead of sending them again", () => {
    const t = new wasm.ImageHorseTool(W, H);
    t.set_history_forks(true);
    t.load_image(new Uint8Array(W * H * 4).fill(100));
    t.clear_history();
    t.adjust_brightness(10 / 255); // s1
    t.adjust_brightness(5 / 255); // s2
    expect(t.undo()).toBe(true);
    expect(t.undo()).toBe(true);
    t.adjust_brightness(10 / 255); // live: s1's pixels again; branch [s1, s2]
    const cap = decodeCapture(t.capture_state());
    const [b] = cap.branches!;
    expect(b.fork).toEqual({ kind: 0, index: 0 });
    expect(b.steps[0].png).toBe(cap.canvasPng); // the canvas: one object
    expect(b.steps[1].png).not.toBe(cap.canvasPng);
    t.free();
  });

  it("with the Beta off, nothing: no branches, as before", () => {
    const t = forked(false);
    const cap = decodeCapture(t.capture_state());
    expect("branches" in cap).toBe(false);
    t.free();
  });
});

/** The cloud leg's archive for a capture, as `useEditPersistence` writes it. */
const archive = (cap: CapturedState) =>
  encodeArchive(
    cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
    JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
    cap.branches,
  );

describe("the archive carries the Time Machine branches (doc 23 step 2)", () => {
  it("the cloud archive gives back the branches the capture had, pixels shared with the steps", () => {
    const t = forked(true);
    const cap = decodeCapture(t.capture_state());
    const e = decodeArchive(archive(cap));
    expect(e.branches).toEqual(cap.branches);
    // The branch's masked layer is the live mask's object, as in the capture.
    expect(e.branches![0].steps[0].layers![1].mask).toBe(e.layers![1].mask);
    t.free();
  });

  it("with the Beta off the archive is the one this capture always made: no BRCH", () => {
    const t = forked(false);
    const cap = decodeCapture(t.capture_state());
    expect(cap.branches).toBeUndefined();
    const a = archive(cap);
    expect(decodeArchive(a).branches).toBeUndefined();
    expect(a).toEqual(encodeArchive(
      cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
      JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
    ));
    t.free();
  });
});
