// ADR-112 "Measured": the two numbers the first measurement left open, and
// the frame bytes of the costly row. Skipped unless asked for; one MODE per
// process, so each measurement gets a fresh wasm instance (linear memory only
// ever grows, so a shared instance would carry the last mode's peak):
//
//   cd app
//   BENCH_ARCHIVE=make    pnpm exec vitest run src/lib/editArchive.bench.test.ts
//   BENCH_ARCHIVE=resume  [BENCH_PKG=<other pkg dir>] pnpm exec vitest run …
//   BENCH_ARCHIVE=restore BENCH_RESTORE=steps|flat     pnpm exec vitest run …
//   BENCH_ARCHIVE=frame4  [BENCH_PKG=<other pkg dir>] pnpm exec vitest run …
//
// make    builds the documents with this checkout's engine and writes them to
//         BENCH_OUT (default /tmp/ih-archive-bench): an op log of 10 shapes
//         then 10 brush strokes on one 2078² layer, and a 4-layer document
//         with 20 steps across its layers, as this build's archive.
// resume  restores that op log into a fresh engine (BENCH_PKG's, default this
//         checkout's) and times the FIRST `capture_state` after it and the
//         next one; then, on an engine with the idle build (feat/243-cost),
//         runs it BENCH_CHUNK steps per call (default 1) to the end and times
//         the save that carries the steps. wasm memory after each.
// restore restores the 4-layer archive: `steps` the v7 restore (each step a
//         real document), `flat` the same archive read as v9.84 reads it.
//
// Results are appended to BENCH_OUT/results.jsonl, one JSON line per run.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { test } from "vitest";
import { encodeArchive, readArchive } from "./editArchive";
import { decodeCapture, type SavedEdit } from "./editPersistence";
import { restoreLayerStack, restoreSavedSteps, type PngDecoder } from "./restoreLayerStack";
import { decodeArchive as decodeV984 } from "./__fixtures__/archive/masterV6Reader";

const MODE = process.env.BENCH_ARCHIVE;
const OUT = process.env.BENCH_OUT ?? "/tmp/ih-archive-bench";
const PKG = resolve(process.env.BENCH_PKG ?? join(__dirname, "../../..", "pkg"));
const SIDE = 2078;

type Tool = Record<string, (...a: never[]) => unknown> & { free?: () => void };
interface Glue {
  initSync(o: { module: Uint8Array }): { memory: WebAssembly.Memory };
  ImageHorseTool: new (w: number, h: number) => Tool;
}

async function engine(): Promise<{ glue: Glue; memory: WebAssembly.Memory }> {
  const glue = (await import(/* @vite-ignore */ pathToFileURL(join(PKG, "stamp_tool.js")).href)) as Glue;
  const { memory } = glue.initSync({ module: readFileSync(join(PKG, "stamp_tool_bg.wasm")) });
  return { glue, memory };
}

/** A photo-like 2078² image: smooth color fields plus a little grain, so a
 *  PNG of it is photo-sized (a few MB), neither a few KB nor incompressible. */
function noise(): Uint8Array {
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

/** Enough of a PNG reader for what the engine writes: 8-bit RGB, RGBA or
 *  palette (with tRNS), not interlaced. */
const decodePng: PngDecoder = async (png) => {
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let p = 8, w = 0, h = 0, ct = 0;
  let plte: Uint8Array | null = null, trns: Uint8Array | null = null;
  const idat: Uint8Array[] = [];
  while (p < png.length) {
    const len = v.getUint32(p); const type = String.fromCharCode(...png.subarray(p + 4, p + 8));
    const body = png.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = v.getUint32(p + 8); h = v.getUint32(p + 12); ct = png[p + 17]; }
    else if (type === "PLTE") plte = body;
    else if (type === "tRNS") trns = body;
    else if (type === "IDAT") idat.push(body);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1;
  const stride = w * bpp;
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let x = line[i];
      if (f === 1) x += a; else if (f === 2) x += b; else if (f === 3) x += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); x += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = x & 0xff;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) rgba.set(cur.subarray(x * 4, x * 4 + 4), o);
      else if (ct === 2) { rgba.set(cur.subarray(x * 3, x * 3 + 3), o); rgba[o + 3] = 255; }
      else { const k = cur[x]; rgba[o] = plte![k * 3]; rgba[o + 1] = plte![k * 3 + 1]; rgba[o + 2] = plte![k * 3 + 2]; rgba[o + 3] = trns && k < trns.length ? trns[k] : 255; }
    }
    prev.set(cur);
  }
  return { rgba, w, h };
};

const call = (t: Tool, name: string, ...args: unknown[]) => (t[name] as (...a: unknown[]) => unknown)(...args);

