// feat/243-cost (Part 1): the cost of PR A (#243, ADR-112) as tests, at the
// sizes the 11-28 night log measured. Release wasm under Node; slow (about a
// minute) and memory-hungry, so they run only when asked, not on every vitest
// run, and not in CI (there is no bench job, and workflow files were out of
// scope the night these were written):
//
//   cd app
//   BENCH_BUDGET=1 [BENCH_PKG=<other pkg dir>] pnpm exec vitest run src/lib/editArchive.budget.test.ts
//
// Red on A′ (feat/243-trailer, 606db13a): no idle build, so the first save
// after a resume rebuilt all 20 steps: 4,837 ms, 1,225 MB of wasm memory.
//
// wasm memory only grows, so the document is MADE in one engine instance and
// RESUMED in another: the glue module imported twice under two URLs is two
// separate instances, and the resumed one's memory is the measure.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { encodeArchive, readArchive } from "./editArchive";
import { decodeCapture } from "./editPersistence";
import { restoreLayerStack, restoreSavedBranches, restoreSavedSteps } from "./restoreLayerStack";
import { decodePng } from "./__fixtures__/nodePng";

const PKG = resolve(process.env.BENCH_PKG ?? join(__dirname, "../../..", "pkg"));
const SIDE = 2078;
const MB = 2 ** 20;
/** What an untouched instance may hold; any photo here is bigger. */
const FRESH_BYTES = 8 * MB;

/** The targets from the 11-29 night plan. */
const BUDGET = {
  firstSaveAfterResumeMs: 250,
  wasmAfterResumeAndBuildBytes: 400 * MB,
  idleChunkMs: 500,
  /** ADR-112 §3 (2c): v9.84 peaked at 232 MB restoring the same 7 steps. */
  fourLayerRestoreBytes: 320 * MB,
};

type Tool = Record<string, (...a: never[]) => unknown>;
interface Glue {
  initSync(o: { module: Uint8Array }): { memory: WebAssembly.Memory };
  ImageHorseTool: new (w: number, h: number) => Tool;
}
/** A new engine instance. The URL is unique per CALL: Node caches a module by
 *  URL, so a tag used by two cases gave the second one the first's instance,
 *  with its memory already grown (CodeRabbit on #670). */
let instances = 0;
async function instance(tag: string) {
  const url = `${pathToFileURL(join(PKG, "stamp_tool.js")).href}?${tag}-${instances++}`;
  const glue = (await import(/* @vite-ignore */ url)) as Glue;
  const { memory } = glue.initSync({ module: readFileSync(join(PKG, "stamp_tool_bg.wasm")) });
  expect(memory.buffer.byteLength, `${tag} starts with an engine nothing has used`).toBeLessThan(FRESH_BYTES);
  return { glue, memory };
}
const call = (t: Tool, name: string, ...args: unknown[]) => (t[name] as (...a: unknown[]) => unknown)(...args);
const ms = <T,>(f: () => T) => {
  const t0 = performance.now();
  const r = f();
  return { r, ms: performance.now() - t0 };
};

/** A photo-like 2078² image (the bench's): smooth fields plus grain. */
function photo(): Uint8Array {
  const px = new Uint8Array(SIDE * SIDE * 4);
  let s = 0x2545f491;
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const g = (s & 7) - 4, i = (y * SIDE + x) * 4;
      px[i] = 120 + 80 * Math.sin(x / 210) + g;
      px[i + 1] = 110 + 70 * Math.cos(y / 170) + g;
      px[i + 2] = 100 + 60 * Math.sin((x + y) / 300) + g;
      px[i + 3] = 255;
    }
  }
  return px;
}

/** The night log's document: 10 shapes then 10 strokes on one layer, as an
 *  op log (what an op-log resume reads back). */
