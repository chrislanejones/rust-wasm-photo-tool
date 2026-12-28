// @vitest-environment jsdom
// The autosave decides "unsaved" by the engine's edit revision, not the undo
// count (PARKING_LOT 12-18-2026, fix/autosave-edit-revision).
//
// The undo count can come back to a value already saved while the document is
// different: Vivid is saved at 1, then Noir (2), Undo (1), Undo (0), Warm (1).
// Compared by count, the last render reads clean, the debounce clears its
// timer, and a reload or a photo switch comes back on Vivid. The revision only
// ever increases (every op, undo, redo and branch switch moves it), so the
// count landing on a saved value never reads as saved.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageSession } from "./useImageSession";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";
import { setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { onEditSaved, setSaveFailed } from "@/lib/saveStatus";
import { resetStrokeGate } from "@/lib/strokeGate";

vi.mock("@/lib/engineGate", () => ({ engineWanted: () => true, loadEngineIfWanted: async () => {} }));
vi.mock("./useEngineGate", () => ({ useEngineWanted: () => true }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({ getOriginal: async () => null, putOriginal: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({ toast: { error: vi.fn(), dismiss: vi.fn(), info: vi.fn() } }));

const photo = (id: string) => ({ id, name: id, originalKey: id, thumbnail: "" });

/** A fake engine whose undo count and edit revision the test drives. */
function setup(opts: { revision?: boolean } = {}) {
  const withRevision = opts.revision ?? true;
  /** What each write captured: the engine as it was when the capture ran. */
  const written: { undo: number; rev: number | null | undefined }[] = [];
  const save = vi.fn(async () => {
    written.push({ undo: stamp.state.undoCount, rev: stamp.state.editRevision });
    return true;
  });
  const stamp = {
    state: { ready: true, undoCount: 0, redoCount: 0, width: 40, height: 20, editRevision: withRevision ? 0 : undefined } as {
      ready: boolean; undoCount: number; redoCount: number; width: number; height: number; editRevision: number | null | undefined;
    },
    toolRef: {
      current: {
        undo_count: vi.fn(async () => stamp.state.undoCount),
        ...(withRevision ? { edit_revision: vi.fn(async () => stamp.state.editRevision) } : {}),
      },
    },
    serialize: makeLoadQueue(),
    restoreFromOplog: vi.fn(async () => false),
    /** An AI result: the pixels land in a fresh document, so the undo count and
     *  the revision read the same after every one. */
    loadImageFromPixels: vi.fn(async () => {
      if (stamp.landed) await stamp.landed;
      if (stamp.superseded) return false;
      useGalleryStore.getState().bumpDocumentRevision();
      return true;
    }),
    landed: null as Promise<void> | null,
    superseded: false,
    loadFromSaved: vi.fn(async (_saved: unknown, o: { isCurrent: () => boolean; photoId: string }) => {
      if (!o.isCurrent()) return false;
      setEngineDocument(o.photoId);
      useGalleryStore.getState().bumpDocumentRevision(o.photoId);
      return true;
    }),
  };
  const props = { stamp, prefs: { canvasArtboard: false }, effectiveUserMode: "demo", tierRef: { current: { pending: false } }, savePhotoEdit: save, loadPhotoEdit: vi.fn(async () => ({})), deletePhotoEdit: vi.fn() } as unknown as Parameters<typeof useImageSession>[0];
  const hook = renderHook(() => useImageSession(props));
  let rev = 0;
  /** One edit, undo or redo: the count lands where the test says, and the
   *  revision moves on (a fake from an older wasm has none). */
  const step = (undoCount: number) => {
    stamp.state.undoCount = undoCount;
    if (withRevision) stamp.state.editRevision = ++rev;
    hook.rerender();
  };
  return { ...hook, save, step, stamp, written };
}

/** Open photo B the way the gallery does, so the session tracks it. */
async function openB(opts?: { revision?: boolean }) {
  const h = setup(opts);
  await act(async () => { await h.result.current.handleSelectPhoto(photo("B") as never); });
  expect(useGalleryStore.getState().documentPhotoId).toBe("B");
  h.save.mockClear();
  h.written.length = 0;
  return h;
}
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

/** The next write waits until the test lets it land. */
function holdNextSave(h: ReturnType<typeof setup>) {
  let land!: () => void;
  h.save.mockImplementationOnce(async () => {
    h.written.push({ undo: h.stamp.state.undoCount, rev: h.stamp.state.editRevision });
    await new Promise<void>((r) => { land = r; });
    return true;
  });
  return () => act(async () => { land(); await vi.advanceTimersByTimeAsync(0); });
}

beforeEach(() => {
  vi.useFakeTimers();
  resetStrokeGate();
  setSaveFailed(false);
  useGalleryStore.setState({ activePhotoId: "A", documentPhotoId: "A", documentRevision: 0, photos: [photo("A"), photo("B")] as never, hasBeenModified: false, layerRevision: 0, maxPhotos: 10 });
  useUIStore.setState({ isImageLoading: false, photoSwitchError: null });
  setEngineDocument("A");
});
afterEach(() => { resetStrokeGate(); vi.useRealTimers(); });

describe("the autosave decides unsaved by the edit revision", () => {
  it("a save lands while the count comes back to the saved one: the newest edit is still written", async () => {
    const h = await openB();
    h.step(1); // Vivid
    await advance(10_000);
    expect(h.written, "Vivid is saved at rev 1").toEqual([{ undo: 1, rev: 1 }]);

    const landNoir = holdNextSave(h);
    h.step(2); // Noir
    await advance(10_000);
    expect(h.save, "Noir's save is in flight").toHaveBeenCalledTimes(2);
    h.step(1); // Undo
    h.step(0); // Undo
    h.step(1); // Warm: the undo count is back on Vivid's
    await landNoir();
    await advance(10_000);
    expect(h.written.at(-1), "Warm is written, at rev 5").toEqual({ undo: 1, rev: 5 });
    expect(h.save).toHaveBeenCalledTimes(3);
  });

  it("edits faster than the debounce that end on the saved count are written", async () => {
    const h = await openB();
    h.step(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce();
    h.step(2);
    h.step(1);
    h.step(0);
    h.step(1); // same count as the save, a different document
    await advance(10_000);
    expect(h.written.at(-1)).toEqual({ undo: 1, rev: 5 });
  });

  it("leaving the page right after such a sequence writes it", async () => {
    const h = await openB();
    h.step(1);
    await advance(10_000);
    const landNoir = holdNextSave(h);
    h.step(2);
    await advance(10_000);
    h.step(1);
    h.step(0);
    h.step(1);
    await landNoir();
    await act(async () => { window.dispatchEvent(new Event("pagehide")); await vi.advanceTimersByTimeAsync(0); });
    expect(h.written.at(-1), "the teardown save wrote Warm").toEqual({ undo: 1, rev: 5 });
  });

  it("a photo switch right after such a sequence saves the outgoing photo", async () => {
    const h = await openB();
    h.step(1);
    await advance(10_000);
    h.step(2);
    h.step(1);
    h.step(0);
    h.step(1);
    // Switch before the debounce fires: the switch's own save must write it.
    await act(async () => { await h.result.current.handleSelectPhoto(photo("A") as never); });
    const toB = h.save.mock.calls.filter((c) => (c as unknown[])[0] === "B");
    expect(toB.length, "the outgoing photo is saved").toBe(2);
    expect(h.written[1]).toEqual({ undo: 1, rev: 5 });
  });

  it("an idle photo does not save again", async () => {
    const h = await openB();
    h.step(1);
    await advance(10_000);
    const landNext = holdNextSave(h);
    h.step(2);
    await advance(10_000);
    await landNext();
    await advance(10_000);
    const n = h.save.mock.calls.length;
    await advance(30_000);
    h.rerender(); // render churn is not an edit
    await advance(30_000);
    expect(h.save.mock.calls.length, "no save without an edit").toBe(n);
  });

  it("a modified flag (always unsaved) does not turn a landed save into a loop", async () => {
    const h = await openB();
    act(() => { useGalleryStore.getState().setHasBeenModified(true); });
    h.step(1);
    await advance(10_000);
    const n = h.save.mock.calls.length;
    expect(n).toBeGreaterThan(0);
    await advance(30_000);
    expect(h.save.mock.calls.length).toBe(n);
  });

  it("an edit that lands during a write is saved after it", async () => {
    const h = await openB();
    const land = holdNextSave(h);
    h.step(1);
    await advance(10_000);
    h.step(2); // lands while rev 1's write is out
    await land();
    await advance(10_000);
    expect(h.written.at(-1)).toEqual({ undo: 2, rev: 2 });
    const n = h.save.mock.calls.length;
    await advance(30_000);
    expect(h.save.mock.calls.length).toBe(n);
  });

  it("an older wasm with no revision keeps the undo-count rule", async () => {
    const h = await openB({ revision: false });
    h.step(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce();
    await advance(30_000);
    expect(h.save).toHaveBeenCalledOnce();
    h.step(2);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledTimes(2);
  });
});

describe("a save says whether it holds a person's edit (the install note, ADR-123)", () => {
  async function savesAfter(change: (h: Awaited<ReturnType<typeof openB>>) => void) {
    const h = await openB(); // leaving A may save A's own edit: listen after it
    const edited = vi.fn();
    const off = onEditSaved(edited);
    act(() => { change(h); });
    await advance(10_000);
    off();
    h.unmount();
    return { saves: h.save.mock.calls.length, edited: edited.mock.calls.length };
  }

  it("an edit does", async () => {
    expect(await savesAfter((h) => h.step(1))).toEqual({ saves: 1, edited: 1 });
  });
  it("a change with no undo step does", async () => {
    expect(await savesAfter(() => useGalleryStore.getState().setHasBeenModified(true))).toEqual({ saves: 1, edited: 1 });
  });
  it("opening a layered file is saved, and does not", async () => {
    expect(await savesAfter(() => useGalleryStore.getState().markOpenedUnsaved())).toEqual({ saves: 1, edited: 0 });
  });
  it("nor does one opened after a layer change on another photo", async () => {
    useGalleryStore.getState().bumpLayerRevision(); // session-wide: it stays up when that photo goes
    expect(await savesAfter(() => useGalleryStore.getState().markOpenedUnsaved())).toEqual({ saves: 1, edited: 0 });
  });
  it.each([
    ["an edit", (h: Awaited<ReturnType<typeof openB>>) => h.step(1)],
    ["a layer change", () => useGalleryStore.getState().bumpLayerRevision()],
  ])("%s after the opened file was saved is saved again, and does", async (_name, change) => {
    const h = await openB();
    const edited = vi.fn();
    const off = onEditSaved(edited);
    act(() => { useGalleryStore.getState().markOpenedUnsaved(); });
    await advance(10_000);
    expect([h.save.mock.calls.length, edited.mock.calls.length]).toEqual([1, 0]);
    act(() => { change(h); });
    await advance(10_000);
    off();
    h.unmount();
    expect([h.save.mock.calls.length, edited.mock.calls.length]).toEqual([2, 1]);
  });
  it("a change after opening one does", async () => {
    expect(await savesAfter(() => {
      useGalleryStore.getState().markOpenedUnsaved();
      useGalleryStore.getState().setHasBeenModified(true);
    })).toEqual({ saves: 1, edited: 1 });
  });
});

describe("an AI result is saved, whatever came before it", () => {
  const result = { pixels: new Uint8ClampedArray(4), width: 1, height: 1, photoKey: "B" };
  type H = Awaited<ReturnType<typeof openB>>;
  const land = (h: H) => act(async () => { h.result.current.handleAIResult(result); await vi.advanceTimersByTimeAsync(0); });

  it("a second one in a row is saved without another edit or a switch", async () => {
    const h = await openB();
    await land(h);
    await advance(10_000);
    expect(h.save, "the first").toHaveBeenCalledTimes(1);
    await land(h);
    await advance(10_000);
    expect(h.save, "the second").toHaveBeenCalledTimes(2);
    await advance(30_000);
    expect(h.save, "and then nothing more").toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it("the save waits for the pixels to land", async () => {
    const h = await openB();
    await land(h);
    await advance(10_000);
    let arrive!: () => void;
    h.stamp.landed = new Promise<void>((r) => { arrive = r; });
    await land(h);
    await advance(10_000);
    expect(h.save, "still loading").toHaveBeenCalledTimes(1);
    arrive();
    await advance(10_000);
    expect(h.save, "landed").toHaveBeenCalledTimes(2);
    h.unmount();
  });

  it("a first one that lands late is saved when it lands", async () => {
    const h = await openB();
    let arrive!: () => void;
    h.stamp.landed = new Promise<void>((r) => { arrive = r; });
    await land(h);
    await advance(10_000);
    const early = h.save.mock.calls.length;
    arrive();
    await advance(10_000);
    expect(h.save.mock.calls.length, "landed").toBeGreaterThan(early);
    h.unmount();
  });

  it("one that never lands schedules nothing", async () => {
    const h = await openB();
    await land(h);
    await advance(10_000);
    h.stamp.superseded = true;
    await land(h);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledTimes(1);
    h.unmount();
  });
});