function addRect(t: Tool, i: number) {
  const x = 100 + (i % 5) * 380, y = 100 + Math.floor(i / 5) * 300;
  call(t, "add_shape_annotation", 0, x, y, x + 300, y + 200, "#ff0000", 6, 0, 1, "#ff0000", "#ff0000", 0, 0, 0, 0, 0, new Uint16Array(4));
  call(t, "recomposite"); // where the op log picks the edit up, as the JS flush does
}
function stroke(t: Tool, i: number) {
  const y = 150 + i * 170;
  call(t, "paint_down", 80, y, 40, "#00ff00", 1, 0.8, "");
  for (let x = 80; x < 2000; x += 40) call(t, "paint_move", x, y + Math.sin(x / 90) * 40);
  call(t, "paint_up");
  call(t, "recomposite");
}

const ms = (f: () => unknown) => { const t0 = performance.now(); const r = f(); return { r, ms: Math.round(performance.now() - t0) }; };
// The app's vitest config keeps console output quiet, so results go to a file.
const report = (o: object) => {
  mkdirSync(OUT, { recursive: true });
  appendFileSync(join(OUT, "results.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), ...o })}\n`);
};

test.skipIf(!MODE)(`archive bench: ${MODE}`, { timeout: 600_000 }, async () => {
  const { glue, memory } = await engine();
  const fresh = () => {
    const t = new glue.ImageHorseTool(SIDE, SIDE);
    call(t, "set_oplog_undo", true);
    return t;
  };

  if (MODE === "make") {
    mkdirSync(OUT, { recursive: true });
    // 1. The op log: 10 shapes, then 10 strokes, one layer.
    const a = fresh();
    call(a, "load_image", noise());
    for (let i = 0; i < 10; i++) addRect(a, i);
    for (let i = 0; i < 10; i++) stroke(a, i);
    const ops = call(a, "oplog_op_count") as number;
    writeFileSync(join(OUT, "base.png"), call(a, "oplog_keyframe_png", 0) as Uint8Array);
    writeFileSync(join(OUT, "base-annotations.bin"), call(a, "oplog_keyframe_annotations", 0) as Uint8Array);
    writeFileSync(join(OUT, "frames.bin"), call(a, "oplog_encoded_ops", 0, ops) as Uint8Array);
    writeFileSync(join(OUT, "cursor.txt"), String(call(a, "oplog_cursor")));
    const live = ms(() => call(a, "capture_state") as Uint8Array);
    report({ mode: "make", doc: "10 shapes then 10 strokes, 1 layer", ops, basePngBytes: (call(a, "oplog_keyframe_png", 0) as Uint8Array).length, undo: call(a, "undo_count"), liveColdMs: live.ms, liveFrameBytes: live.r.length, pkg: PKG, wasmMemAfter: memory.buffer.byteLength });
    call(a, "free");

    // 2. The 4-layer document: 20 steps, shapes and strokes on every layer.
    const b = fresh();
    call(b, "load_image", noise());
    const ids = [call(b, "active_layer_id") as number];
    for (let i = 0; i < 3; i++) ids.push(call(b, "add_layer", `Layer ${i + 2}`) as number);
    for (let i = 0; i < 20; i++) {
      call(b, "set_active_layer", ids[i % 4]);
      if (i % 2 === 0) addRect(b, i % 10); else stroke(b, i % 10);
    }
    const cap = decodeCapture(call(b, "capture_state") as Uint8Array);
    const bytes = encodeArchive(cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
      JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality);
    writeFileSync(join(OUT, "four-layers.archive"), bytes);
    report({ mode: "make", doc: "4 layers, 20 steps", undo: cap.undoStack.length, stepsWithLayers: cap.undoStack.filter((s) => s.layers?.length).length, archiveBytes: bytes.length });
    return;
  }

  if (MODE === "frame4") {
    // ADR-112's costly row, on one layer of four: the photo below, two other
    // layers with a stroke each, and 10 shapes then 10 strokes on layer 2.
    // Steps that leave a layer's pixels alone should point at ONE pooled PNG
    // for it, so the cost over v9.84 is the edited layer's own PNGs only.
    const t = fresh();
    call(t, "load_image", noise());
    const ids = [call(t, "active_layer_id") as number];
    for (let i = 0; i < 3; i++) ids.push(call(t, "add_layer", `Layer ${i + 2}`) as number);
    call(t, "set_active_layer", ids[2]); stroke(t, 3);
    call(t, "set_active_layer", ids[3]); stroke(t, 6);
    call(t, "set_active_layer", ids[1]);
    for (let i = 0; i < 10; i++) addRect(t, i);
    for (let i = 0; i < 10; i++) stroke(t, i);
    const c = ms(() => call(t, "capture_state") as Uint8Array);
    report({ mode: "frame4", pkg: PKG, undo: call(t, "undo_count"), frameBytes: c.r.length, coldMs: c.ms, wasmMemAfter: memory.buffer.byteLength });
    return;
  }

  if (MODE === "resume") {
    const t = fresh();
    const ok = call(t, "oplog_restore_png",
      new Uint8Array(readFileSync(join(OUT, "base.png"))),
      new Uint8Array(readFileSync(join(OUT, "base-annotations.bin"))),
      new Uint8Array(readFileSync(join(OUT, "frames.bin"))),
      Number(readFileSync(join(OUT, "cursor.txt"), "utf8")));
    if (!ok) throw new Error("oplog_restore_png refused the log");
    const before = memory.buffer.byteLength;
    const cold = ms(() => call(t, "capture_state") as Uint8Array);
    const warm = ms(() => call(t, "capture_state") as Uint8Array);
    const afterSave = memory.buffer.byteLength;
    // feat/243-cost (2b): the idle build, a chunk per call as the app runs it,
    // then the save that carries the steps. An engine without the idle build
    // (v9.84, A′) skips this half.
    let idle: object = { idleBuild: "n/a" };
    if (typeof t.build_log_steps === "function") {
      const chunk = Number(process.env.BENCH_CHUNK ?? 1);
      const pending = call(t, "log_steps_pending") as number;
      const chunks: number[] = [];
      const memByChunk: number[] = [];
      let left = pending;
      while (left > 0) {
        const c = ms(() => call(t, "build_log_steps", chunk) as number);
        chunks.push(c.ms);
        memByChunk.push(Math.round(memory.buffer.byteLength / 2 ** 20));
        if (c.r >= left) throw new Error(`build_log_steps made no progress (${left} pending)`);
        left = c.r;
      }
      const full = ms(() => call(t, "capture_state") as Uint8Array);
      idle = {
        pendingAfterResume: pending, chunk, chunks: chunks.length, chunkMs: chunks, memByChunkMb: memByChunk,
        chunkMaxMs: Math.max(0, ...chunks), buildTotalMs: chunks.reduce((a, b) => a + b, 0),
        saveWithStepsMs: full.ms, frameBytesWithSteps: full.r.length,
        undoInFrame: decodeCapture(full.r).undoStack.length,
        wasmMemAfterBuild: memory.buffer.byteLength,
      };
    }
    report({ mode: "resume", pkg: PKG, undoAfterResume: call(t, "undo_count"), coldMs: cold.ms, warmMs: warm.ms, frameBytes: cold.r.length, wasmMemBefore: before, wasmMemAfterSave: afterSave, ...idle, wasmMemAfter: memory.buffer.byteLength });
    return;
  }

  if (MODE === "restore") {
    const how = process.env.BENCH_RESTORE ?? "steps";
    const bytes = new Uint8Array(readFileSync(join(OUT, "four-layers.archive")));
    const r = readArchive(bytes);
    if (r.kind !== "ok") throw new Error("archive did not read");
    const saved: SavedEdit = how === "steps" ? r.edit : decodeV984(bytes);
    const t = new glue.ImageHorseTool(saved.canvasW, saved.canvasH);
    const memStart = memory.buffer.byteLength;
    const heapStart = process.memoryUsage().heapUsed;
    const run = ms(() => undefined);
    const t0 = performance.now();
    const { rgba } = await decodePng(saved.canvasPng);
    call(t, "load_image", new Uint8Array(rgba.buffer));
    if (how === "steps") {
      await restoreSavedSteps(t as never, saved, decodePng);
      await restoreLayerStack(t as never, saved.layers, saved.activeLayerId, decodePng, { keepHistory: true, keepTextIds: true });
    } else {
      await restoreLayerStack(t as never, saved.layers, saved.activeLayerId, decodePng);
      for (const s of saved.undoStack) {
        const d = await decodePng(s.png);
        call(t, "inject_undo_snapshot", new Uint8Array(d.rgba.buffer), d.w, d.h, s.label);
      }
    }
    const restoreMs = Math.round(performance.now() - t0) + run.ms;
    const peak = memory.buffer.byteLength;
    (globalThis as { gc?: () => void }).gc?.();
    report({
      mode: "restore", how, restoreMs, undo: call(t, "undo_count"), layers: call(t, "layer_count"),
      wasmMemStart: memStart, wasmMemPeak: peak, jsHeapDelta: process.memoryUsage().heapUsed - heapStart,
      rss: process.memoryUsage().rss,
    });
  }
});
