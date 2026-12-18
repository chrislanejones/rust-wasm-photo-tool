// ADR-112: archive v7, undo steps that keep their layers (shapes, texts with
// their ids, pixels), a section table, and a clean answer for newer archives.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decodeArchive, encodeArchive, readArchive } from "./editArchive";
import type { PersistedAnnotation, PersistedLayer, PersistedShape, SavedBranch, SnapEntry } from "./editPersistence";
import { tmDoc } from "./__fixtures__/archive/timeMachineDoc";

const png = (tag: number, n = 20) => {
  const out = new Uint8Array(n);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < n; i++) out[i] = (tag * 17 + i) & 0xff;
  return out;
};

const text = (id: number, t: string, extra: Partial<PersistedAnnotation> = {}): PersistedAnnotation => ({
  id, text: t, x: 100 + id, y: 200, font_size: 40, r: 1, g: 2, b: 3, bold: true, rotation_deg: 0, ...extra,
});
const rect: PersistedShape = { id: 4, kind: 0, x0: 700, y0: 150, x1: 800, y1: 220, r: 255, g: 0, b: 0, stroke_width: 4, arrow_style: 0, fill_kind: 1, fill_r: 9, fill_g: 9, fill_b: 9, fill_a: 255 };
const pin: PersistedShape = { id: 5, kind: 5, x0: 300, y0: 450, x1: 300, y1: 450, r: 230, g: 40, b: 40, stroke_width: 2, arrow_style: 0, number: 1, label_kind: 0 };
const leader: PersistedShape = { id: 6, kind: 4, x0: 300, y0: 450, x1: 380, y1: 400, r: 230, g: 40, b: 40, stroke_width: 3, arrow_style: 1, points: [[300, 450], [380, 400]] };
const label = text(9, "Crack", { background_kind: 1, bg_tail: 1, align: 4 });
const boxedText = text(12, "Boxed", { background_kind: 1, wrap_width: 220, box_height: 90, perspective: [0, 0, 1, 0, 1, 1, 0, 1], border_width: 3, border_a: 255 });

const layer = (id: number, p: Uint8Array, annotations: PersistedAnnotation[], shapes: PersistedShape[], extra: Partial<PersistedLayer> = {}): PersistedLayer => ({
  id, name: id === 1 ? "Background" : `Layer ${id}`, visible: true, opacity: 1, png: p, annotations, shapes, ...extra,
});

/** Encode with the live state left trivial: these tests are about the steps. */
const encode = (undo: SnapEntry[], redo: SnapEntry[] = []) =>
  encodeArchive(1200, 900, png(1), undo, redo, "[]", "[]", [layer(1, png(2), [], [])], 1, 75);

