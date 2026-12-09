// @vitest-environment jsdom
// Escape's restore can wait behind its draft's preview (CodeRabbit on #594).
//
// Adjustments sends one preview at a time, latest wins: a preview asked for
// while one is in flight waits in `adjPendingRef` until that one returns. A
// number box's Escape asks for the restore and closes its draft at once, so
// for the length of the in-flight preview the engine is still going to show
// the draft, and the restore has not been sent. A capture issued then lands
// behind the draft preview (the port is FIFO) and stores the rejected value.
// The loop keeps the capture guard closed until it has drained. This reads
// the stored archive before any replacement save.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { useTransforms } from "./useTransforms";
import type { EngineCore } from "./useEngineCore";
import { deletePhotoEdit, loadPhotoEdit, savePhotoEdit } from "@/lib/editPersistence";
import { __resetEngineDocument, setEngineDocument } from "@/lib/engineDocument";
import { draftClosed, draftOpen, draftState, onDraftClosed, resetStrokeGate } from "@/lib/strokeGate";

/** `capture_state()`'s frame (src/capture.rs) for a document identified by
 *  its width, as in editPersistence.draft.test.ts. */
function frame(width: number): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    parts.push(b);
  };
  const blob = (b: Uint8Array) => { u32(b.length); parts.push(b); };
  const str = (t: string) => blob(enc.encode(t));
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, width & 0xff]);
  u32(0x49484353);
  u32(1);
  u32(width);
  u32(10);
  blob(png);
  u32(0);
  u32(0);
  str("[]"); str("[]"); str("[]");
  u32(0);
  u32(0);
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of parts) { out.set(b, o); o += b.length; }
  return out;
}

const PHOTO = "photo-adjust-draft";
const COMMITTED = 125; // Contrast 125, committed
const DRAFT = 160; // the typed 160, previewed

/** A FIFO engine: each call takes effect in the order it was sent, so a
 *  capture sent after a preview reads that preview's pixels. Previews answer
 *  only when the test releases them, to hold one in flight. */
function fifoEngine() {
  let pixels = COMMITTED;
  const answers: { ok: () => void; fail: (e: Error) => void }[] = [];
  let dropped = 0;
  let cancelFails = 0;
  let committed = COMMITTED;
  const sends: number[] = [];
  const tool = {
    tonal_preview_begin: async () => true,
    tonal_preview_active: async () => true,
    tonal_preview_cancel: async () => {
      if (cancelFails > 0) { cancelFails -= 1; throw new Error("cancel failed"); }
      pixels = committed;
      return true;
    },
    adjust_commit: async (_brightness: number, contrast: number) => { pixels = contrast; committed = contrast; return true; },
    adjust_preview_set: (_brightness: number, contrast: number) => {
      sends.push(contrast);
      if (dropped > 0) {
        // Expired before the worker ran it: rejected, pixels untouched.
        dropped -= 1;
        return Promise.reject(new Error("expired in the queue"));
      }
      pixels = contrast === 100 ? committed : contrast; // takes effect in send order
      return new Promise<boolean>((ok, fail) => answers.push({ ok: () => ok(true), fail }));
    },
    capture_state: () => frame(pixels),
  };
  const settle = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };
  const answerNext = async () => { answers.shift()?.ok(); await settle(); };
  /** The call times out on the client while the worker still ran it: the
   *  pixels changed, the promise rejects. */
  const rejectNext = async () => { answers.shift()?.fail(new Error("worker timeout")); await settle(); };
  /** The next `n` sends expire before the worker runs them. */
  const dropNext = (n: number) => { dropped = n; };
  const failCancel = (n: number) => { cancelFails = n; };
  return {
    tool: tool as unknown as ImageHorseTool, answerNext, rejectNext, dropNext, failCancel,
    pending: () => answers.length, sends, pixels: () => pixels,
  };
}

/** Adjustment values with only Contrast set; 100 stands for "back to the committed photo". */
const values = (contrast: number) => ({ brightness: 0, contrast, saturation: 100, shadows: 0, highlights: 0, sharpen: 0, blur: 0 });

beforeEach(async () => {
  resetStrokeGate();
  __resetEngineDocument();
  await deletePhotoEdit(PHOTO);
  setEngineDocument(PHOTO);
});
afterEach(() => resetStrokeGate());

