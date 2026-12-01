// @vitest-environment jsdom
// feat/243-cost (2b), ADR-112 §2: after an op-log resume the undo steps are
// built while the editor is idle, not inside a save. The autosave that the
// resume itself triggers can run BEFORE that build finishes: it writes no
// undo and marks the photo saved. When the build finishes, the photo must
// read as unsaved again, so the next save carries the steps.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageSession } from "./useImageSession";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";
import { setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { setSaveFailed } from "@/lib/saveStatus";

vi.mock("@/lib/engineGate", () => ({ engineWanted: () => true, loadEngineIfWanted: async () => {} }));
vi.mock("./useEngineGate", () => ({ useEngineWanted: () => true }));
vi.mock("@/lib/dexie/originalsAdapter", () => ({ getOriginal: async () => null, putOriginal: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({ toast: { error: vi.fn(), dismiss: vi.fn(), info: vi.fn() } }));
vi.mock("@/lib/strokeGate", async (orig) => ({
  ...(await orig<typeof import("@/lib/strokeGate")>()),
  whenStrokeQuiet: () => Promise.resolve(),
}));

const photo = (id: string) => ({ id, name: id, originalKey: id, thumbnail: "" });

function setup(undoCount: number) {
  const save = vi.fn(async () => true);
  const stamp = {
    // A resumed photo: the op log brought its undo back.
    state: { ready: true, undoCount, redoCount: 0, width: 40, height: 20 },
    toolRef: { current: { undo_count: vi.fn(async () => undoCount) } },
    serialize: makeLoadQueue(),
    restoreFromOplog: vi.fn(async () => true),
    loadFromSaved: vi.fn(async () => true),
  };
  const props = { stamp, prefs: { canvasArtboard: false }, effectiveUserMode: "demo", savePhotoEdit: save, loadPhotoEdit: vi.fn(async () => ({})), deletePhotoEdit: vi.fn() } as unknown as Parameters<typeof useImageSession>[0];
  const hook = renderHook(() => useImageSession(props));
  const savesOf = (id: string) => save.mock.calls.filter((c) => (c as unknown[])[0] === id).length;
  return { ...hook, save, savesOf };
}

/** Open photo A the way the app does (it resumes from its op log). */
async function openA(h: ReturnType<typeof setup>) {
  await act(async () => {
    await h.result.current.handleSelectPhoto(photo("A") as never);
  });
}

const settle = async () => {
  await act(async () => {
    await vi.runAllTimersAsync();
  });
};

beforeEach(() => {
  vi.useFakeTimers();
  setSaveFailed(false);
  useGalleryStore.setState({ activePhotoId: "Z", documentPhotoId: "Z", documentRevision: 0, photos: [photo("Z"), photo("A")] as never, hasBeenModified: false, layerRevision: 0 });
  useUIStore.setState({ isImageLoading: false, photoSwitchError: null });
  useUndoHistoryStore.setState({ pending: 2, photoId: "A", finished: 0 });
  setEngineDocument("Z");
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the idle undo-history build and the autosave", () => {
  it("a save made before the build finished is followed by one that carries the steps", async () => {
    const h = setup(2);
    await openA(h);
    await settle();
    expect(h.savesOf("A"), "the resume's own autosave, before the build is done").toBe(1);
    await settle();
    expect(h.savesOf("A"), "saved and clean: nothing more until something changes").toBe(1);
    act(() => useUndoHistoryStore.getState().markFinished("A"));
    await settle();
    expect(h.savesOf("A"), "the build finished: the steps get written").toBe(2);
  });

  it("a build that finished for another photo doesn't save this one again", async () => {
    const h = setup(2);
    await openA(h);
    await settle();
    expect(h.savesOf("A")).toBe(1);
    act(() => useUndoHistoryStore.getState().markFinished("Z"));
    await settle();
    expect(h.savesOf("A")).toBe(1);
  });
});