async function madeLog() {
  const { glue } = await instance("maker");
  const a = new glue.ImageHorseTool(SIDE, SIDE);
  call(a, "set_oplog_undo", true);
  call(a, "load_image", photo());
  for (let i = 0; i < 10; i++) {
    const x = 100 + (i % 5) * 380, y = 100 + Math.floor(i / 5) * 300;
    call(a, "add_shape_annotation", 0, x, y, x + 300, y + 200, "#ff0000", 6, 0, 1, "#ff0000", "#ff0000", 0, 0, 0, 0, 0, new Uint16Array(4));
    call(a, "recomposite");
  }
  for (let i = 0; i < 10; i++) {
    const y = 150 + i * 170;
    call(a, "paint_down", 80, y, 40, "#00ff00", 1, 0.8, "");
    for (let x = 80; x < 2000; x += 40) call(a, "paint_move", x, y + Math.sin(x / 90) * 40);
    call(a, "paint_up");
    call(a, "recomposite");
  }
  const ops = call(a, "oplog_op_count") as number;
  return {
    base: call(a, "oplog_keyframe_png", 0) as Uint8Array,
    annotations: call(a, "oplog_keyframe_annotations", 0) as Uint8Array,
    frames: call(a, "oplog_encoded_ops", 0, ops) as Uint8Array,
    cursor: call(a, "oplog_cursor") as number,
  };
}

describe.skipIf(!process.env.BENCH_BUDGET)("PR A's cost after an op-log resume (2078², 20 steps)", () => {
  it("the first save is v9.84's size of job, the idle build stays small, and the steps still get saved", { timeout: 600_000 }, async () => {
    const log = await madeLog();
    const { glue, memory } = await instance("resumed");
    const t = new glue.ImageHorseTool(SIDE, SIDE);
    call(t, "set_oplog_undo", true);
    expect(call(t, "oplog_restore_png", log.base, log.annotations, log.frames, log.cursor), "the resume").toBe(true);
    expect(call(t, "undo_count")).toBe(20);

    // 1. The first save after the resume builds nothing.
    const first = ms(() => decodeCapture(call(t, "capture_state") as Uint8Array));
    expect(first.r.undoStack, "until the idle build is done, v9.84's save: no undo").toHaveLength(0);
    expect(typeof t.log_steps_pending, "an engine with the idle build").toBe("function");
    expect(call(t, "log_steps_pending"), "the save rebuilt nothing").toBe(20);
    expect(first.ms, "first save after the resume, ms").toBeLessThanOrEqual(BUDGET.firstSaveAfterResumeMs);

    // 2. The idle build, a step per call, as the app runs it.
    let left = 20;
    let slowest = 0;
    while (left > 0) {
      const c = ms(() => call(t, "build_log_steps", 1) as number);
      expect(c.r, "every call makes progress").toBeLessThan(left);
      left = c.r;
      slowest = Math.max(slowest, c.ms);
    }
    expect(slowest, "the longest idle-build call, ms").toBeLessThanOrEqual(BUDGET.idleChunkMs);
    expect(memory.buffer.byteLength, "wasm memory after the resume and the idle build").toBeLessThanOrEqual(
      BUDGET.wasmAfterResumeAndBuildBytes,
    );

    // 3. The save after the build carries all 20 steps.
    const full = decodeCapture(call(t, "capture_state") as Uint8Array);
    expect(full.undoStack).toHaveLength(20);
    expect(full.undoStack.every((s) => (s.layers?.length ?? 0) > 0), "each step with its layers").toBe(true);
  });
});

/** The bench's 4-layer document (editArchive.bench.test.ts, "make"): 20
 *  steps, shapes and strokes on every layer in turn. The 512 MB undo budget
 *  keeps the newest 7 (four 2078² buffers each). */