describe("archive v7: undo steps keep their layers", () => {
  it("a step with 2 shapes, a callout and a boxed text round-trips identical, text ids kept", () => {
    const pixels = png(3, 64);
    const step: SnapEntry = {
      label: "Rectangle", png: png(4), exportQuality: 80,
      annotations: [label, boxedText],
      layers: [layer(1, pixels, [label, boxedText], [rect, pin, leader])],
      activeLayerId: 1,
    };
    const back = decodeArchive(encode([step]));
    expect(back.archiveVersion).toBe(7);
    const got = back.undoStack[0];
    expect(got.layers, "the step carries its layer stack").toHaveLength(1);
    expect(got.layers![0].shapes).toEqual([rect, pin, leader]);
    expect(got.layers![0].annotations).toEqual([label, boxedText]);
    expect(got.layers![0].annotations.map((a) => a.id), "text ids are the saved ids").toEqual([9, 12]);
    expect(got.layers![0].png).toEqual(pixels);
    expect(got.activeLayerId).toBe(1);
    // The v6 fields are still there for an older reader of the local copy.
    expect(got.png).toEqual(step.png);
    expect(got.annotations).toEqual(step.annotations);
    expect(got.exportQuality).toBe(80);
  });

  it("a multi-layer step keeps every layer, its order, visibility and opacity", () => {
    const step: SnapEntry = {
      label: "Brush", png: png(5),
      layers: [
        layer(1, png(6), [], [], { name: "Canvas" }),
        layer(2, png(7), [text(3, "Top")], [rect], { visible: false, opacity: 0.25 }),
      ],
      activeLayerId: 2,
    };
    const got = decodeArchive(encode([], [step])).redoStack[0];
    expect(got.layers).toEqual(step.layers);
    expect(got.activeLayerId).toBe(2);
  });

  it("the same pixels in two steps are stored once, and read back as one object", () => {
    const shared = png(8, 4000);
    const a: SnapEntry = { label: "A", png: png(9), layers: [layer(1, shared, [], [rect])], activeLayerId: 1 };
    const b: SnapEntry = { label: "B", png: png(10), layers: [layer(1, shared, [], [rect, pin])], activeLayerId: 1 };
    const one = encode([a]);
    const two = encode([a, b]);
    expect(two.length - one.length, "B adds its own small PNG and JSON, not 4,000 more bytes").toBeLessThan(1000);
    const back = decodeArchive(two);
    expect(back.undoStack[0].layers![0].png).toBe(back.undoStack[1].layers![0].png);
  });

  it("a step without layers stays a step without layers (today's flattened step)", () => {
    const flat: SnapEntry = { label: "Old", png: png(11), annotations: [text(1, "x")] };
    const rich: SnapEntry = { label: "New", png: png(12), layers: [layer(1, png(13), [], [pin])], activeLayerId: 1 };
    const back = decodeArchive(encode([flat, rich]));
    expect(back.undoStack[0].layers).toBeUndefined();
    expect(back.undoStack[1].layers![0].shapes).toEqual([pin]);
  });
});

describe("archive v7: newer archives", () => {
  /** The same archive in the v7 layout: compat in the header, the section
   *  table straight after the v6 body. The writer writes v6 + trailer for now
   *  (ADR-112 §4, 1b) and v7 later, so the v7 reader is kept tested on bytes
   *  made like this. */
  const asV7 = (v6: Uint8Array) => {
    const r = readArchive(v6);
    if (r.kind !== "ok" || r.sectionsAt === undefined) throw new Error("no trailer");
    const trailer = r.sectionsAt - 8; // magic(4) compat(4)
    const out = new Uint8Array(v6.length + 4 - 8);
    out.set(v6.subarray(0, 8)); // magic, version
    out.set(v6.subarray(8, trailer), 12);
    out.set(v6.subarray(r.sectionsAt), 12 + trailer - 8);
    const v = new DataView(out.buffer);
    v.setUint32(4, 7, true);
    v.setUint32(8, 7, true); // compat
    return out;
  };
  const withHeader = (v6: Uint8Array, version: number, compat: number) => {
    const out = asV7(v6);
    const v = new DataView(out.buffer);
    v.setUint32(4, version, true);
    v.setUint32(8, compat, true);
    return out;
  };

  /** Version and compat on an archive that is already in the v7 layout. */
  const withHeaderV7 = (v7: Uint8Array, version: number, compat: number) => {
    const out = v7.slice();
    const v = new DataView(out.buffer);
    v.setUint32(4, version, true);
    v.setUint32(8, compat, true);
    return out;
  };

  it("the v7 layout (what the writer switches to later) reads back what the trailer reads", () => {
    const step: SnapEntry = { label: "A", png: png(18), layers: [layer(1, png(19), [text(2, "T")], [rect, pin])], activeLayerId: 1 };
    const v6 = encode([step]);
    expect(decodeArchive(asV7(v6))).toEqual(decodeArchive(v6));
  });

  it("a newer archive this build can't read is a clean 'newer' answer: no throw, no change", () => {
    const bytes = withHeader(encode([]), 8, 8);
    const before = bytes.slice();
    const r = readArchive(bytes);
    expect(r).toEqual({ kind: "newer", version: 8 });
    expect(bytes).toEqual(before);
    expect(() => decodeArchive(bytes)).toThrow(/newer version/);
  });

  it("a newer archive that says v7 can read it is read, unknown sections skipped", () => {
    // Append an unknown section ("BRCH", what Time Machine would add) after STEP.
    const base = asV7(encode([{ label: "A", png: png(14), layers: [layer(1, png(15), [], [rect])], activeLayerId: 1 }]));
    const view = new DataView(base.buffer);
    // The section table is at the end: find its count by reading from the v6 tail.
    const body = readArchive(base);
    expect(body.kind).toBe("ok");
    const extra = new Uint8Array(4 + 4 + 5);
    const ev = new DataView(extra.buffer);
    ev.setUint32(0, 0x48435242, true); // "BRCH"
    ev.setUint32(4, 5, true);
    extra.set([1, 2, 3, 4, 5], 8);
    const sectionsAt = (body as { sectionsAt: number }).sectionsAt;
    const count = view.getUint32(sectionsAt, true);
    const grown = new Uint8Array(base.length + extra.length);
    grown.set(base);
    grown.set(extra, base.length);
    new DataView(grown.buffer).setUint32(sectionsAt, count + 1, true);
    const r = readArchive(withHeaderV7(grown, 8, 7));
    expect(r.kind).toBe("ok");
    if (r.kind !== "ok") return;
    expect(r.edit.undoStack[0].layers![0].shapes).toEqual([rect]);
  });

  it("a v7 archive cut off inside its STEP section still opens, as flattened steps", () => {
    const full = encode([{ label: "A", png: png(16), layers: [layer(1, png(17, 300), [], [rect])], activeLayerId: 1 }]);
    const back = decodeArchive(full.slice(0, full.length - 40));
    expect(back.undoStack).toHaveLength(1);
    expect(back.undoStack[0].png).toEqual(png(16));
    expect(back.undoStack[0].layers).toBeUndefined();
  });
});

