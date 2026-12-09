// @vitest-environment jsdom
// Autosave over an open typed draft (CodeRabbit on #594, 12-09-2026).
//
// A number box previews each keystroke; only Enter or blur commits, and
// Escape puts the old value back without recording a step. The stroke gate
// holds autosave while the draft is open, but only for 15s (its failsafe), and
// the save's own wait is bounded at 20s, so a draft held longer than that is
// captured. The save must then leave the photo dirty and write again once the
// draft is decided; otherwise the archive keeps a value the user rejected.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageSession } from "./useImageSession";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";
import { setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { setSaveFailed } from "@/lib/saveStatus";
import { draftClosed, draftOpen, resetStrokeGate } from "@/lib/strokeGate";

vi.mock("@/lib/engineGate", () => ({ engineWanted: () => true, loadEngineIfWanted: async () => {} }));
vi.mock("./useEngineGate", () => ({ useEngineWanted: () => true }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({ getOriginal: async () => null, putOriginal: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({ toast: { error: vi.fn(), dismiss: vi.fn(), info: vi.fn() } }));

const photo = (id: string) => ({ id, name: id, originalKey: id, thumbnail: "" });

function setup() {
  const save = vi.fn(async () => true);
  const stamp = {
    state: { ready: true, undoCount: 0, redoCount: 0, width: 40, height: 20 },
    toolRef: { current: { undo_count: vi.fn(async () => 0) } },
    serialize: makeLoadQueue(),
    restoreFromOplog: vi.fn(async () => false),
    loadFromSaved: vi.fn(async (_saved: unknown, opts: { isCurrent: () => boolean; photoId: string }) => {
      if (!opts.isCurrent()) return false;
      setEngineDocument(opts.photoId);
      useGalleryStore.getState().bumpDocumentRevision(opts.photoId);
      return true;
    }),
  };
  const props = { stamp, prefs: { canvasArtboard: false }, effectiveUserMode: "demo", savePhotoEdit: save, loadPhotoEdit: vi.fn(async () => ({})), deletePhotoEdit: vi.fn() } as unknown as Parameters<typeof useImageSession>[0];
  const hook = renderHook(() => useImageSession(props));
  /** An edit was recorded: the engine's undo count moved. */
  const edit = (undoCount: number) => { stamp.state.undoCount = undoCount; hook.rerender(); };
  return { ...hook, save, edit };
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
  useGalleryStore.setState({ activePhotoId: "A", documentPhotoId: "A", documentRevision: 0, photos: [photo("A"), photo("B")] as never, hasBeenModified: false, layerRevision: 0 });
  useUIStore.setState({ isImageLoading: false, photoSwitchError: null });
  setEngineDocument("A");
});
afterEach(() => { resetStrokeGate(); vi.useRealTimers(); });

describe("autosave over an open typed draft", () => {
  it("a draft held past the gate's limits is written, but saved again after Escape", async () => {
    const h = await openB();
    h.edit(1); // an edit arms the debounce
    draftOpen(); // then a typed value previews, and the box stays open
    await advance(40_000); // past the 15s failsafe and the 20s save bound
    expect(h.save, "the committed edit still gets a backup").toHaveBeenCalledOnce();
    await advance(30_000);
    expect(h.save, "no re-save while the draft is still open").toHaveBeenCalledOnce();
    draftClosed(); // Escape: the old value is back, and no step is recorded
    await advance(3_000); // the quiet window after the decision
    expect(h.save, "the decided pixels replace the captured preview").toHaveBeenCalledTimes(2);
    await advance(30_000);
    expect(h.save, "the second write marked the photo saved").toHaveBeenCalledTimes(2);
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