function fourLayerDoc(glue: Glue) {
  const t = new glue.ImageHorseTool(SIDE, SIDE);
  call(t, "load_image", photo());
  const ids = [call(t, "active_layer_id") as number];
  for (let i = 0; i < 3; i++) ids.push(call(t, "add_layer", `Layer ${i + 2}`) as number);
  for (let i = 0; i < 20; i++) {
    call(t, "set_active_layer", ids[i % 4]);
    const x = 100 + (i % 5) * 380, y = 100 + Math.floor(i / 5) * 300;
    if (i % 2 === 0) {
      call(t, "add_shape_annotation", 0, x, y, x + 300, y + 200, "#ff0000", 6, 0, 1, "#ff0000", "#ff0000", 0, 0, 0, 0, 0, new Uint16Array(4));
    } else {
      call(t, "paint_down", 80, 150 + i * 80, 40, "#00ff00", 1, 0.8, "");
      for (let px = 80; px < 2000; px += 40) call(t, "paint_move", px, 150 + i * 80 + Math.sin(px / 90) * 40);
      call(t, "paint_up");
    }
    call(t, "recomposite");
  }
  return t;
}

/** Each undo step's composite, newest first, as a hash: undo all the way
 *  down, then redo back up, leaving the document where it was. */
function stepPrints(t: Tool): string[] {
  const out: string[] = [];
  const n = call(t, "undo_count") as number;
  for (let i = 0; i < n; i++) {
    call(t, "undo");
    out.push(createHash("sha256").update(call(t, "get_image_data") as Uint8Array).digest("hex"));
  }
  for (let i = 0; i < n; i++) call(t, "redo");
  return out;
}

describe.skipIf(!process.env.BENCH_BUDGET)("2c: a 4-layer v7 restore (2078², 20 steps, 7 kept)", () => {
  // Red on master b8f6072 (every saved step decoded as it is restored): the
  // 11-29 night measured 579 MB here.
  it("peaks under 320 MB of wasm memory, and every step's pixels come back byte for byte", { timeout: 600_000 }, async () => {
    const maker = await instance("maker4");
    const a = fourLayerDoc(maker.glue);
    const cap = decodeCapture(call(a, "capture_state") as Uint8Array);
    const read = readArchive(
      encodeArchive(cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
        JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality),
    );
    if (read.kind !== "ok") throw new Error("the archive did not read");
    const saved = read.edit;
    expect(saved.undoStack.length, "the steps the budget kept").toBe(7);
    expect(saved.undoStack.every((s) => (s.layers?.length ?? 0) === 4), "each with its 4 layers").toBe(true);
    const want = stepPrints(a);

    // The restore as useEngineCore runs it for a v7 record.
    const { glue, memory } = await instance("restored4");
    const t = new glue.ImageHorseTool(saved.canvasW, saved.canvasH);
    const { rgba } = await decodePng(saved.canvasPng);
    call(t, "load_image", new Uint8Array(rgba.buffer));
    const t0 = performance.now();
    await restoreSavedSteps(t as never, saved, decodePng);
    await restoreLayerStack(t as never, saved.layers, saved.activeLayerId, decodePng, { keepHistory: true, keepTextIds: true });
    const restoreMs = Math.round(performance.now() - t0);
    const peak = memory.buffer.byteLength;
    // The numbers, for ADR-112's "Measured" (vitest hides a passing test's
    // console): one line in the archive bench's results file.
    // Not asserted: the first save after the restore, which packing makes
    // cheaper (the steps' PNGs are already made) by about what it adds to the
    // restore.
    const save = ms(() => call(t, "capture_state") as Uint8Array);
    const afterSave = memory.buffer.byteLength;
    // The undo that reaches a packed step decodes it.
    const undo = ms(() => call(t, "undo"));
    call(t, "redo");
    const out = process.env.BENCH_OUT ?? "/tmp/ih-archive-bench";
    mkdirSync(out, { recursive: true });
    appendFileSync(join(out, "results.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), mode: "budget-4-layer-restore", pkg: PKG, wasmPeakMB: Math.round(peak / MB), restoreMs, firstSaveMs: Math.round(save.ms), firstUndoMs: Math.round(undo.ms), wasmAfterSaveMB: Math.round(afterSave / MB) })}\n`);
    expect(call(t, "undo_count")).toBe(7);
    expect(peak, "wasm memory after the restore (it never shrinks: this is the peak)").toBeLessThanOrEqual(
      BUDGET.fourLayerRestoreBytes,
    );

    // The same pixels at every step, undo and redo, as the document had
    // before it was saved.
    expect(stepPrints(t), "each step's composite").toEqual(want);
  });
});

// ── Time Machine (ADR-113 §5.2, ADR-120): a 24 MP photo with 12 branches ────
//
// The measurement ADR-113 §5 asks for before the Beta comes off: save bytes and
// time with 12 branches, and wasm memory after a restore against the 512 MB
// undo cap and 4 × D. Numbers go to the bench's results file (BENCH_OUT) for
// ADR-113's "Measured"; the only assertions are that what was saved comes
// back. Over budget is a finding, reported, not a failure here.
//
// Branches share the undo cap and go first (ADR-086), and a 24 MP step is
// 96 MB, so the cap holds five steps in all. The plan's case (12 forks along
// the timeline) is measured as asked, and so are the two that say what it
// means: the most branches 24 MP can hold (forks at one point, one undo step),
// and 12 branches at the largest size that holds them. Each runs again with
// forks off, the same edits, as its baseline.

/** A photo-like image: smooth fields plus grain (the bench's recipe). */
function photoOf(w: number, h: number): Uint8Array {
  const px = new Uint8Array(w * h * 4);
  let s = 0x2545f491;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      const g = (s & 7) - 4, i = (y * w + x) * 4;
      px[i] = 120 + 80 * Math.sin(x / 610) + g;
      px[i + 1] = 110 + 70 * Math.cos(y / 490) + g;
      px[i + 2] = 100 + 60 * Math.sin((x + y) / 870) + g;
      px[i + 3] = 255;
    }
  }
  return px;
}

