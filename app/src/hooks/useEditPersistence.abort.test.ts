// @vitest-environment jsdom
// Night 10-07 PR 2 — THE LEAK (ADR-083): a timed-out backup upload is
// CANCELLED, not abandoned.
//
// The 8 s timeout used to reject without aborting. The bytes kept flowing,
// the file landed in storage, and the client never learned its id, so
// `discardFailedUpload` (which needs the id) could not collect it: 167 of 207
// stored files. These pin the two halves of the fix:
//
//   1. an upload past the timeout has its fetch's signal ABORTED;
//   2. a detached upload (a photo switch mid-save) is NOT aborted by the
//      switch, and completes in the background.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { getFunctionName } from "convex/server";
import type { RefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";

const h = vi.hoisted(() => ({
  saves: 0,
  discards: 0,
  signals: [] as AbortSignal[],
  /** How long the stub upload takes before it answers. */
  uploadMs: 0,
  /** What the rate limiter answers, first call first; allowed once empty. */
  verdicts: [] as { ok: false; reason: "interval"; retryInMs: number }[],
  /** Runs while the upload URL is being asked for. */
  onUploadUrl: () => {},
}));

vi.mock("@/lib/cloud", () => ({
  CLOUD_CONFIGURED: true,
  useCloudAuth: () => ({ isAuthenticated: true, isLoading: false }),
  useCloudClient: () => ({}),
  useCloudMutation: (ref: Parameters<typeof getFunctionName>[0]) => {
    const name = getFunctionName(ref);
    if (name.endsWith(":generateUploadUrl")) 
      return async () => {
        h.onUploadUrl();
        return "https://upload.example/u";
      };
    if (name.endsWith(":save")) return async () => void h.saves++;
    if (name.endsWith(":discardFailedUpload"))
      return async () => {
        h.discards++;
        return { deleted: true, reason: "unreferenced" };
      };
    return async () => undefined;
  },
}));

/** The local archive write; a test can hold it open. */
const localSave = vi.hoisted(() => ({ current: async () => true }));

vi.mock("@/lib/editPersistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/editPersistence")>()),
  savePhotoEdit: () => localSave.current(),
  decodeCapture: () => ({
    canvasW: 4,
    canvasH: 4,
    canvasPng: new Uint8Array([1, 2, 3, 4]),
    undoStack: [],
    redoStack: [],
    layers: [],
    activeLayerId: 0,
    annotations: [],
    shapes: [],
  }),
}));

vi.mock("@/lib/uploadBudget", () => ({
  mayUpload: () => h.verdicts.shift() ?? { ok: true },
  recordUpload: () => {},
  isUploadRetryEnabled: () => true,
}));

const { useEditPersistence } = await import("./useEditPersistence");
const { useUIStore } = await import("@/stores/useUIStore");
const { draftOpen, resetStrokeGate } = await import("@/lib/strokeGate");

/** A fetch that answers after `h.uploadMs`, or rejects the moment its signal
 *  aborts — what a browser does to a cancelled request. */
function stubFetch() {
  vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
    // No signal (master before the fix) records one that never aborts, so
    // the assertions below go red on the CONDITION, not on a crash.
    const signal = init.signal ?? new AbortController().signal;
    h.signals.push(signal);
    return new Promise((resolve, reject) => {
      const t = setTimeout(
        () => resolve({ ok: true, json: async () => ({ storageId: "kg_stored" }) }),
        h.uploadMs,
      );
      signal.addEventListener("abort", () => {
        clearTimeout(t);
        reject(new DOMException("aborted", "AbortError"));
      });
    });
  });
}

/** The save hashes the archive (crypto.subtle, real async) before it
 *  fetches, so fake time must not move until the fetch has started. Only
 *  setTimeout is faked, so setImmediate still turns the real loop. */
async function untilUploadStarts(): Promise<void> {
  // Bounded by REAL time, not a spin count: under a loaded run the digest
  // took longer than 500 turns of the loop and the test went red on its own
  // harness (Night 10-07, 1 in 15 parallel runs).
  const deadline = performance.now() + 10_000;
  while (h.signals.length === 0 && performance.now() < deadline) {
    await new Promise((r) => setImmediate(r));
  }
  expect(h.signals, "the upload started").toHaveLength(1);
}

const toolRef = { current: { capture_state: async () => "{}" } } as unknown as RefObject<ImageHorseTool | null>;