describe("Escape's restore queued behind the draft preview", () => {
  it("no capture until the restore has landed; the archive keeps the committed photo", async () => {
    const eng = fifoEngine();
    const toolRef = { current: eng.tool };
    const core = { toolRef, sourcePosRef: { current: null }, syncState: vi.fn(), flushToCanvas: vi.fn(), broadcastAnnotationsChanged: vi.fn() } as unknown as EngineCore;
    const { result } = renderHook(() => useTransforms(core));
    const { adjust } = result.current;
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true); // committed backup
    const stored = async () => (await loadPhotoEdit(PHOTO))?.canvasW;
    expect(await stored()).toBe(COMMITTED);
    await act(async () => { await adjust.begin(); });

    // The field: flag first, then the preview (ScrubNumberField.holdDraft).
    draftOpen();
    adjust.preview(values(DRAFT));
    await act(async () => { await Promise.resolve(); });
    expect(eng.pending(), "the draft preview is in flight").toBe(1);

    // Escape: the restore is asked for (it waits behind the draft preview),
    // and the field closes its draft at once.
    const settled = vi.fn();
    const off = onDraftClosed(settled);
    adjust.preview(values(100));
    draftClosed();
    // A save that reaches its capture now must not store the draft.
    await savePhotoEdit(PHOTO, toolRef);
    expect(await stored(), "read before any replacement save: not the 160 draft").toBe(COMMITTED);
    expect(draftState().open, "the restore has not been sent yet").toBe(true);
    expect(settled).not.toHaveBeenCalled();

    // The draft preview answers; the loop sends the restore; it answers.
    await act(async () => { await eng.answerNext(); });
    expect(draftState().open, "the restore is in flight").toBe(true);
    await act(async () => { await eng.answerNext(); });
    expect(draftState().open, "drained").toBe(false);
    expect(settled, "the session hears it and saves").toHaveBeenCalledOnce();
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect(await stored()).toBe(COMMITTED);
    off();
  });

  it("a rejected draft preview still sends the queued restore before reporting settled", async () => {
    const eng = fifoEngine();
    const toolRef = { current: eng.tool };
    const core = { toolRef, sourcePosRef: { current: null }, syncState: vi.fn(), flushToCanvas: vi.fn(), broadcastAnnotationsChanged: vi.fn() } as unknown as EngineCore;
    const { result } = renderHook(() => useTransforms(core));
    const { adjust } = result.current;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    const stored = async () => (await loadPhotoEdit(PHOTO))?.canvasW;
    await act(async () => { await adjust.begin(); });

    draftOpen();
    adjust.preview(values(DRAFT));
    await act(async () => { await Promise.resolve(); });
    const settled = vi.fn();
    const off = onDraftClosed(settled);
    adjust.preview(values(100)); // Escape's restore, queued
    draftClosed();

    // The draft preview rejects; the draft pixels are on the canvas.
    await act(async () => { await eng.rejectNext(); });
    expect(eng.pending(), "the restore was sent, not dropped").toBe(1);
    expect(draftState().open, "not settled while the restore is in flight").toBe(true);
    expect(settled).not.toHaveBeenCalled();
    await savePhotoEdit(PHOTO, toolRef);
    expect(await stored(), "no capture of the draft").toBe(COMMITTED);

    await act(async () => { await eng.answerNext(); });
    expect(draftState().open).toBe(false);
    expect(settled).toHaveBeenCalledOnce();
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect(await stored()).toBe(COMMITTED);
    expect(warn).toHaveBeenCalled();
    off();
    warn.mockRestore();
  });

  it("a restore that never ran keeps the canvas undecided until it lands or the panel cancels", async () => {
    const eng = fifoEngine();
    const toolRef = { current: eng.tool };
    const core = { toolRef, sourcePosRef: { current: null }, syncState: vi.fn(), flushToCanvas: vi.fn(), broadcastAnnotationsChanged: vi.fn() } as unknown as EngineCore;
    const { result } = renderHook(() => useTransforms(core));
    const { adjust } = result.current;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    const stored = async () => (await loadPhotoEdit(PHOTO))?.canvasW;
    await act(async () => { await adjust.begin(); });

    draftOpen();
    adjust.preview(values(DRAFT));
    await act(async () => { await Promise.resolve(); });
    const settled = vi.fn();
    const off = onDraftClosed(settled);
    eng.dropNext(2); // the restore, and its one retry, expire unrun
    adjust.preview(values(100)); // Escape's restore, queued
    draftClosed();
    await act(async () => { await eng.answerNext(); }); // the draft preview lands; the restore fails twice
    await act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
    expect(eng.pending()).toBe(0);
    expect(draftState().open, "the draft pixels are still on the canvas").toBe(true);
    expect(settled).not.toHaveBeenCalled();
    await savePhotoEdit(PHOTO, toolRef);
    expect(await stored(), "no capture of the draft").toBe(COMMITTED);

    // The panel cancels (it closes, or a later decision): committed pixels are back.
    await act(async () => { await adjust.cancel(); });
    expect(draftState().open).toBe(false);
    expect(settled).toHaveBeenCalledOnce();
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect(await stored()).toBe(COMMITTED);
    expect(warn).toHaveBeenCalledTimes(2);
    off();
    warn.mockRestore();
  });

  it("a restore that fails once is sent again and settles when it lands", async () => {
    const eng = fifoEngine();
    const toolRef = { current: eng.tool };
    const core = { toolRef, sourcePosRef: { current: null }, syncState: vi.fn(), flushToCanvas: vi.fn(), broadcastAnnotationsChanged: vi.fn() } as unknown as EngineCore;
    const { result } = renderHook(() => useTransforms(core));
    const { adjust } = result.current;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await act(async () => { await adjust.begin(); });
    draftOpen();
    adjust.preview(values(DRAFT));
    await act(async () => { await Promise.resolve(); });
    eng.dropNext(1);
    adjust.preview(values(100));
    draftClosed();
    await act(async () => { await eng.answerNext(); });
    await act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
    expect(eng.pending(), "the restore was sent again").toBe(1);
    expect(draftState().open).toBe(true);
    await act(async () => { await eng.answerNext(); });
    expect(draftState().open, "landed: settled").toBe(false);
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect((await loadPhotoEdit(PHOTO))?.canvasW).toBe(COMMITTED);
    warn.mockRestore();
  });

  function setup() {
    const eng = fifoEngine();
    const toolRef = { current: eng.tool };
    const core = { toolRef, sourcePosRef: { current: null }, syncState: vi.fn(), flushToCanvas: vi.fn(), broadcastAnnotationsChanged: vi.fn() } as unknown as EngineCore;
    const { result } = renderHook(() => useTransforms(core));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const flush = () => act(async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); });
    return { eng, toolRef, adjust: result.current.adjust, warn, flush };
  }

  it("a preview that fails after a newer commit is not sent again over the committed pixels", async () => {
    const { eng, toolRef, adjust, warn, flush } = setup();
    await act(async () => { await adjust.begin(); });
    adjust.preview(values(120)); // in flight
    await flush();
    adjust.preview(values(DRAFT)); // waits behind it
    await act(async () => { await adjust.commit(values(DRAFT)); }); // slider released: drops the queued 160
    expect(eng.pixels()).toBe(DRAFT);
    await act(async () => { await eng.rejectNext(); }); // the old 120 now rejects
    await flush();
    expect(eng.sends, "120 is not retried after the commit").toEqual([120]);
    expect(eng.pixels(), "the committed pixels stay").toBe(DRAFT);
    expect(draftState().open).toBe(false);
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect((await loadPhotoEdit(PHOTO))?.canvasW).toBe(DRAFT);
    warn.mockRestore();
  });

  it("a failed cancel keeps the hold; a cancel that runs releases it", async () => {
    const { eng, toolRef, adjust, warn, flush } = setup();
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    await act(async () => { await adjust.begin(); });
    draftOpen();
    adjust.preview(values(DRAFT));
    await flush();
    eng.dropNext(2);
    adjust.preview(values(100)); // Escape's restore, which never runs
    draftClosed();
    await act(async () => { await eng.answerNext(); });
    await flush();
    expect(draftState().open, "held: the draft pixels are on the canvas").toBe(true);

    eng.failCancel(2); // the cancel and its one retry reject
    await act(async () => { await adjust.cancel(); });
    expect(draftState().open, "still unknown: still held").toBe(true);
    await savePhotoEdit(PHOTO, toolRef);
    expect((await loadPhotoEdit(PHOTO))?.canvasW, "no capture of the draft").toBe(COMMITTED);

    await act(async () => { await adjust.cancel(); }); // this one runs
    expect(draftState().open).toBe(false);
    expect(eng.pixels()).toBe(COMMITTED);
    warn.mockRestore();
  });

  it("each request gets its own retry: a restore after a retried preview is still retried", async () => {
    const { eng, adjust, warn, flush } = setup();
    await act(async () => { await adjust.begin(); });
    draftOpen();
    adjust.preview(values(DRAFT));
    await flush();
    await act(async () => { await eng.rejectNext(); }); // the draft preview fails...
    await flush();
    expect(eng.sends, "...and is sent again").toEqual([DRAFT, DRAFT]);
    adjust.preview(values(100)); // Escape's restore, queued behind the retry
    draftClosed();
    eng.dropNext(1); // the restore's first send expires unrun
    await act(async () => { await eng.answerNext(); }); // the retried draft lands
    await flush();
    expect(eng.sends, "the restore failed once and was sent again").toEqual([DRAFT, DRAFT, 100, 100]);
    expect(draftState().open).toBe(true);
    await act(async () => { await eng.answerNext(); });
    expect(draftState().open, "the restore landed").toBe(false);
    expect(eng.pixels()).toBe(COMMITTED);
    warn.mockRestore();
  });
});
