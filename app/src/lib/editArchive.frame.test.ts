// ADR-127: the FRAM section, where the opened file sits. One box for the
// canvas, one for each step, one for each branch step; written only when there
// is one, skipped by a reader that doesn't know it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { decodeArchive, encodeArchive, readArchive } from "./editArchive";
import { decodeArchive as decodeV984 } from "./__fixtures__/archive/masterV6Reader";
import { tmDoc } from "./__fixtures__/archive/timeMachineDoc";
import { FRAME_FILE, keptFrame, parseFrame, reloadKeepingFrame, type DocFrame } from "./docFrame";
import type { SavedBranch } from "./editPersistence";
import * as diagnostics from "./diagnosticsLog";

afterEach(() => vi.restoreAllMocks());

const file: DocFrame = { kind: FRAME_FILE, x: 10, y: 10, w: 800, h: 600 };
const turned: DocFrame = { kind: FRAME_FILE, x: 10, y: 10, w: 600, h: 800 };

/** The Time Machine document, with a frame here and there. */
function doc(frame?: DocFrame, branches?: SavedBranch[]) {
  const d = tmDoc();
  if (frame) {
    d.undo[0].frame = file;
    d.undo[1].frame = file;
    d.redo[0].frame = turned; // undo[2] has none: the step after a crop
  }
  return encodeArchive(820, 620, d.canvas, d.undo, d.redo, "[]", "[]", d.live, 1, 75, branches, frame);
}

const branch = (): SavedBranch[] => {
  const d = tmDoc();
  return [{ label: "Crop", fork: { kind: 0, index: 1 }, steps: [{ ...d.undo[1], frame: turned }, d.undo[2]] }];
};

/** Where the "FRAM" tag is, or -1. */
const tagAt = (b: Uint8Array) => Buffer.from(b).lastIndexOf("FRAM");

describe("the FRAM section", () => {
  it("gives the canvas and every step its own box back", () => {
    const e = decodeArchive(doc(file));
    expect(e.frame).toEqual(file);
    expect(e.undoStack.map((s) => s.frame)).toEqual([file, file, undefined]);
    expect(e.redoStack.map((s) => s.frame)).toEqual([turned]);
  });

  it("is absent when nothing has a frame: the archive is byte for byte what it was", () => {
    const without = doc();
    expect(tagAt(without)).toBe(-1);
    const with_ = doc(file);
    // Everything before the section count, and every other section, unmoved.
    const { sectionsAt } = readArchive(without) as { sectionsAt: number };
    expect(with_.slice(0, sectionsAt)).toEqual(without.slice(0, sectionsAt));
    expect(with_.slice(sectionsAt + 4, tagAt(with_))).toEqual(without.slice(sectionsAt + 4));
  });

  it("carries the branch steps' boxes after the steps'", () => {
    const e = decodeArchive(doc(file, branch()));
    expect(e.branches![0].steps.map((s) => s.frame)).toEqual([turned, undefined]);
    expect(e.undoStack.map((s) => s.frame)).toEqual([file, file, undefined]);
  });

  it("is skipped by a reader that doesn't know the tag, which keeps everything else", () => {
    const bytes = doc(file, branch()).slice();
    bytes[tagAt(bytes)] = 0x5a; // "ZRAM": what FRAM is to v10.16
    const log = vi.spyOn(diagnostics, "logDiagnostic");
    const { frame, ...e } = decodeArchive(bytes);
    const known = decodeArchive(doc(undefined, branch().map((b) => ({ ...b, steps: b.steps.map(({ frame: _f, ...s }) => s) }))));
    expect(frame).toBeUndefined();
    expect(e).toEqual(known);
    expect(log).not.toHaveBeenCalled();
    expect(decodeV984(doc(file)).undoStack).toHaveLength(3);
  });

  it("costs only the boxes when it is damaged", () => {
    const bytes = doc(file).slice();
    new DataView(bytes.buffer).setUint32(tagAt(bytes) + 8, 99, true); // the count
    const log = vi.spyOn(diagnostics, "logDiagnostic");
    const e = decodeArchive(bytes);
    expect(e.frame).toBeUndefined();
    expect(e.undoStack.some((s) => s.frame)).toBe(false);
    expect(e.undoStack[1].layers).toHaveLength(2);
    expect(log).toHaveBeenCalledWith("CONVEX_DB", expect.stringContaining("FRAM"));
  });
});

describe("a frame from a project file", () => {
  it("is taken only when it is whole", () => {
    expect(parseFrame({ ...file, extra: 1 })).toEqual(file);
    for (const bad of [null, 3, {}, { ...file, kind: 3 }, { ...file, x: -1 }, { ...file, w: 1.5 }, { ...file, h: "600" }]) {
      expect(parseFrame(bad)).toBeUndefined();
    }
  });
});

describe("an AI result", () => {
  const tool = (frame: number[]) => ({
    get_frame: () => Uint32Array.from(frame),
    width: () => 820,
    height: () => 620,
  });
  it("of the document's own size has the file where it was, not the border too", async () => {
    expect(await keptFrame(tool([1, 10, 10, 800, 600]), 820, 620)).toEqual(file);
  });
  it("trims as before for another size, a New Canvas, or no frame", async () => {
    expect(await keptFrame(tool([1, 10, 10, 800, 600]), 410, 310)).toBeUndefined();
    expect(await keptFrame(tool([2, 10, 10, 800, 600]), 820, 620)).toBeUndefined();
    expect(await keptFrame(tool([]), 820, 620)).toBeUndefined();
    expect(await keptFrame(null, 820, 620)).toBeUndefined();
  });
});

describe("Batch loading a photo's own picture again", () => {
  /** `load_image` as the engine does it: another size is refused, else the box goes. */
  function engine(w: number, h: number, frame: number[]) {
    const t = {
      frame,
      width: () => w,
      height: () => h,
      get_frame: () => Uint32Array.from(t.frame),
      load_image: (b: Uint8Array) => {
        if (b.length === w * h * 4) t.frame = [];
      },
      set_frame: (kind: number, ...box: number[]) => {
        t.frame = kind ? [kind, ...box] : [];
        return true;
      },
    };
    return t as typeof t & Parameters<typeof reloadKeepingFrame>[0];
  }
  const photo = { pixels: new Uint8ClampedArray(8 * 6 * 4), width: 8, height: 6 };

  it("keeps the file's size", async () => {
    const t = engine(8, 6, [1, 0, 0, 8, 6]);
    await reloadKeepingFrame(t, photo);
    expect(t.frame).toEqual([1, 0, 0, 8, 6]);
  });
  it("leaves the box alone where the border makes the load a refused one", async () => {
    const t = engine(10, 8, [1, 1, 1, 8, 6]);
    await reloadKeepingFrame(t, photo);
    expect(t.frame).toEqual([1, 1, 1, 8, 6]);
  });
});
