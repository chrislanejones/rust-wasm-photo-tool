import { describe, expect, it } from "vitest";
import { decodeArchive, encodeArchive } from "./editArchive";
import type { PersistedLayer, SnapEntry } from "./editPersistence";
import { hasLayerStyles, readLayerStyles, writeLayerStyles, type StyleReader } from "./layerStyles";

const png = (tag: number, n = 24) => {
  const out = new Uint8Array(n);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < n; i++) out[i] = (tag * 13 + i) & 0xff;
  return out;
};
const layer = (id: number, extra: Partial<PersistedLayer> = {}): PersistedLayer => ({
  id, name: `Layer ${id}`, visible: true, opacity: 1, png: png(id), annotations: [], shapes: [], ...extra,
});
const reader = (b: Uint8Array): StyleReader & { at: () => number } => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 0;
  return {
    u32: () => { const x = v.getUint32(p, true); p += 4; return x; },
    f64: () => { const x = v.getFloat64(p, true); p += 8; return x; },
    bytes: () => { const n = v.getUint32(p, true); p += 4; const x = b.slice(p, p + n); p += n; return x; },
    at: () => p,
  };
};
const bare = (l: PersistedLayer): PersistedLayer => ({ ...l, mask: undefined, overlay: undefined });

describe("layer styles: masks and Color Overlays", () => {
  const mask = png(50, 40);
  const overlay = { r: 200, g: 100, b: 50, opacity: 0.4 };
  const live = [layer(1, { mask, overlay }), layer(2)];
  const steps: SnapEntry[] = [
    { label: "Add Mask", png: png(3), layers: [layer(1)] },
    { label: "Add Layer", png: png(4), layers: [layer(1, { mask })] },
    { label: "Flattened", png: png(5) },
  ];

  it("round-trips, each mask once, shared again on the way back", () => {
    const block = writeLayerStyles(live, steps);
    const masks = new DataView(block.buffer).getUint32(0, true);
    expect(masks).toBe(1);
    const backLive = live.map(bare);
    const backSteps = steps.map((s) => ({ ...s, layers: s.layers?.map(bare) }));
    const r = reader(block);
    readLayerStyles(r, backLive, backSteps);
    expect(r.at()).toBe(block.length);
    expect(backLive[0].overlay).toEqual(overlay);
    expect(backLive[0].mask).toEqual(mask);
    expect(backLive[1].mask).toBeUndefined();
    expect(backSteps[0].layers![0].mask).toBeUndefined();
    expect(backSteps[1].layers![0].mask).toBe(backLive[0].mask);
  });

  it("changes nothing when a count doesn't match the layers", () => {
    const block = writeLayerStyles(live, steps);
    const backLive = live.map(bare);
    const short = [{ ...steps[0], layers: [] }, steps[1], steps[2]];
    expect(() => readLayerStyles(reader(block), backLive, short)).toThrow(/styles for step 0/);
    expect(backLive[0].mask).toBeUndefined();
    expect(backLive[0].overlay).toBeUndefined();
  });

  it("the cloud archive carries them in a MASK section", () => {
    expect(hasLayerStyles(live, steps)).toBe(true);
    const archive = encodeArchive(8, 6, png(1), steps.slice(0, 2), steps.slice(2), "[]", "[]", live, 1, 75);
    const edit = decodeArchive(archive);
    expect(edit.layers![0].mask).toEqual(mask);
    expect(edit.layers![0].overlay).toEqual(overlay);
    expect(edit.undoStack[1].layers![0].mask).toBe(edit.layers![0].mask);
    expect(edit.undoStack[0].layers![0].mask).toBeUndefined();
  });

  it("an archive with none writes no MASK section", () => {
    const plain = [layer(1), layer(2)];
    const plainSteps = steps.map((s) => ({ ...s, layers: s.layers?.map(bare) }));
    expect(hasLayerStyles(plain, plainSteps)).toBe(false);
    const a = encodeArchive(8, 6, png(1), plainSteps, [], "[]", "[]", plain, 1, 75);
    const tail = new TextDecoder("latin1").decode(a);
    expect(tail.includes("MASK")).toBe(false);
  });

  it("a damaged MASK section leaves the photo and its steps, without masks", () => {
    const archive = encodeArchive(8, 6, png(1), steps.slice(0, 2), [], "[]", "[]", live, 1, 75);
    // Cut the mask list's first PNG length to something past the end.
    const at = new TextDecoder("latin1").decode(archive).lastIndexOf("MASK") + 8;
    const broken = archive.slice();
    new DataView(broken.buffer).setUint32(at + 4, 0x7fffffff, true);
    const edit = decodeArchive(broken);
    expect(edit.layers).toHaveLength(2);
    expect(edit.layers![0].mask).toBeUndefined();
    expect(edit.undoStack[1].layers).toHaveLength(1);
  });
});
