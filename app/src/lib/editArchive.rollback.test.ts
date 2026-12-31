// ADR-112 §4, 1b: what this build writes, the build we'd roll back to reads.
//
// v9.84 (master `8d48560`) is the rollback target: Vercel's instant rollback
// goes back one deploy. Its archive reader is vendored verbatim beside the
// fixtures (`masterV6Reader.ts`), and these tests hand it what THIS encoder
// writes. Red on `feat/243-archive-keeps-shapes`: that writes v7, and v9.84
// throws "Unknown archive version", so a photo saved to the cloud by the new
// build opens with no edit on a device that only has the cloud copy.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decodeArchive, encodeArchive, readArchive } from "./editArchive";
import { decodeArchive as decodeV984 } from "./__fixtures__/archive/masterV6Reader";
import { archiveScenes } from "./__fixtures__/archive/scenes";
import type { PersistedAnnotation, PersistedLayer, PersistedShape, SavedBranch, SnapEntry } from "./editPersistence";
import { tmDoc } from "./__fixtures__/archive/timeMachineDoc";

const png = (tag: number, n = 20) => {
  const out = new Uint8Array(n);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < n; i++) out[i] = (tag * 13 + i) & 0xff;
  return out;
};
const text = (id: number, t: string): PersistedAnnotation => ({
  id, text: t, x: 100 + id, y: 200, font_size: 40, r: 1, g: 2, b: 3, bold: true, rotation_deg: 0,
});
const rect: PersistedShape = { id: 4, kind: 0, x0: 700, y0: 150, x1: 800, y1: 220, r: 255, g: 0, b: 0, stroke_width: 4, arrow_style: 0 };
const pin: PersistedShape = { id: 5, kind: 5, x0: 300, y0: 450, x1: 300, y1: 450, r: 230, g: 40, b: 40, stroke_width: 2, arrow_style: 0, number: 1, label_kind: 0 };
const layer = (id: number, p: Uint8Array, annotations: PersistedAnnotation[], shapes: PersistedShape[]): PersistedLayer => ({
  id, name: id === 1 ? "Background" : `Layer ${id}`, visible: true, opacity: 1, png: p, annotations, shapes,
});

/** A document whose steps carry layers: the case the trailer exists for. */
const rich = () => {
  const undo: SnapEntry[] = [
    { label: "Text", png: png(3), annotations: [text(1, "One")], layers: [layer(1, png(4, 64), [text(1, "One")], [])], activeLayerId: 1, exportQuality: 80 },
    { label: "Rectangle", png: png(5), annotations: [text(1, "One")], layers: [layer(1, png(4, 64), [text(1, "One")], [rect])], activeLayerId: 1 },
  ];
  const redo: SnapEntry[] = [
    { label: "Pin", png: png(6), annotations: [], layers: [layer(1, png(7), [], [rect, pin]), layer(2, png(8), [text(2, "Top")], [])], activeLayerId: 2 },
  ];
  const live = [layer(1, png(9), [text(1, "One")], [rect, pin])];
  return encodeArchive(1200, 900, png(1), undo, redo, JSON.stringify([text(1, "One")]), JSON.stringify([rect, pin]), live, 1, 75);
};

/** The v9.84 view of a decoded edit: everything v9.84 knows about. */
const v6Fields = (e: ReturnType<typeof decodeArchive>) => ({
  canvasW: e.canvasW, canvasH: e.canvasH, canvasPng: e.canvasPng, exportQuality: e.exportQuality,
  annotations: e.annotations, shapes: e.shapes, layers: e.layers, activeLayerId: e.activeLayerId,
  undoStack: e.undoStack.map(({ label, png, annotations, exportQuality }) => ({ label, png, annotations, exportQuality })),
  redoStack: e.redoStack.map(({ label, png, annotations, exportQuality }) => ({ label, png, annotations, exportQuality })),
});

describe("rollback to v9.84: it reads what this build writes", () => {
  it("the vendored reader is v9.84's, byte for byte", () => {
    const src = readFileSync(join(__dirname, "__fixtures__", "archive", "masterV6Reader.ts"), "utf8");
    const body = src
      .slice(src.indexOf("\n", src.indexOf("---- verbatim from 8d48560 below this line ----")) + 1)
      .replace('from "../../editPersistence"', 'from "./editPersistence"');
    // sha256 of `git show 8d48560:app/src/lib/editArchive.ts`.
    expect(createHash("sha256").update(body).digest("hex")).toBe(
      "b8867912292a8de6d03fc8e8db512356fb53ce9bad4abf81ec20fb4ab6a10780",
    );
  });

  it("v9.84 decodes a document with step layers: composite, texts and shapes identical, undo flattened, no throw", () => {
    const bytes = rich();
    const old = decodeV984(bytes);
    const now = decodeArchive(bytes);
    expect(v6Fields(old)).toEqual(v6Fields(now));
    expect(old.undoStack).toHaveLength(2);
    expect(old.redoStack).toHaveLength(1);
    // v9.84 has no idea the steps carry layers: today's flattened undo.
    for (const s of [...old.undoStack, ...old.redoStack]) expect(s.layers).toBeUndefined();
    expect(old.archiveVersion).toBeUndefined();
    // And this build still gets the layers back.
    expect(now.archiveVersion).toBe(7);
    expect(now.undoStack[1].layers![0].shapes).toEqual([rect]);
    expect(now.redoStack[0].layers).toHaveLength(2);
  });

  for (const [name, s] of Object.entries(archiveScenes)) {
    it(`v9.84 decodes scene "${name}" as this build's v6 fields`, () => {
      const bytes = encodeArchive(
        s.canvasW, s.canvasH, s.canvasPng, s.undoStack, s.redoStack,
        JSON.stringify(s.annotations), JSON.stringify(s.shapes), s.layers, s.activeLayerId, s.exportQuality,
      );
      expect(v6Fields(decodeV984(bytes))).toEqual(v6Fields(decodeArchive(bytes)));
    });
  }

  it("the archive says version 6, so no v6 reader refuses it", () => {
    const bytes = rich();
    expect(new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true)).toBe(6);
  });

  it("the trailer ends the archive exactly: no slack bytes after the last section", () => {
    const bytes = rich();
    const r = readArchive(bytes);
    if (r.kind !== "ok" || r.sectionsAt === undefined) throw new Error("no section table");
    const v = new DataView(bytes.buffer, bytes.byteOffset);
    let pos = r.sectionsAt;
    const count = v.getUint32(pos, true);
    pos += 4;
    for (let i = 0; i < count; i++) pos += 8 + v.getUint32(pos + 4, true);
    expect(pos).toBe(bytes.length);
  });
});