type TmCase = {
  mode: string;
  w: number;
  h: number;
  forks: boolean;
  /** "along": stroke, undo, shape, twelve times: the undone stroke is a branch
   *  off each step. "atOne": stroke, undo, twelve times, then a shape: every
   *  stroke is a branch off the photo, and the timeline is one step. */
  pattern: "along" | "atOne";
};

const TM_CASES: TmCase[] = [
  { mode: "24mp-12-forks-along", w: 6000, h: 4000, forks: true, pattern: "along" },
  { mode: "24mp-12-forks-along", w: 6000, h: 4000, forks: false, pattern: "along" },
  { mode: "24mp-12-forks-at-one-step", w: 6000, h: 4000, forks: true, pattern: "atOne" },
  { mode: "24mp-12-forks-at-one-step", w: 6000, h: 4000, forks: false, pattern: "atOne" },
  { mode: "3.84mp-12-forks-along", w: 2400, h: 1600, forks: true, pattern: "along" },
  { mode: "3.84mp-12-forks-along", w: 2400, h: 1600, forks: false, pattern: "along" },
];

function stroke(t: Tool, w: number, y: number) {
  call(t, "paint_down", w * 0.03, y, 60, "#00ff00", 1, 0.8, "");
  for (let x = w * 0.03; x < w * 0.97; x += w / 60) call(t, "paint_move", x, y + Math.sin(x / 300) * 80);
  call(t, "paint_up");
  call(t, "recomposite");
}

function shape(t: Tool, w: number, h: number, i: number) {
  const x = w * 0.03 + (i % 6) * (w * 0.16), y = h * 0.075 + i * (h * 0.075);
  call(t, "add_shape_annotation", 0, x, y, x + w * 0.12, y + h * 0.06, "#ff0000", 8, 0, 1, "#ff0000", "#ff0000", 0, 0, 0, 0, 0, new Uint16Array(4));
  call(t, "recomposite");
}

