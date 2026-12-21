// Time Machine (ADR-113 §5.2, ADR-120): restoring a saved branch costs no more
// wasm memory than the undo cap counts for it. Built engine, release wasm.
//
// Measured 12-18-2026 at 24 MP: restoring 4 branches reached 1,284 MiB, 406
// MiB over the 512 MiB cap + 4 × D, while the same edits with forks off
// stayed within. Each branch step grew memory by about 2 × D, against the
// 1 × D `Snapshot::bytes` counts:
//   - `push_restored_layer` took `&[u8]`, so the layer's pixels were in wasm
//     twice at its peak (wasm-bindgen's copy, then the layer's),
//   - a packed one-layer step held its composite PNG beside its layer's PNG,
//     the same pixels encoded twice, and built a composite-sized scratch
//     to make it, and
//   - each held PNG kept its encoder's doubling spare capacity.
//
// At 1200 × 800: 1.91 × D a step on #670's build, 0.45 × D after the fix
// (about the step's own PNG). `BRANCH_MEMORY_PKG=<another pkg dir>` runs it
// against another build; that is how the red was taken.
//
// wasm memory only grows, so the document is MADE in one engine instance and
// RESTORED in a fresh one (the glue imported under its own URL), whose memory
// is the measure.
import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { encodeArchive, readArchive } from "./editArchive";
import { decodeCapture } from "./editPersistence";
import { restoreLayerStack, restoreSavedBranches, restoreSavedSteps } from "./restoreLayerStack";
import { decodePng } from "./__fixtures__/nodePng";

const PKG = path.resolve(process.env.BRANCH_MEMORY_PKG ?? path.join(__dirname, "../../..", "pkg"));
type Tool = Record<string, (...a: unknown[]) => unknown>;
interface Glue {
  initSync(o: { module: Uint8Array }): { memory: WebAssembly.Memory };
  ImageHorseTool: new (w: number, h: number) => Tool;
}

async function instance(tag: string) {
  const url = `${pathToFileURL(path.join(PKG, "stamp_tool.js")).href}?${tag}`;
  const glue = (await import(/* @vite-ignore */ url)) as Glue;
  const { memory } = glue.initSync({ module: fs.readFileSync(path.join(PKG, "stamp_tool_bg.wasm")) });
  return { glue, memory };
}

const W = 1200;
const H = 800;
const D = W * H * 4;

/** The photo ADR-113's "Measured" table used (`editArchive.budget.test.ts`):
 *  smooth fields plus grain, so its PNG is not small (a real photo's isn't). */
function photo(): Uint8Array {
  const px = new Uint8Array(D);
  let s = 0x2545f491;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const g = (s & 7) - 4, i = (y * W + x) * 4;
      px[i] = 120 + 80 * Math.sin(x / 610) + g;
      px[i + 1] = 110 + 70 * Math.cos(y / 490) + g;
      px[i + 2] = 100 + 60 * Math.sin((x + y) / 870) + g;
      px[i + 3] = 255;
    }
  }
  return px;
}

describe("a restored branch costs what the undo cap counts for it (ADR-113 §5.2)", () => {
  it("each branch step grows wasm memory by at most one D", { timeout: 120_000 }, async () => {
    // Four branches at one step: an edit, undone, four times; then the edit
    // that keeps the main timeline one step long.
    const maker = await instance("branch-memory-maker");
    const a = new maker.glue.ImageHorseTool(W, H);
    a.set_history_forks(true);
    a.load_image(photo());
    a.clear_history();
    for (let i = 1; i <= 4; i++) {
      a.adjust_brightness((i * 6) / 255);
      a.undo();
    }
    a.adjust_brightness(-12 / 255);
    expect(a.history_branch_count()).toBe(4);
    const cap = decodeCapture(a.capture_state() as Uint8Array);
    const read = readArchive(encodeArchive(cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
      JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
      cap.branches));
    if (read.kind !== "ok") throw new Error("the archive did not read");
    const saved = read.edit;
    const steps = (saved.branches ?? []).reduce((n, b) => n + b.steps.length, 0);
    expect(steps).toBe(4);

    // The restore as useEngineCore runs it for a v7 record.
    const { glue, memory } = await instance("branch-memory-restored");
    const t = new glue.ImageHorseTool(W, H);
    t.set_history_forks(true);
    const { rgba } = await decodePng(saved.canvasPng);
    t.load_image(new Uint8Array(rgba.buffer));
    await restoreSavedSteps(t as never, saved, decodePng);
    const before = memory.buffer.byteLength;
    expect(await restoreSavedBranches(t as never, saved, decodePng)).toBe(4);
    const grew = memory.buffer.byteLength - before;
    await restoreLayerStack(t as never, saved.layers, saved.activeLayerId, decodePng, { keepHistory: true, keepTextIds: true });
    expect(t.finish_history_branch_restore()).toBe(4);

    expect(+(grew / steps / D).toFixed(2), "wasm memory each restored branch step added, in D").toBeLessThanOrEqual(1);
  });
});