describe("the v6 trailer", () => {
  afterEach(() => vi.restoreAllMocks());

  const trailerAt = (bytes: Uint8Array) => {
    const r = readArchive(bytes);
    if (r.kind !== "ok" || r.sectionsAt === undefined) throw new Error("no section table");
    return r.sectionsAt - 8; // magic(4) compat(4) come before the table
  };

  it("a damaged trailer magic reads as plain v6: flattened undo, one log line, no throw", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const bytes = rich();
    bytes[trailerAt(bytes)] ^= 0xff;
    const back = decodeArchive(bytes);
    expect(v6Fields(back)).toEqual(v6Fields(decodeArchive(rich())));
    for (const s of [...back.undoStack, ...back.redoStack]) expect(s.layers).toBeUndefined();
    expect(back.archiveVersion).toBeUndefined();
    expect(info).toHaveBeenCalledTimes(1);
    expect(String(info.mock.calls[0][0])).toMatch(/aren't a trailer/);
  });

  it("a trailer that needs a newer reader reads as plain v6, not as 'newer'", () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const bytes = rich();
    new DataView(bytes.buffer, bytes.byteOffset).setUint32(trailerAt(bytes) + 4, 99, true);
    const r = readArchive(bytes);
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.edit.undoStack[1].layers).toBeUndefined();
    expect(r.edit.undoStack[1].png).toEqual(png(5));
  });

  it("v9.84 opens an archive with Time Machine branches: the edit, the steps, no throw (ADR-113, ADR-118)", () => {
    const d = tmDoc();
    const branches: SavedBranch[] = [
      { label: "Crop", fork: { kind: 0, index: 1 }, steps: [d.undo[2], { label: "New", png: png(70, 300), layers: [layer(1, png(71, 400), [], [])], activeLayerId: 1 }] },
    ];
    const withBranches = encodeArchive(64, 48, d.canvas, d.undo, d.redo, "[]", "[]", d.live, 2, 75, branches);
    const without = encodeArchive(64, 48, d.canvas, d.undo, d.redo, "[]", "[]", d.live, 2, 75);
    // v9.84 stops after the v6 body: it reads the same edit from both.
    expect(v6Fields(decodeV984(withBranches) as ReturnType<typeof decodeArchive>)).toEqual(v6Fields(decodeV984(without) as ReturnType<typeof decodeArchive>));
    expect(decodeV984(withBranches).undoStack).toHaveLength(3);
    // This build reads them back.
    expect(decodeArchive(withBranches).branches?.[0].steps).toHaveLength(2);
  });

  it("an online backup without its steps (ADR-128) opens in v9.84 with the photo as it is now", () => {
    const d = tmDoc();
    // Without the mask, which v9.84 doesn't know in any archive.
    const live = d.live.map(({ mask: _mask, ...l }) => l);
    const bytes = encodeArchive(64, 48, d.canvas, [], [], "[]", "[]", live, 2, 75);
    const old = decodeV984(bytes);
    expect(v6Fields(old as ReturnType<typeof decodeArchive>)).toEqual(v6Fields(decodeArchive(bytes)));
    expect(old.layers).toHaveLength(live.length);
    expect(old.canvasPng).toEqual(d.canvas);
    expect([...old.undoStack, ...old.redoStack]).toEqual([]);
  });

  it("an unknown section in the trailer (BRCH, Time Machine) is skipped; STEP still reads", () => {
    const base = rich();
    const at = trailerAt(base) + 8;
    const extra = new Uint8Array(4 + 4 + 3);
    const ev = new DataView(extra.buffer);
    ev.setUint32(0, 0x48435242, true); // "BRCH"
    ev.setUint32(4, 3, true);
    extra.set([7, 8, 9], 8);
    const grown = new Uint8Array(base.length + extra.length);
    grown.set(base);
    grown.set(extra, base.length);
    const gv = new DataView(grown.buffer);
    gv.setUint32(at, gv.getUint32(at, true) + 1, true);
    expect(decodeArchive(grown).undoStack[1].layers![0].shapes).toEqual([rect]);
    // ...and v9.84 still reads the body.
    expect(decodeV984(grown).undoStack).toHaveLength(2);
  });
});
