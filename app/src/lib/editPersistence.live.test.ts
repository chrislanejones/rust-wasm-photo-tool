// The quick save between two full ones (ADR-129): what a page that closed
// before the full save opens with. Real records through fake-indexeddb.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { copyPhotoEdit, deletePhotoEdit, loadPhotoEdit, saveLiveEdit, savePhotoEdit, type SavedEdit } from "@/lib/editPersistence";
import { __resetEngineDocument, setEngineDocument } from "@/lib/engineDocument";
import { draftOpen, resetStrokeGate } from "@/lib/strokeGate";

/** A v1 capture frame whose canvas "PNG" is `px`, with these step "PNGs". */
function frame(px: number, undo: number[], redo: number[] = []): Uint8Array {
  const out: number[] = [];
  const u32 = (v: number) => out.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const blob = (b: number[]) => { u32(b.length); out.push(...b); };
  const str = (t: string) => blob([...new TextEncoder().encode(t)]);
  const png = (v: number) => blob(Array.from({ length: 20 }, () => v));
  u32(0x49484353); u32(1); u32(4); u32(3); png(px);
  for (const steps of [undo, redo]) {
    u32(steps.length);
    for (const s of steps) { str(`step ${s}`); png(s); str("[]"); }
  }
  str("[]"); str("[]"); str("[]"); u32(0); u32(0);
  return new Uint8Array(out);
}

const PHOTO = "photo-live";
// Every state is its picture's number, so the numbers are the engine's nodes too.
let now = 1, undo: number[] = [], redo: number[] = [], branches = 0;
const capture_live = vi.fn(() => frame(now, []));
const toolRef = {
  current: {
    capture_state: () => frame(now, undo, redo),
    capture_live,
    history_timeline_json: () => {
      const steps = (s: number[]) => s.map((n) => [n, `step ${n}`]);
      return JSON.stringify({ undo: steps(undo), now, redo: steps(redo), branches });
    },
  } as unknown as ImageHorseTool,
};
const doc = (n: number, u: number[], r: number[] = []) => { now = n; undo = u; redo = r; };
const px = (e: SavedEdit | null) => e && [e.canvasPng[0], e.undoStack.map((s) => s.png[0]), e.redoStack.map((s) => s.png[0])];

beforeEach(async () => {
  resetStrokeGate();
  __resetEngineDocument();
  setEngineDocument(PHOTO);
  await deletePhotoEdit(PHOTO);
  await deletePhotoEdit("copy");
  doc(1, [0]);
  branches = 0;
});

/** Put a record as another build would: straight into the store. */
const putDirect = (record: object) =>
  new Promise<void>((resolve, reject) => {
    const open = indexedDB.open("image-horse-edits", 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("edits", "readwrite");
      tx.objectStore("edits").put(record, `edit-${PHOTO}`);
      tx.oncomplete = () => { open.result.close(); resolve(); };
    };
  });
const record = (n: number) => ({ canvasW: 4, canvasH: 3, canvasPng: new Uint8Array(20).fill(n), undoStack: [], redoStack: [] });

describe("the quick save", () => {
  it("opens with the newest edit, and the last full save as the step under it", async () => {
    await savePhotoEdit(PHOTO, toolRef);
    doc(2, [0, 1]);
    expect(await saveLiveEdit(PHOTO, toolRef)).toBe(true);
    const e = await loadPhotoEdit(PHOTO);
    expect(px(e)).toEqual([2, [0, 1], []]);
    expect(e!.undoStack[1]!.label).toBe("step 1");
  });

  it("is enough alone, for a first edit with no full save yet", async () => {
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([1, [], []]);
  });

  it("an undo puts the same steps on the other side, and loses none", async () => {
    doc(3, [0, 1, 2]);
    await savePhotoEdit(PHOTO, toolRef);
    doc(1, [0], [3, 2]);
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([1, [0], [3, 2]]);
  });

  it("the full save replaces it", async () => {
    await savePhotoEdit(PHOTO, toolRef);
    doc(2, [0, 1]);
    await saveLiveEdit(PHOTO, toolRef);
    doc(3, [0, 1, 2]);
    await savePhotoEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([3, [0, 1, 2], []]);
  });

  it("one left beside a record it was not written for is ignored", async () => {
    await savePhotoEdit(PHOTO, toolRef);
    const full: Partial<SavedEdit> = { ...(await loadPhotoEdit(PHOTO))! };
    delete full.saveId;
    doc(2, [0, 1]);
    await saveLiveEdit(PHOTO, toolRef);
    // A build that doesn't know the companion saves over the record. Its picture
    // and its counts can be the same: a renamed layer changes neither.
    await putDirect({ ...full, layers: [] });
    expect((await loadPhotoEdit(PHOTO))!.layers).toEqual([]);
  });

  it("a redo back to the newest step keeps every step", async () => {
    doc(1, [0], [3, 2]);
    await savePhotoEdit(PHOTO, toolRef);
    doc(3, [0, 1, 2]);
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([3, [0, 1, 2], []]);
  });

  it("a redo step an edit replaced does not come back, though the counts match", async () => {
    doc(3, [0, 1, 2]);
    await savePhotoEdit(PHOTO, toolRef);
    doc(2, [0, 1], [4]); // undo, a new edit, undo
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([2, [0, 1], []]);
  });

  it("after another load of the document, steps are added and never matched by number", async () => {
    await savePhotoEdit(PHOTO, toolRef);
    setEngineDocument(PHOTO);
    doc(0, [], [1]);
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([0, [0, 1], []]);
  });

  it("works beside a record from a build without save ids", async () => {
    await putDirect(record(9));
    await saveLiveEdit(PHOTO, toolRef);
    expect(px(await loadPhotoEdit(PHOTO))).toEqual([1, [9], []]);
  });

  it("leaves a photo with Time Machine branches to the full save", async () => {
    await putDirect({ ...record(9), branches: [{ label: "b", fork: 0, steps: [] }] });
    expect(await saveLiveEdit(PHOTO, toolRef)).toBe(false);
    expect((await loadPhotoEdit(PHOTO))!.branches).toHaveLength(1);
    // And one whose branch is newer than its record.
    doc(1, [0]);
    await savePhotoEdit(PHOTO, toolRef);
    branches = 1;
    expect(await saveLiveEdit(PHOTO, toolRef)).toBe(false);
  });

  it("goes with its photo: a duplicate has the newest edit, a deleted photo leaves nothing", async () => {
    await savePhotoEdit(PHOTO, toolRef);
    doc(2, [0, 1]);
    await saveLiveEdit(PHOTO, toolRef);
    await copyPhotoEdit(PHOTO, "copy");
    await deletePhotoEdit(PHOTO);
    expect(await loadPhotoEdit(PHOTO)).toBeNull();
    expect(px(await loadPhotoEdit("copy"))).toEqual([2, [0, 1], []]);
  });

  it("captures nothing of another photo's document, or of an open draft", async () => {
    capture_live.mockClear();
    setEngineDocument("other");
    expect(await saveLiveEdit(PHOTO, toolRef)).toBe(false);
    setEngineDocument(PHOTO);
    draftOpen();
    expect(await saveLiveEdit(PHOTO, toolRef)).toBe(false);
    expect(capture_live).not.toHaveBeenCalled();
  });
});