beforeEach(() => {
  h.saves = 0;
  h.discards = 0;
  h.signals = [];
  h.uploadMs = 0;
  h.verdicts = [];
  h.onUploadUrl = () => {};
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  useUIStore.setState({ onlineFeaturesEnabled: true });
  stubFetch();
});
afterEach(() => {
  resetStrokeGate();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useEditPersistence — a timed-out upload is cancelled, not abandoned", () => {
  it("an upload that exceeds the 8 s timeout is aborted", async () => {
    h.uploadMs = 30_000; // a slow link
    const { result } = renderHook(() => useEditPersistence());
    let done!: Promise<boolean>;
    act(() => {
      done = result.current.savePhotoEdit("photo-1", toolRef);
    });
    await act(async () => {
      await untilUploadStarts();
      await vi.advanceTimersByTimeAsync(8_001);
    });
    expect(h.signals, "the upload carried a signal").toHaveLength(1);
    expect(h.signals[0]!.aborted, "the timeout ABORTED the request").toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
      await done;
    });
    expect(h.saves, "no pointer for a cancelled upload").toBe(0);
  });

  it("a detached upload (switch mid-save) is not aborted, and completes", async () => {
    h.uploadMs = 5_000; // slower than the switch, inside the timeout
    const { result } = renderHook(() => useEditPersistence());
    let returned = false;
    await act(async () => {
      await result.current.savePhotoEdit("photo-1", toolRef, { detachCloudUpload: true });
      returned = true;
      await untilUploadStarts();
    });
    expect(returned, "the switch did not wait on the network").toBe(true);
    expect(h.saves, "still uploading in the background").toBe(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_001);
    });
    expect(h.signals[0]!.aborted, "the switch must not abort the upload").toBe(false);
    expect(h.saves, "the background upload committed its pointer").toBe(1);
    expect(h.discards).toBe(0);
  });

  it("an upload inside the timeout is never aborted", async () => {
    h.uploadMs = 100;
    const { result } = renderHook(() => useEditPersistence());
    await act(async () => {
      const p = result.current.savePhotoEdit("photo-1", toolRef);
      await untilUploadStarts();
      await vi.advanceTimersByTimeAsync(20_000);
      await p;
    });
    expect(h.signals[0]!.aborted).toBe(false);
    expect(h.saves).toBe(1);
  });
});

// CodeRabbit #594: the cloud leg captures the engine again after the local
// write. A typed number draft open by then is undecided: no capture, no
// upload. The flush leaves the photo unsaved (it sees the draft), and the
// save after the draft is decided uploads.
describe("useEditPersistence — an open number draft is never uploaded", () => {
  it("writes locally, then skips the cloud capture when a draft opens during the local write", async () => {
    h.uploadMs = 100;
    const capture = vi.fn(async () => "{}");
    const ref = { current: { capture_state: capture } } as unknown as RefObject<ImageHorseTool | null>;
    // The real local write refuses a draft already open, so the draft opens
    // while that write is in flight, with none open when it began.
    let finishLocal!: (ok: boolean) => void;
    const local = vi.fn(() => new Promise<boolean>((r) => { finishLocal = r; }));
    localSave.current = local;
    const { result } = renderHook(() => useEditPersistence());
    let ok = false;
    try {
      await act(async () => {
        const p = result.current.savePhotoEdit("photo-1", ref);
        await vi.waitFor(() => expect(local, "the local write began").toHaveBeenCalledOnce());
        draftOpen(); // a typed value previews while it writes
        finishLocal(true);
        ok = await p;
        await vi.advanceTimersByTimeAsync(20_000);
      });
    } finally {
      localSave.current = async () => true;
    }
    expect(ok, "the local write still happened").toBe(true);
    expect(capture, "no second capture of the draft").not.toHaveBeenCalled();
    expect(h.signals, "no upload").toHaveLength(0);
    expect(h.saves).toBe(0);
  });
});

// CodeRabbit #781: `cloudAllowed` is read when the save starts, and a save the
// interval holds back uploads up to 10 s later. The privacy policy says no copy
// is uploaded while "Everything in your browser" is on, so the switch is read
// again before anything is sent.
describe("useEditPersistence — the online switch is read again before an upload", () => {
  /** A save the interval holds back, then `during`, then the wait running out. */
  async function heldBack(during: () => void): Promise<void> {
    h.verdicts = [{ ok: false, reason: "interval", retryInMs: 9_000 }];
    const { result } = renderHook(() => useEditPersistence());
    await act(async () => {
      await result.current.savePhotoEdit("photo-1", toolRef);
    });
    expect(h.signals, "held back").toHaveLength(0);
    await act(async () => during());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_251);
    });
  }

  it("a held-back upload goes out when the switch stays as it was", async () => {
    await heldBack(() => {});
    await act(async () => {
      await untilUploadStarts();
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(h.saves).toBe(1);
  });

  it("a held-back upload is dropped when online features go off during the wait", async () => {
    const asked = vi.fn();
    h.onUploadUrl = asked;
    await heldBack(() => useUIStore.setState({ onlineFeaturesEnabled: false }));
    // The hash is real async work: give an upload that should not happen time to.
    await act(async () => {
      await new Promise((r) => setImmediate(() => setImmediate(r)));
      await crypto.subtle.digest("SHA-256", new Uint8Array(1024));
      await new Promise((r) => setImmediate(() => setImmediate(r)));
    });
    expect(asked, "no upload URL is asked for").not.toHaveBeenCalled();
    expect(h.signals, "nothing is sent").toHaveLength(0);
    expect(h.saves).toBe(0);
  });

  it("nothing is sent when online features go off while the upload URL is on its way", async () => {
    h.onUploadUrl = vi.fn(() => useUIStore.setState({ onlineFeaturesEnabled: false }));
    const { result } = renderHook(() => useEditPersistence());
    let ok = false;
    await act(async () => {
      ok = await result.current.savePhotoEdit("photo-1", toolRef);
    });
    expect(h.onUploadUrl, "it got as far as the URL").toHaveBeenCalledOnce();
    expect(ok, "the local save stands").toBe(true);
    expect(h.signals, "nothing is sent").toHaveLength(0);
    expect(h.saves).toBe(0);
  });
});