// ── Time Machine branches: the BRCH section (ADR-113, doc 23 step 2) ──────────
describe("archive: Time Machine branches ride in a BRCH section", () => {
  // Fixed document; with no branches its archive is master's (pinned below).
  type Doc = ReturnType<typeof tmDoc>;
  const encodeTm = (branches?: SavedBranch[], d: Doc = tmDoc()) => ({
    d,
    a: encodeArchive(64, 48, d.canvas, d.undo, d.redo, "[]", "[]", d.live, 2, 75, branches),
  });
  const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

  it("forks off (no branches): the archive is master's, byte for byte", () => {
    const { a } = encodeTm();
    // master 4112c7ae's encodeArchive on the same document: 6,017 bytes.
    expect(`${a.length} ${sha(a)}`).toBe("6017 a486bbd396d4c10f9d981283ab6df31f2a5d32e0a154ef70666f14604ae03f58");
    expect(encodeTm([]).a).toEqual(a);
  });

  it("round trip: two branches come back, and the one whose fork the archive doesn't hold is dropped", () => {
    const { d } = encodeTm();
    const step = (label: string, tag: number): SnapEntry => ({
      label, png: png(tag, 300), exportQuality: 70,
      layers: [{ id: 1, name: "L1", visible: true, opacity: 1, png: png(tag + 100, 400), annotations: [], shapes: [] },
        { id: 2, name: "L2", visible: false, opacity: 0.25, png: d.pngs.s3, annotations: [], shapes: [], mask: d.mask, overlay: { r: 1, g: 2, b: 3, opacity: 0.75 } }],
      activeLayerId: 1,
    });
    const branches: SavedBranch[] = [
      // Forks at undo step 9: the archive holds 3. Trimmed: dropped, and so is
      // the branch that hangs inside it.
      { label: "Trimmed", fork: { kind: 0, index: 9 }, steps: [step("Gone", 30)] },
      { label: "Crop", fork: { kind: 0, index: 1 }, steps: [step("Rotate", 31), step("Crop", 32)] },
      { label: "Inside trimmed", fork: { kind: 3, index: 0 }, steps: [step("Also gone", 33)] },
      // Hangs at "Crop"'s second step: branch-step 2 now, 1 once "Trimmed" goes.
      { label: "Levels", fork: { kind: 3, index: 2 }, steps: [step("Levels", 34)] },
    ];
    const { a } = encodeTm(branches);
    const e = decodeArchive(a);
    expect(e.branches?.map((b) => [b.label, b.fork])).toEqual([
      ["Crop", { kind: 0, index: 1 }],
      ["Levels", { kind: 3, index: 1 }],
    ]);
    const crop = e.branches![0].steps[1];
    expect(crop.label).toBe("Crop");
    expect(crop.png).toEqual(png(32, 300));
    expect(crop.exportQuality).toBe(70);
    expect(crop.layers!.map((l) => [l.name, l.visible, l.opacity])).toEqual([["L1", true, 1], ["L2", false, 0.25]]);
    expect(crop.layers![0].png).toEqual(png(132, 400));
    expect(crop.layers![1].mask).toEqual(d.mask);
    expect(crop.layers![1].overlay).toEqual({ r: 1, g: 2, b: 3, opacity: 0.75 });
    // The undo steps and the live stack are untouched by it.
    expect(e.undoStack[2].layers![1].overlay).toEqual({ r: 9, g: 8, b: 7, opacity: 0.5 });
    expect(e.layers![1].mask).toEqual(d.mask);
  });

  it("with branches, everything before the BRCH section is the archive without them", () => {
    const { d, a: off } = encodeTm();
    const { a: on } = encodeTm([{ label: "B", fork: { kind: 2, index: 0 }, steps: [d.undo[1]] }], d);
    const at = readArchive(off).sectionsAt!;
    // Same body, same trailer magic and compat; the count says one more.
    expect(on.subarray(0, at)).toEqual(off.subarray(0, at));
    const count = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset).getUint32(at, true);
    expect(count(on)).toBe(count(off) + 1);
    // …and the STEP and MASK sections after the count are the same bytes.
    expect(on.subarray(at + 4, off.length)).toEqual(off.subarray(at + 4));
  });

  it("a branch step that repeats a step's pixels shares the pool: the archive grows by its metadata only", () => {
    const { d, a: off } = encodeTm();
    // The step objects themselves, as the capture hands them over: the same
    // PNGs (composite and layers) as undo step 2.
    const { a: on } = encodeTm([{ label: "Again", fork: { kind: 0, index: 0 }, steps: [d.undo[2]] }], d);
    const grown = on.length - off.length;
    const pixels = d.undo[2].png.length + d.undo[2].layers!.reduce((n, l) => n + l.png.length, 0);
    expect(grown).toBeLessThan(pixels / 2);
    // No PNG went in: the archive holds as many PNG signatures as before.
    // What it grew by is the branch's labels, refs and JSON.
    const signatures = (b: Uint8Array) => {
      let n = 0;
      for (let i = 0; i + 8 <= b.length; i++) if (b[i] === 0x89 && b[i + 1] === 0x50 && b[i + 2] === 0x4e && b[i + 3] === 0x47) n++;
      return n;
    };
    expect(signatures(on)).toBe(signatures(off));
    // …and the count does move when a branch brings new pixels.
    const fresh: SnapEntry = { label: "New", png: png(77, 300), layers: [{ id: 1, name: "L1", visible: true, opacity: 1, png: png(78, 400), annotations: [], shapes: [] }], activeLayerId: 1 };
    const { a: withNew } = encodeTm([{ label: "New", fork: { kind: 0, index: 0 }, steps: [fresh] }], d);
    expect(signatures(withNew)).toBe(signatures(off) + 2);
    // Read back, the branch step's PNGs are the undo step's own objects.
    const e = decodeArchive(on);
    const back = e.branches![0].steps[0];
    expect(back.png).toBe(e.undoStack[2].png);
    expect(back.layers![0].png).toBe(e.undoStack[2].layers![0].png);
    expect(back.layers![1].mask).toBe(e.undoStack[2].layers![1].mask);
  });

  it("a BRCH section continuing a STEP pool this read didn't get opens the photo without its branches", () => {
    const d = tmDoc();
    const { a } = encodeTm([{ label: "B", fork: { kind: 2, index: 0 }, steps: [d.undo[1]] }], d);
    // Break the STEP section's pool count: STEP then fails, so its pool is
    // unknown, and BRCH's slot numbers can't be trusted.
    const at = readArchive(a).sectionsAt!;
    const broken = a.slice();
    new DataView(broken.buffer).setUint32(at + 12, 0xfffffff0, true);
    const e = decodeArchive(broken);
    expect(e.branches).toBeUndefined();
    expect(e.undoStack).toHaveLength(3); // the photo and its steps still open
  });
});
