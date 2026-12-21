// The autosave's dirty rule by edit revision (PARKING_LOT 12-18-2026). The
// hook-level sequences are in useImageSession.editRevision.test.ts; these pin
// when a revision may be compared at all.
import { describe, expect, it } from "vitest";
import { isUnsaved, movedSince, type DocMark } from "./autosaveMark";

const engine = {};
const other = {};
const at = (undoCount: number, editRevision: number | null, tool: object | null = engine, documentRevision = 1): DocMark => ({
  undoCount,
  editRevision,
  load: tool ? { tool, documentRevision } : null,
});

describe("isUnsaved", () => {
  it("back on the saved undo count, a later revision is unsaved", () => {
    expect(isUnsaved(at(1, 5), at(1, 1), false, 0)).toBe(true);
  });
  it("the revision the write captured is saved", () => {
    expect(isUnsaved(at(1, 5), at(1, 5), false, 0)).toBe(false);
  });
  it("a different load or engine falls back to the undo count", () => {
    expect(isUnsaved(at(1, 2, engine, 2), at(1, 9, engine, 1), false, 0)).toBe(false);
    expect(isUnsaved(at(1, 2, other), at(1, 9, engine), false, 0)).toBe(false);
    expect(isUnsaved(at(2, 2, other), at(1, 9, engine), false, 0)).toBe(true);
  });
  it("no revision (older wasm) or no load falls back to the undo count", () => {
    expect(isUnsaved(at(1, null), at(1, null), false, 0)).toBe(false);
    expect(isUnsaved(at(1, 5, null), at(1, 1), false, 0)).toBe(false);
  });
  it("never written: only history is worth a save", () => {
    expect(isUnsaved(at(0, 3), undefined, false, 0)).toBe(false);
    expect(isUnsaved(at(1, 3), undefined, false, 0)).toBe(true);
  });
  it("the modified flag and a layer edit still force a write", () => {
    expect(isUnsaved(at(1, 5), at(1, 5), true, 0)).toBe(true);
    expect(isUnsaved(at(1, 5), at(1, 5), false, 1)).toBe(true);
  });
});

describe("movedSince (re-arm after a write lands)", () => {
  const flags = (layerRevision = 0, hasBeenModified = false) => ({ layerRevision, hasBeenModified });
  it("an edit during the write moved it", () => {
    expect(movedSince({ ...at(1, 3), ...flags() }, { ...at(1, 2), ...flags() })).toBe(true);
  });
  it("nothing during the write: no re-arm, even with the modified flag set", () => {
    expect(movedSince({ ...at(1, 2), ...flags(0, true) }, { ...at(1, 2), ...flags(0, true) })).toBe(false);
  });
  it("a layer edit or the flag turning on during the write moved it", () => {
    expect(movedSince({ ...at(1, 2), ...flags(1) }, { ...at(1, 2), ...flags(0) })).toBe(true);
    expect(movedSince({ ...at(1, 2), ...flags(0, true) }, { ...at(1, 2), ...flags(0, false) })).toBe(true);
  });
});
