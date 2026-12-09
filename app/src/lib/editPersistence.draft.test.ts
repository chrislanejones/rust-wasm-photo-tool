// Autosave and an open typed number draft, at the archive (CodeRabbit on #594).
//
// A value box previews each keystroke on the photo; only Enter or blur
// commits it, and Escape puts the old value back without recording a step.
// A draft that opens while a save waits its turn in the engine queue must not
// reach the capture: the session's check runs before that wait, so the
// archive itself refuses at the capture call. These read the stored archive,
// before any replacement save, rather than counting save calls.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { deletePhotoEdit, loadPhotoEdit, savePhotoEdit } from "@/lib/editPersistence";
import { __resetEngineDocument, setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { draftClosed, draftOpen, resetStrokeGate } from "@/lib/strokeGate";

/** `capture_state()`'s little-endian frame (src/capture.rs), as in
 *  saveOwnership.test.ts: a document identified by its dimensions. */
function frame(width: number, height: number): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    parts.push(b);
  };
  const blob = (b: Uint8Array) => { u32(b.length); parts.push(b); };
  const str = (t: string) => blob(enc.encode(t));
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, width & 0xff, height & 0xff]);
  u32(0x49484353); // "IHCS"
  u32(1);
  u32(width);
  u32(height);
  blob(png);
  u32(1);
  str("Contrast"); blob(png); str("[]");
  u32(0);
  str("[]"); str("[]"); str("[]");
  u32(0); // layer_count
  u32(0); // active layer
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of parts) { out.set(b, o); o += b.length; }
  return out;
}

const PHOTO = "photo-draft";
/** The engine's document: COMMITTED is Contrast 125, DRAFT is the 160 preview. */
const COMMITTED = { w: 125, h: 10 };
const DRAFT = { w: 160, h: 10 };
let doc = COMMITTED;
const capture = vi.fn(() => frame(doc.w, doc.h));
const toolRef = { current: { capture_state: capture } as unknown as ImageHorseTool };

beforeEach(async () => {
  resetStrokeGate();
  __resetEngineDocument();
  await deletePhotoEdit(PHOTO);
  setEngineDocument(PHOTO);
  doc = COMMITTED;
  expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true); // the committed backup
  capture.mockClear();
});
afterEach(() => resetStrokeGate());

const stored = async () => (await loadPhotoEdit(PHOTO))?.canvasW;

describe("the archive refuses to capture an open typed draft", () => {
  it("a draft open at the capture: nothing captured, the committed archive stays", async () => {
    draftOpen();
    doc = DRAFT;
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(false);
    expect(capture, "no capture of the draft").not.toHaveBeenCalled();
    expect(await stored()).toBe(COMMITTED.w);
  });

  it("a draft that opens while the save waits in the engine queue never reaches the archive", async () => {
    const serialize = makeLoadQueue();
    let release: (() => void) | undefined;
    // Work already ahead of the save in the engine queue (a stroke, a load).
    void serialize(() => new Promise<void>((r) => { release = r; }));
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    // The save is queued with no draft open: the session's own check passed.
    const saving = serialize(() => savePhotoEdit(PHOTO, toolRef));
    // While it waits, a typed value previews on the canvas.
    draftOpen();
    doc = DRAFT;
    release!();
    expect(await saving).toBe(false);
    expect(capture).not.toHaveBeenCalled();
    // Read before any replacement save: still the committed Contrast 125.
    expect(await stored(), "the archive holds the committed document").toBe(COMMITTED.w);
    // Escape puts the old value back; the replacement save then writes it.
    doc = COMMITTED;
    draftClosed();
    expect(await savePhotoEdit(PHOTO, toolRef)).toBe(true);
    expect(await stored()).toBe(COMMITTED.w);
  });

  it("a draft that opens after the capture was issued queues behind it", async () => {
    // The capture is issued synchronously after the check; the field's flag
    // and preview come later, so the capture holds the committed pixels.
    const saving = savePhotoEdit(PHOTO, toolRef);
    draftOpen();
    doc = DRAFT;
    expect(await saving).toBe(true);
    expect(await stored()).toBe(COMMITTED.w);
  });
});
