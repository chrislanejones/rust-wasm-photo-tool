// The op-log resume with Time Machine branches, through the app's own restore
// (`restoreBranchesOverLog`) and the BUILT engine: the engine checks each saved
// step against the log's state at its place (src/log_history.rs), so a photo
// whose steps come back a little differently from how they were saved must still
// pass. Two things do: a shape's id and perspective aren't restored, and the
// app decodes PNGs through a 2D canvas, which rounds translucent colors.
import * as fs from "node:fs";
import * as path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { decodePng } from "./__fixtures__/nodePng";
import { decodeCapture, type SavedEdit } from "./editPersistence";
import { restoreBranchesOverLog } from "./restoreLayerStack";

const diagnostics = vi.hoisted(() => [] as string[]);
vi.mock("@/lib/diagnosticsLog", () => ({ logDiagnostic: (_s: string, m: string) => diagnostics.push(m) }));
vi.mock("@/lib/engineFonts", () => ({ ensureEngineFontsForRestore: async () => {} }));

const WASM = path.resolve(__dirname, "../../..", "pkg/stamp_tool_bg.wasm");
type Tool = Record<string, (...a: unknown[]) => unknown>;
interface Wasm {
  initSync(o: { module: Uint8Array }): void;
  ImageHorseTool: new (w: number, h: number) => Tool;
}
const wasm = (await import("stamp_tool")) as unknown as Wasm;
wasm.initSync({ module: fs.readFileSync(WASM) });

const W = 160;
const H = 120;

/** `decodePngToRgba` in useEngineCore: a 2D canvas keeps color × alpha. */
const throughCanvas = async (png: Uint8Array) => {
  const { rgba, w, h } = await decodePng(png);
  const out = new Uint8ClampedArray(rgba);
  for (let i = 0; i < out.length; i += 4) {
    const a = out[i + 3];
    for (let c = 0; c < 3; c++) out[i + c] = a === 0 ? 0 : Math.round((Math.round((out[i + c] * a) / 255) * 255) / a);
  }
  return { rgba: out, w, h };
};

function photo(alpha: (x: number) => number): Uint8Array {
  const px = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.set([(x * 7) & 255, (y * 5) & 255, (x * y) & 255, alpha(x)], (y * W + x) * 4);
  return px;
}

function stroke(t: Tool, x: number, color: string) {
  t.paint_down(x, 20, 8, color, 1, 0.6, "off");
  t.paint_move(x + 10, 60);
  t.paint_up();
  t.recomposite();
}

/** Every kind of object, a stroke between them, then a fork. */
function edited(alpha: (x: number) => number): Tool {
  const t = new wasm.ImageHorseTool(W, H);
  t.set_history_forks(true);
  t.set_oplog_undo(true);
  t.load_image(photo(alpha));
  t.clear_history();
  const shape = (kind: number, x: number) => {
    const id = t.add_shape_annotation(kind, x + 0.37, 10.1, x + 30.9, 40.6, "#ff0000", 2.5, 1, 1, "#00ff00", "#0000ff", 30, 0, 1, 5, 12.5, new Uint16Array([3, 3, 3, 3]), 180);
    t.recomposite();
    return id as number;
  };
  shape(0, 5);
  const warped = shape(1, 40);
  t.set_shape_perspective(warped, new Float32Array([0, 0, 1.1, 0.1, 1, 1, 0.1, 0.9]));
  t.recomposite();
  shape(4, 80);
  t.add_pin_annotation(100, 60, 120, 80, 3, "#aa00aa", 0);
  t.recomposite();
  t.add_text_annotation("Crack", 14.5, 10, 20, 30, true, 30, 70, 12, 2, 200, 0, 0, 200, 4, 3, 0, "");
  t.recomposite();
  stroke(t, 20, "#123456");
  stroke(t, 60, "#654321");
  t.undo();
  stroke(t, 90, "#00ff00"); // the fork
  expect(t.oplog_active(), "the scenario runs on the log").toBe(true);
  expect(t.history_branch_count()).toBe(1);
  return t;
}

const record = (t: Tool) => ({ ...decodeCapture(t.capture_state() as Uint8Array), archiveVersion: 7 }) as unknown as SavedEdit;

function resumed(t: Tool): Tool {
  const r = new wasm.ImageHorseTool(1, 1);
  r.set_history_forks(true);
  r.set_oplog_undo(true);
  expect(
    r.oplog_restore_png(t.oplog_keyframe_png(0), t.oplog_keyframe_annotations(0), t.oplog_encoded_ops(0, t.oplog_op_count()), t.oplog_cursor()),
  ).toBe(true);
  return r;
}

describe("branches come back over the op log", () => {
  beforeEach(() => { diagnostics.length = 0; });

  it.each([
    ["an opaque photo", () => 255],
    ["a translucent photo", (x: number) => 20 + x],
  ])("%s with every kind of object keeps them", async (_name, alpha) => {
    const t = edited(alpha);
    const r = resumed(t);
    expect(await restoreBranchesOverLog(r as never, record(t), throughCanvas)).toBe(1);
    expect(diagnostics).toEqual([]);
    expect(r.undo_count()).toBe(t.undo_count());
    expect(r.history_labels()).toBe(t.history_labels());
    expect(r.composite_hash_hex()).toBe(t.composite_hash_hex());
  });

  it("a record saved before a stroke that changed no pixel gives none, and says so", async () => {
    const t = edited(() => 255);
    t.paint_down(5, 110, 3, "#0000ff", 1, 1, "off");
    t.paint_up();
    t.recomposite();
    const saved = record(t);
    t.paint_down(5, 110, 3, "#0000ff", 1, 1, "off");
    t.paint_up();
    t.recomposite();
    const r = resumed(t);
    expect(await restoreBranchesOverLog(r as never, saved, throughCanvas)).toBe(0);
    expect(diagnostics.join()).toContain("not the op log's states");
    expect(r.composite_hash_hex()).toBe(t.composite_hash_hex());
    expect(r.undo_count()).toBe(t.undo_count());
    expect(r.oplog_active()).toBe(true);
  });
});