describe.skipIf(!process.env.BENCH_BUDGET)("Time Machine: a 24 MP photo with 12 branches (ADR-113 §5.2)", () => {
  it.each(TM_CASES)("$mode, forks $forks: what was saved comes back; the numbers go to ADR-113's Measured", { timeout: 1_800_000 }, async (c) => {
    const D = c.w * c.h * 4; // one layer: load_image makes no Canvas here
    const maker = await instance("tm-maker");
    const a = new maker.glue.ImageHorseTool(c.w, c.h);
    call(a, "set_history_forks", c.forks);
    call(a, "load_image", photoOf(c.w, c.h));
    for (let i = 0; i < 12; i++) {
      stroke(a, c.w, c.h * 0.075 + i * (c.h * 0.075));
      call(a, "undo");
      if (c.pattern === "along") shape(a, c.w, c.h, i);
    }
    if (c.pattern === "atOne") shape(a, c.w, c.h, 0);
    const madeBranches = call(a, "history_branch_count") as number;
    const madeUndo = call(a, "undo_count") as number;
    const makerMB = Math.round(maker.memory.buffer.byteLength / MB);

    // The save: capture_state (the engine's half), then the archive.
    const captured = ms(() => decodeCapture(call(a, "capture_state") as Uint8Array));
    const cap = captured.r;
    const args = [cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
      JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality] as const;
    const encoded = ms(() => encodeArchive(...args, cap.branches));
    const without = encodeArchive(...args);
    const savedBranches = cap.branches?.length ?? 0;
    expect(savedBranches, "the save carries every branch the engine held").toBe(madeBranches);

    const read = readArchive(encoded.r);
    if (read.kind !== "ok") throw new Error("the archive did not read");
    const saved = read.edit;
    expect(saved.branches?.length ?? 0, "the archive gives them back").toBe(savedBranches);

    // The restore as useEngineCore runs it for a v7 record, in a fresh
    // instance: its memory is the measure.
    const { glue, memory } = await instance("tm-restored");
    const t = new glue.ImageHorseTool(saved.canvasW, saved.canvasH);
    call(t, "set_history_forks", c.forks);
    const { rgba } = await decodePng(saved.canvasPng);
    call(t, "load_image", new Uint8Array(rgba.buffer));
    const t0 = performance.now();
    await restoreSavedSteps(t as never, saved, decodePng);
    const handed = await restoreSavedBranches(t as never, saved, decodePng);
    await restoreLayerStack(t as never, saved.layers, saved.activeLayerId, decodePng, { keepHistory: true, keepTextIds: true });
    const held = handed > 0 ? (call(t, "finish_history_branch_restore") as number) : 0;
    const restoreMs = Math.round(performance.now() - t0);
    const afterRestore = memory.buffer.byteLength;
    const firstSave = ms(() => call(t, "capture_state") as Uint8Array);

    const row = {
      at: new Date().toISOString(),
      mode: c.mode,
      historyForks: c.forks,
      pkg: PKG,
      side: `${c.w}x${c.h}`,
      D_bytes: D,
      D_MiB: Math.round(D / MB),
      forks: 12,
      branchesHeldAfterEditing: madeBranches,
      undoAfterEditing: madeUndo,
      makerWasmMiB: makerMB,
      captureMs: Math.round(captured.ms),
      encodeMs: Math.round(encoded.ms),
      archiveBytes: encoded.r.length,
      archiveBytesWithoutBranches: without.length,
      branchBytes: encoded.r.length - without.length,
      savedUndo: saved.undoStack.length,
      savedBranches,
      branchStepsSaved: (saved.branches ?? []).reduce((n, b) => n + b.steps.length, 0),
      restoreMs,
      branchesHeldAfterRestore: held,
      wasmAfterRestoreMiB: Math.round(afterRestore / MB),
      wasmAfterRestoreOverD: +(afterRestore / D).toFixed(2),
      undoCapMiB: 512,
      firstSaveAfterRestoreMs: Math.round(firstSave.ms),
    };
    const out = process.env.BENCH_OUT ?? "/tmp/ih-archive-bench";
    mkdirSync(out, { recursive: true });
    appendFileSync(join(out, "results.jsonl"), `${JSON.stringify(row)}\n`);
    expect(held, "every saved branch is held again after the restore").toBe(savedBranches);
  });
});
