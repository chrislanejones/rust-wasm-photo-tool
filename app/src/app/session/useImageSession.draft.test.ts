// @vitest-environment jsdom
// Autosave over an open typed draft (CodeRabbit on #594, 12-09-2026).
//
// A number box previews each keystroke; only Enter or blur commits, and
// Escape puts the old value back without recording a step. The stroke gate
// holds autosave while the draft is open, but only for 15s (its failsafe), and
// the save's own wait is bounded at 20s, so an autosave can reach a draft held
// longer than that. It must write nothing then and save once the draft is
// decided; otherwise the archive keeps a value the user rejected. Leaving the
// page with a draft open commits it first, as a photo switch does.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageSession } from "./useImageSession";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";
import { setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { setSaveFailed } from "@/lib/saveStatus";
import { draftClosed, draftOpen, draftState, previewBusy, previewIdle, resetStrokeGate } from "@/lib/strokeGate";
import { registerPendingCommit } from "@/lib/pendingEdits";

vi.mock("@/lib/engineGate", () => ({ engineWanted: () => true, loadEngineIfWanted: async () => {} }));
vi.mock("./useEngineGate", () => ({ useEngineWanted: () => true }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({ getOriginal: async () => null, putOriginal: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({ toast: { error: vi.fn(), dismiss: vi.fn(), info: vi.fn() } }));
// The import's first real step. Failing it here keeps the import tests at the
// point that matters: whether the new file was let into the engine at all.
const makeWorkingCopy = vi.hoisted(() => vi.fn(async () => { throw new Error("decode stub"); }));
vi.mock("@/lib/workingCopy", async (orig) => ({ ...(await orig<typeof import("@/lib/workingCopy")>()), makeWorkingCopy }));

const photo = (id: string) => ({ id, name: id, originalKey: id, thumbnail: "" });

function setup() {
  const save = vi.fn(async () => true);
  const stamp = {
    state: { ready: true, undoCount: 0, redoCount: 0, width: 40, height: 20 },
    toolRef: { current: { undo_count: vi.fn(async () => stamp.state.undoCount) } },
    serialize: makeLoadQueue(),
    restoreFromOplog: vi.fn(async () => false),
    loadFromSaved: vi.fn(async (_saved: unknown, opts: { isCurrent: () => boolean; photoId: string }) => {
      if (!opts.isCurrent()) return false;
      setEngineDocument(opts.photoId);
      useGalleryStore.getState().bumpDocumentRevision(opts.photoId);
      return true;
    }),
  };
  const props = { stamp, prefs: { canvasArtboard: false }, effectiveUserMode: "demo", tierRef: { current: { pending: false } }, savePhotoEdit: save, loadPhotoEdit: vi.fn(async () => ({})), deletePhotoEdit: vi.fn() } as unknown as Parameters<typeof useImageSession>[0];
  const hook = renderHook(() => useImageSession(props));
  /** An edit was recorded: the engine's undo count moved. */
  const edit = (undoCount: number) => { stamp.state.undoCount = undoCount; hook.rerender(); };
  return { ...hook, save, edit, stamp };
}
/** Open photo B the way the gallery does, so the session tracks it. */
async function openB() {
  const h = setup();
  await act(async () => { await h.result.current.handleSelectPhoto(photo("B") as never); });
  expect(useGalleryStore.getState().documentPhotoId).toBe("B");
  h.save.mockClear();
  return h;
}
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(() => {
  vi.useFakeTimers();
  resetStrokeGate();
  setSaveFailed(false);
  useGalleryStore.setState({ activePhotoId: "A", documentPhotoId: "A", documentRevision: 0, photos: [photo("A"), photo("B")] as never, hasBeenModified: false, layerRevision: 0, maxPhotos: 10 });
  makeWorkingCopy.mockClear();
  useUIStore.setState({ isImageLoading: false, photoSwitchError: null });
  setEngineDocument("A");
});
afterEach(() => { resetStrokeGate(); vi.useRealTimers(); });

describe("autosave over an open typed draft", () => {
  it("a draft held past the gate's limits is never written; Escape then saves", async () => {
    const h = await openB();
    h.edit(1); // an edit arms the debounce
    draftOpen(); // then a typed value previews, and the box stays open
    await advance(40_000); // past the 15s failsafe and the 20s save bound
    expect(h.save, "no capture while the draft is on the canvas").not.toHaveBeenCalled();
    await advance(30_000);
    expect(h.save).not.toHaveBeenCalled();
    draftClosed(); // Escape: the old value is back, and no step is recorded
    await advance(3_000); // the quiet window after the decision
    expect(h.save, "the decided pixels are written").toHaveBeenCalledOnce();
    await advance(30_000);
    expect(h.save, "that write marked the photo saved").toHaveBeenCalledOnce();
  });

  it("a draft that opened and closed during the write still leaves the photo dirty", async () => {
    const h = await openB();
    let finish!: (ok: boolean) => void;
    h.save.mockImplementationOnce(() => new Promise<boolean>((r) => { finish = r; }));
    h.edit(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce();
    draftOpen(); // a keystroke lands while the capture is in flight
    draftClosed(); // and Escape, before the write returns
    await act(async () => { finish(true); await Promise.resolve(); });
    await advance(3_000);
    expect(h.save).toHaveBeenCalledTimes(2);
  });

  it("a save refused at the capture by a draft that opened while it waited is saved after Escape", async () => {
    const h = await openB();
    let release!: () => void;
    // The archive's own rule (lib/editPersistence): refuse while a draft is open.
    h.save.mockImplementationOnce(async () => {
      await new Promise<void>((r) => { release = r; });
      return !draftState().open;
    });
    h.edit(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce(); // queued with no draft open
    draftOpen(); // a typed value previews while it waits
    await act(async () => { release(); await vi.advanceTimersByTimeAsync(0); });
    await advance(30_000);
    expect(h.save, "nothing more while the draft is open").toHaveBeenCalledOnce();
    draftClosed(); // Escape
    await advance(3_000);
    expect(h.save, "the decided pixels are written").toHaveBeenCalledTimes(2);
    await advance(30_000);
    expect(h.save).toHaveBeenCalledTimes(2);
  });

  it("leaving the page with a draft open commits it, then writes the live undo count", async () => {
    const h = await openB();
    h.edit(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce(); // saved at 1
    draftOpen(); // a typed value previews
    // The panel's pending commit bakes the draft (EffectsSettings' commitNow):
    // the engine's count moves, the React mirror has not caught up yet.
    const commit = vi.fn(async () => { h.stamp.state.undoCount = 2; });
    const unregister = registerPendingCommit(commit);
    try {
      await act(async () => { window.dispatchEvent(new Event("pagehide")); await vi.advanceTimersByTimeAsync(0); });
      expect(commit, "the draft is decided before the capture").toHaveBeenCalledOnce();
      expect(h.save, "the committed value is written at once").toHaveBeenCalledTimes(2);
      expect(commit.mock.invocationCallOrder[0]).toBeLessThan(h.save.mock.invocationCallOrder[1]);
    } finally {
      unregister();
    }
  });

  it("leaving without a draft writes as before and commits nothing", async () => {
    const h = await openB();
    const commit = vi.fn(async () => {});
    const unregister = registerPendingCommit(commit);
    try {
      h.edit(1);
      await act(async () => { window.dispatchEvent(new Event("pagehide")); await vi.advanceTimersByTimeAsync(0); });
      expect(h.save).toHaveBeenCalledOnce();
      expect(commit).not.toHaveBeenCalled();
    } finally {
      unregister();
    }
  });

  it("without a draft, one write marks the photo saved and a later close does nothing", async () => {
    const h = await openB();
    h.edit(1);
    await advance(10_000);
    expect(h.save).toHaveBeenCalledOnce();
    draftOpen();
    draftClosed();
    await advance(30_000);
    expect(h.save).toHaveBeenCalledOnce();
  });
});

describe("adding photos over an open typed draft", () => {
  const files = () => [new File(["a"], "one.png", { type: "image/png" }), new File(["b"], "two.png", { type: "image/png" })];
  /** The archive's own rule (lib/editPersistence): refuse while the canvas is undecided. */
  const archiveRule = (h: ReturnType<typeof setup>) => h.save.mockImplementation(async () => !draftState().open);

  it("a draft that stays open stops the import before the engine is replaced", async () => {
    const h = await openB();
    archiveRule(h);
    h.edit(1);
    draftOpen();
    // A pending commit that does not decide it: the field reopened its draft
    // during the await, say.
    const commit = vi.fn(async () => {});
    const unregister = registerPendingCommit(commit);
    try {
      let result!: Awaited<ReturnType<typeof h.result.current.handleAddPhotos>>;
      await act(async () => {
        const p = h.result.current.handleAddPhotos(files());
        await vi.advanceTimersByTimeAsync(5_000); // past the import's bounded wait
        result = await p;
      });
      expect(commit, "decided first, and again after the wait").toHaveBeenCalledTimes(2);
      expect(h.save).toHaveBeenCalledTimes(2);
      expect(makeWorkingCopy, "no new file reached the engine").not.toHaveBeenCalled();
      expect(result.outcomes.map((o) => o.status)).toEqual(["failed", "failed"]);
      expect(useGalleryStore.getState().documentPhotoId, "the engine still holds B").toBe("B");
    } finally {
      unregister();
    }
  });

  it("a draft the commit decides is saved, then the import goes ahead", async () => {
    const h = await openB();
    archiveRule(h);
    h.edit(1);
    draftOpen();
    const commit = vi.fn(async () => { h.stamp.state.undoCount = 2; draftClosed(); });
    const unregister = registerPendingCommit(commit);
    try {
      await act(async () => { await h.result.current.handleAddPhotos(files()); });
      expect(commit).toHaveBeenCalledOnce();
      expect(h.save).toHaveBeenCalledOnce();
      expect(await h.save.mock.results[0].value, "the outgoing save was written").toBe(true);
      expect(commit.mock.invocationCallOrder[0]).toBeLessThan(h.save.mock.invocationCallOrder[0]);
      expect(makeWorkingCopy, "the import ran").toHaveBeenCalled();
    } finally {
      unregister();
    }
  });

  it("Escape's restore still in flight: the import waits for it, then saves and goes ahead", async () => {
    const h = await openB();
    archiveRule(h);
    h.edit(1);
    previewBusy(); // Escape closed the draft; its restore is queued behind a preview
    await act(async () => {
      const p = h.result.current.handleAddPhotos(files());
      await vi.advanceTimersByTimeAsync(0);
      expect(makeWorkingCopy).not.toHaveBeenCalled();
      previewIdle(); // the restore landed
      await vi.advanceTimersByTimeAsync(0);
      await p;
    });
    expect(h.save).toHaveBeenCalledTimes(2); // refused while busy, then written
    expect(await h.save.mock.results[1].value).toBe(true);
    expect(makeWorkingCopy).toHaveBeenCalled();
  });

  it("a refusal whose preview settles before the import checks is still retried", async () => {
    const h = await openB();
    h.edit(1);
    // Escape's restore is in flight when the save captures, and it lands
    // before the save's refusal reaches the import.
    h.save.mockImplementationOnce(async () => {
      previewBusy();
      const refused = !draftState().open;
      previewIdle();
      return refused;
    });
    h.save.mockImplementation(async () => !draftState().open);
    await act(async () => { await h.result.current.handleAddPhotos(files()); });
    expect(h.save, "refused, then retried").toHaveBeenCalledTimes(2);
    expect(await h.save.mock.results[1].value, "the retry was written").toBe(true);
    expect(h.save.mock.invocationCallOrder[1]).toBeLessThan(makeWorkingCopy.mock.invocationCallOrder[0]);
  });

  it("a refusal unrelated to any draft keeps the old behavior: the import goes ahead", async () => {
    const h = await openB();
    h.edit(1);
    h.save.mockImplementation(async () => false); // e.g. the ownership guard
    await act(async () => { await h.result.current.handleAddPhotos(files()); });
    expect(h.save).toHaveBeenCalledOnce();
    expect(makeWorkingCopy).toHaveBeenCalled();
  });

  it("a draft refusal whose retry is refused for another reason still stops the import", async () => {
    const h = await openB();
    h.edit(1);
    h.save.mockImplementationOnce(async () => { previewBusy(); previewIdle(); return false; }); // the draft's
    h.save.mockImplementationOnce(async () => false); // the retry: refused, no draft involved
    let result!: Awaited<ReturnType<typeof h.result.current.handleAddPhotos>>;
    await act(async () => { result = await h.result.current.handleAddPhotos(files()); });
    expect(h.save).toHaveBeenCalledTimes(2);
    expect(makeWorkingCopy, "no new file reached the engine").not.toHaveBeenCalled();
    expect(result.outcomes.map((o) => o.status)).toEqual(["failed", "failed"]);
  });

  it("a draft that opens while the save is written is decided and saved before the import", async () => {
    const h = await openB();
    h.edit(1);
    h.save.mockImplementationOnce(async () => { draftOpen(); return true; }); // written; a keystroke lands meanwhile
    h.save.mockImplementation(async () => !draftState().open);
    const commit = vi.fn(async () => { draftClosed(); }); // the field decides it, as blur does
    const unregister = registerPendingCommit(commit);
    try {
      await act(async () => {
        const p = h.result.current.handleAddPhotos(files());
        await vi.advanceTimersByTimeAsync(5_000);
        await p;
      });
      expect(h.save, "saved again once decided").toHaveBeenCalledTimes(2);
      expect(await h.save.mock.results[1].value).toBe(true);
      expect(commit.mock.invocationCallOrder.at(-1)).toBeLessThan(h.save.mock.invocationCallOrder[1]);
      expect(h.save.mock.invocationCallOrder[1]).toBeLessThan(makeWorkingCopy.mock.invocationCallOrder[0]);
    } finally {
      unregister();
    }
  });
});
