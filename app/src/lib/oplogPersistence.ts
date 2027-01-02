// Op-log persistence — the night-project write/restore path (ADR-006:
// truth = original + op log; the working copy becomes a disposable cache).
//
// WRITE: `onOplogFlush(tool)` is called from flushToCanvas (same spot as the
// diagnostics probes). New ops go to disk at once, without a PNG
// (`saveOpsNow`), so a reload can't lose them. The full save debounces ~2s
// after the last change (or runs at once for ≥25 unpersisted ops) and commits ONE readwrite
// transaction covering opLogs + keyframes + the photos-row manifest. All
// encoding (op frames out of the engine, keyframe RGBA → PNG blob) happens
// BEFORE the transaction opens — IndexedDB auto-commit rule.
//
// Append vs rewrite: appending a delta onto already-persisted chunks is only
// sound when the engine's LIVE log is provably the same log those chunks
// describe. That proof is the BINDING below — established by a successful
// restore or a completed save, held against the engine object itself, and
// voided the moment the document is reset (every load path builds a fresh
// `ImageHorseTool`). Bound + same `oplog_generation()` (which bumps only when
// an append drops a redo tail) + a log that has not shrunk ⇒ append the delta.
// ANY doubt ⇒ rewrite the photo's chunks + keyframes from scratch inside the
// same transaction. Generation alone is NOT an identity — a fresh log always
// starts at generation 0, so trusting the on-disk manifest would let a new
// log's ops splice onto a previous session's chunks (wrong base, mixed
// histories). Rewriting is the only safe answer when unbound.
//
// RESTORE: `restoreOplog(tool, photoId)` loads manifest + chunks + the base
// keyframe, validates counts/versions, and hands everything to the engine's
// `oplog_restore` (which replays, rebuilds interior keyframes, seeks the
// persisted cursor, and swaps the document in). Returns "none" when there is
// nothing to restore (flag off / no manifest) and "failed" on any validation
// or decode problem — callers keep the existing working-copy path as the
// fallback for BOTH (this module never throws into the load path).
//
// Kill switch: build-time USE_OPLOG_PERSISTENCE (flags.ts, ON since the
// 2026-07-17 flip) with `ih_oplog_persist = "0"` as the per-profile disable —
// same pattern as ih_tiles_flush / ih_oplog_undo. Off = this module is
// completely inert and the existing persistence carries everything.

import {
  db,
  getOpLogChunks,
  latestKeyframeAtOrBefore,
  type KeyframeRecord,
  type OpLogChunkRecord,
  type PhotoOplogManifest,
} from "@/lib/dexie/db";
import { USE_OPLOG_PERSISTENCE } from "@/lib/dexie/flags";
import { engineDocumentLoads, engineHolds, getEngineDocument } from "@/lib/engineDocument";
import { ensureEngineFontsForRestore } from "@/lib/engineFonts";
import { logDiagnostic } from "@/lib/diagnosticsLog";
import { whenStrokeIdle, whenStrokeQuiet } from "@/lib/strokeGate";

const BRANCH = "main";
const DEBOUNCE_MS = 2000;
const OPS_PER_FORCED_SAVE = 25;
/** A base keyframe stored as the engine's own RGBA bytes, not yet as a PNG. */
const RAW_RGBA = "application/x-rgba";

// ── Engine surface (feature-detected; absent on the default wasm build) ─────

export interface OplogPersistWasm {
  oplog_active(): boolean;
  oplog_is_broken(): boolean;
  oplog_op_count(): number;
  oplog_cursor(): number;
  /** Undo depth — the coverage check in `isLogTrustworthy` compares it to the
   *  cursor, because an unrecorded edit grows undo without growing the log. */
  undo_count(): number;
  /** Moves on every history change, recorded or not. O(1), per-flush safe. */
  oplog_edit_revision?(): number;
  /** Full document compare, so per save only. See `readCoverage`. */
  oplog_coverage?(): number;
  /** The runtime face this log's Smart strokes would replay without, or "".
   *  Absent from an older wasm. See `restoreOplog`. */
  oplog_smart_stroke_missing_face?(baseAnnotations: Uint8Array, frames: Uint8Array): string;
  oplog_generation(): number;
  oplog_encoded_ops(from: number, to: number): Uint8Array;
  oplog_mem_keyframe_ops(): Uint32Array;
  oplog_keyframe_pixels_rgba(atOp: number): Uint8Array;
  oplog_keyframe_annotations(atOp: number): Uint8Array;
  oplog_keyframe_width(atOp: number): number;
  oplog_keyframe_height(atOp: number): number;
  oplog_restore(
    baseRgba: Uint8Array,
    baseW: number,
    baseH: number,
    baseAnnotations: Uint8Array,
    frames: Uint8Array,
    cursor: number,
  ): boolean;
  /** Engine-codec PNG surface (preferred): byte-exact encode/decode inside
   *  the wasm, no browser canvas involved. Optional so older tiles builds
   *  and test fakes without it fall back to the RGBA + JS-codec path. */
  oplog_keyframe_png?(atOp: number): Uint8Array;
  oplog_restore_png?(
    basePng: Uint8Array,
    baseAnnotations: Uint8Array,
    frames: Uint8Array,
    cursor: number,
  ): boolean;
  /** CONTENT-layer count — the op log models a single-PIXEL-layer document, so
   *  >1 means the persisted log cannot describe what the user is looking at.
   *  The Canvas (the artboard fill) is document metadata and does NOT count
   *  (ADR-016): a default Canvas + Photo document answers 1.
   *
   *  Optional: test fakes and older builds without it fall back to
   *  `layer_count()`, and then to 1. */
  content_layer_count?(): number;
  /** TOTAL layers, Canvas included. Only the fallback for engines built before
   *  `content_layer_count` existed — do NOT gate the log on this: on a default
   *  document it reads 2 (Canvas + Photo), which is what kept op-log undo and
   *  persistence dark for every user on defaults. */
  layer_count?(): number;
}

function hasPersistExports(t: object): t is OplogPersistWasm {
  return typeof (t as Partial<OplogPersistWasm>).oplog_encoded_ops === "function";
}

/** Whether the engine's log still describes the document the user has.
 *
 *  False in exactly the two cases the engine can no longer reconcile:
 *  `oplog_is_broken()` (an unrecorded edit — clone stamp, filter, mask —
 *  desynced the log; snapshot undo has taken over) and a document with more
 *  than one CONTENT layer (out of op-log scope; `oplog_record` drops or breaks
 *  the log). In both, ANY log already on disk for this photo is now a faithful
 *  description of a document that no longer exists — persisting more of it,
 *  or restoring from it, silently hands the user back an older document.
 *  Note this is deliberately NOT `oplog_active()`: that is also false when
 *  there is simply no log yet (a freshly-loaded photo), which is harmless.
 *
 *  The count is CONTENT layers, not total layers (ADR-016). The artboard fill
 *  is metadata the log carries, not content it records, so a default
 *  Canvas + Photo document is ONE pixel layer and is trustworthy. Reading
 *  `layer_count()` here — which answers 2 on that document — is precisely what
 *  made this return false for every user on defaults, leaving op-log
 *  persistence dark no matter how the flags were set. */
// ADR-024 — the v8.2 finding, finally resolved. This has TWO callers with
// opposite constraints: `onOplogFlush` (per-frame, from `flushToCanvas`) and
// `saveOplogInner` (already async). It could not be made async for one without
// the other, which is why it sat in the hot bucket across three scoping passes.
// Both now await it; the flush caller absorbs the cost by being fire-and-forget
// itself, so the blit is still not ordered against this.
//
// The `typeof … === "function"` tests are feature detection on the METHOD and
// stay synchronous — it is the CALL that is awaited. `await` goes on each
// branch of the ternary, not around it, or the audit reads two un-awaited calls
// and the gate does not move.
export async function isLogTrustworthy(tool: OplogPersistWasm): Promise<boolean> {
  if (await tool.oplog_is_broken()) return false;
  const layers =
    typeof tool.content_layer_count === "function"
      ? await tool.content_layer_count()
      : typeof tool.layer_count === "function"
        ? await tool.layer_count()
        : 1;
  if (layers > 1) return false;
  // ── THE COVERAGE CHECK (v8.36) — the "unrecorded edit" half, implemented ──
  //
  // The invalidation reason has said "unrecorded edit or multi-layer" since
  // this file existed, and until v8.36 only the multi-layer half was ever
  // tested. The engine's `oplog_broken` flag — which the header above leaned
  // on — is set by exactly two events (`lib.rs`: a snapshot-restore undo, and
  // a layer-structure change with a non-empty log). Committing the unrecorded
  // edit itself sets NOTHING: `end_stroke` pushes a history snapshot and never
  // touches the log. So a clone stamp / emoji / Magic Eraser on a single-layer
  // photo left the log "trustworthy", persisted, and preferred at restore —
  // which replayed the document WITHOUT those edits. Measured on v8.35, both
  // engine modes: paint (undo 1, ops 1) + stamp (undo 2, ops 1) → refresh →
  // the stamp gone. Deterministic, any timing — Chris's "refresh deletes all
  // of those".
  //
  // The fix counts instead of enumerating: every committed edit grows the
  // undo stack, but only RECORDED edits advance the log's cursor, so
  // `undo_count > cursor` is arithmetic proof an unrecorded edit exists. The
  // invalidation this triggers is session-sticky (the `invalidated` set), so
  // one detection retires the log and resume uses the working-copy archive —
  // which the v8.35 fast lane keeps fresh for exactly these documents. The
  // two fixes compose.
  //
  // This is only the cheap per-flush signal. It can miss an edit: multi-op
  // gestures and the history cap both leave undo depth below the cursor, and
  // an unrecorded edit fits in that gap. `readCoverage` is the proof, and it
  // runs at save time.
  if (typeof tool.undo_count === "function") {
    const undo = await tool.undo_count();
    const cursor = await tool.oplog_cursor();
    if (undo > cursor) return false;
  }
  return true;
}

/** Build-time flag, with the DevTools key as a per-profile KILL switch.
 *  Default ON since the 2026-07-17 flip; `ih_oplog_persist = "0"` disables
 *  for one profile (ADR-017's pre-mortem requires this to stay available
 *  until the codec has real production mileage). `"1"` still force-enables
 *  when the build flag is off — the old dogfood semantics. */
export function isOplogPersistenceEnabled(): boolean {
  try {
    if (typeof window !== "undefined") {
      const v = window.localStorage.getItem("ih_oplog_persist");
      if (v === "0") return false;
      if (v === "1") return true;
    }
  } catch {
    // localStorage unavailable — fall through to the build flag.
  }
  return USE_OPLOG_PERSISTENCE;
}

// ── Injectable image codecs (OffscreenCanvas by default; tests inject) ──────

export type RgbaToBlob = (rgba: Uint8Array, w: number, h: number) => Promise<Blob>;
export type BlobToRgba = (blob: Blob, w: number, h: number) => Promise<Uint8Array>;

async function defaultRgbaToBlob(rgba: Uint8Array, w: number, h: number): Promise<Blob> {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context unavailable");
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
  // PNG only: keyframes must round-trip LOSSLESSLY (hash parity).
  return canvas.convertToBlob({ type: "image/png" });
}

async function defaultBlobToRgba(blob: Blob, w: number, h: number): Promise<Uint8Array> {
  // Fallback path only (engine-PNG surface absent). The options matter:
  // without them Chrome may color-convert and premultiply on decode, which
  // is NOT byte-faithful — the exact corruption the 2026-07-11 real-gallery
  // check caught on a restored base keyframe.
  const bitmap = await createImageBitmap(blob, {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  try {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d context unavailable");
    ctx.drawImage(bitmap, 0, 0);
    return new Uint8Array(ctx.getImageData(0, 0, w, h).data.buffer);
  } finally {
    bitmap.close();
  }
}

let rgbaToBlob: RgbaToBlob = defaultRgbaToBlob;
let blobToRgba: BlobToRgba = defaultBlobToRgba;

/** Test seam: swap the image codecs (vitest has no OffscreenCanvas). */
export function setOplogCodecs(codecs: { rgbaToBlob?: RgbaToBlob; blobToRgba?: BlobToRgba }): void {
  if (codecs.rgbaToBlob) rgbaToBlob = codecs.rgbaToBlob;
  if (codecs.blobToRgba) blobToRgba = codecs.blobToRgba;
}

// ── Write path ───────────────────────────────────────────────────────────────

/** Engine identity, without holding the engine. A discarded `ImageHorseTool`
 *  must stay collectable (wasm-bindgen frees its wasm document on GC), so the
 *  binding stores a token, not the object: the WeakMap tags each tool the
 *  first time it is seen and forgets it with the tool. */
const toolTokens = new WeakMap<object, number>();
let nextToolToken = 1;

function toolToken(tool: object): number {
  let token = toolTokens.get(tool);
  if (token === undefined) {
    token = nextToolToken++;
    toolTokens.set(tool, token);
  }
  return token;
}

/** "The log the engine `tool` is holding RIGHT NOW is the one persisted under
 *  `photoId`, at these counts." The only thing that licenses an append instead
 *  of a rewrite. Every document reset constructs a new `ImageHorseTool`
 *  (useCloneStamp's load paths), so the token comparison voids the binding
 *  automatically — no call site has to remember to invalidate it. */
interface Binding {
  toolToken: number;
  photoId: string;
  opCount: number;
  chunkCount: number;
  generation: number;
  cursor: number;
  /** The edit revision the engine last proved this log covers.
   *  `UNVERIFIED` makes the next flush check again; `null` means the engine
   *  has no coverage exports. */
  verifiedRevision: number | null;
}

/** Never equal to a real `oplog_edit_revision`, which is unsigned. */
const UNVERIFIED = -1;

let activePhotoId: string | null = null;
let bound: Binding | null = null;
/** A save on its way, from the flush that scheduled it until it starts. It waits
 *  twice: on `timer` (the debounce), then, with `timer` null, for the pen to go
 *  quiet and for its turn in the document queue. A switch has to reach it in
 *  every one of those, so the whole wait is tracked here. Clearing or replacing
 *  this slot is what cancels it. */
interface PendingSave {
  tool: object;
  photoId: string;
  timer: ReturnType<typeof setTimeout> | null;
}
let pendingSave: PendingSave | null = null;

function cancelPendingSave(): PendingSave | null {
  const job = pendingSave;
  if (job?.timer != null) clearTimeout(job.timer);
  pendingSave = null;
  return job;
}

type SaveQueue = <T>(run: () => Promise<T>) => Promise<T>;
const noQueue: SaveQueue = (run) => run();
let saveQueue: SaveQueue = noQueue;

/** The document queue (hooks/engineLoadQueue). A deferred save takes its turn
 *  there like an archive save, so it can't read a load in progress. */
export function setOplogSaveQueue(queue: SaveQueue): void {
  saveQueue = queue;
}

/** The save currently running, or the tail of the queue behind it. A save that
 *  arrives while another is running CHAINS onto this instead of being dropped.
 *
 *  This used to be `let saving = false` plus an early `return` in
 *  `saveOplogNow`, which was a silent no-op with no retry and no signal to the
 *  caller — #21, and data loss rather than a leak: `restoreFromOplog` runs
 *  first in `useImageSession` and a "restored" result short-circuits the
 *  working-copy path, so a dropped tail hands the user a valid, internally
 *  consistent, OLDER document on resume.
 *
 *  A promise chain rather than a `pendingRerun` boolean, deliberately: with a
 *  flag, a caller that awaits `saveOplogNow` still gets control back before the
 *  rerun has written anything, so `flushPendingOplogSave` would resolve with
 *  the tail still in memory — and its whole job is to be awaited before a photo
 *  switch. Chaining makes the await mean what the call site already assumes.
 *
 *  NOT collapsed into a single "one queued save is enough" slot: consecutive
 *  calls can carry DIFFERENT photoIds (a flush-on-switch immediately followed
 *  by the new photo's first save), and collapsing those would drop one — the
 *  exact bug being fixed, in a new place. Volume is bounded by the debounce and
 *  the handful of flush call sites, not by op count. */
let inFlight: Promise<void> | null = null;
/** Photos whose persisted log this session has already marked stale — keeps
 *  the invalidation to one manifest read + one write per photo, per session. */
const invalidated = new Set<string>();
/** Per-photo count of invalidation SIGNALS, bumped synchronously on every
 *  call to `invalidatePersistedLog` — including ones the `invalidated` set
 *  deduplicates away, because the signal is what matters here, not the DB
 *  round-trip.
 *
 *  This exists for exactly one reader: a save that is already past its
 *  fire-time trustworthiness check. That check and the transaction it
 *  licenses are separated by the whole encode span — port round-trips for
 *  ops and keyframes, a PNG encode — and an unrecorded edit committing
 *  inside that span invalidates the log AFTER the save judged it clean.
 *  Without this counter the save's transaction then lands LAST, overwrites
 *  the stale mark with `stale: false`, and deletes the photo from
 *  `invalidated` — which is precisely the measured F6 loss: manifest clean
 *  at refresh, restore replays a log missing the stamp, archive ignored.
 *  (Membership in `invalidated` alone can't be the check: a photo validly
 *  re-enters health — fresh log after a reload — and a save must then be
 *  able to clear it. Only signals newer than THIS save's check disqualify
 *  THIS save.) */
const invalidationEpochs = new Map<string, number>();

/** The binding, IFF it still describes this engine + this photo. */
function boundTo(tool: object, photoId: string): Binding | null {
  if (!bound || bound.photoId !== photoId) return null;
  return bound.toolToken === toolToken(tool) ? bound : null;
}

/** Everything that moves when the log or the document changes, as one value. */
async function readLogState(tool: OplogPersistWasm): Promise<string> {
  const revision = await readRevision(tool);
  const len = await tool.oplog_op_count();
  const gen = await tool.oplog_generation();
  const cursor = await tool.oplog_cursor();
  return `${revision}:${len}:${gen}:${cursor}`;
}

async function readRevision(tool: OplogPersistWasm): Promise<number | null> {
  return typeof tool.oplog_edit_revision === "function" ? await tool.oplog_edit_revision() : null;
}

/** Ask the engine whether the log describes the live document.
 *
 *  The revision is read FIRST: an edit landing between the two calls leaves
 *  the binding behind the engine, so the next flush checks again.
 *
 *  An open edit (a stroke, a text editor) can't be judged yet. The save still
 *  goes ahead, because refusing it would keep older recorded edits off disk,
 *  and `UNVERIFIED` makes the flush that closes the edit check again. */
async function readCoverage(
  tool: OplogPersistWasm,
): Promise<{ missingEdit: boolean; verifiedRevision: number | null }> {
  if (typeof tool.oplog_coverage !== "function") {
    return { missingEdit: false, verifiedRevision: null };
  }
  const revision = await readRevision(tool);
  const coverage = await tool.oplog_coverage();
  return {
    missingEdit: coverage === 0,
    verifiedRevision: coverage === 1 ? revision : UNVERIFIED,
  };
}

/** The engine's log no longer describes this photo's document (broken, or the
 *  document went multi-layer). Mark the persisted log stale so `restoreOplog`
 *  skips it and the working-copy/archive path — which IS current — carries the
 *  resume. Non-destructive on purpose: the chunks and keyframes are left in
 *  place (reversible, inspectable) and are reclaimed by the next healthy save
 *  or by `deletePhoto`'s cascade. */
async function invalidatePersistedLog(photoId: string, reason: string): Promise<void> {
  // Signal FIRST, synchronously, before the dedup check: an in-flight save
  // compares epochs to decide whether it may commit, and a signal that only
  // registered when it happened to be the first one would let every later
  // one race that save unseen.
  invalidationEpochs.set(photoId, (invalidationEpochs.get(photoId) ?? 0) + 1);
  if (invalidated.has(photoId)) return;
  invalidated.add(photoId); // claim first: at most one DB round-trip per photo
  if (bound?.photoId === photoId) bound = null;
  try {
    const m = await db.oplogManifests.get(photoId);
    if (!m || m.stale) return;
    await db.oplogManifests.put({ ...m, stale: true, updatedAt: Date.now() });
    console.warn(
      `[oplog-persist] log no longer describes photo ${photoId} (${reason}) — persisted log marked stale; resume falls back to the working copy`,
    );
  } catch (e) {
    invalidated.delete(photoId); // let a later flush retry the marking
    console.warn("[oplog-persist] could not mark the persisted log stale", e);
  }
}

/** The photo the current engine document belongs to. `null` disables the
 *  write path (e.g. a scratch canvas that isn't in the gallery yet). */
export function setActiveOplogPhoto(photoId: string | null): void {
  if (photoId !== activePhotoId) cancelPendingSave();
  activePhotoId = photoId;
}

/** The tab is being hidden, closed or reloaded: save the log now. A page that
 *  is only hidden finishes this; a closing one may not, which is why new ops
 *  don't wait for it (`saveOpsNow`). Takes its turn in the document queue. */
export async function saveOplogOnLeave(tool: object): Promise<void> {
  await saveQueue(() => flushPendingOplogSave(tool));
}

/** Land the outgoing photo's save right now, and wait out one already running.
 *  Call before switching photos, while the engine still holds the outgoing
 *  document. Runs inside the document queue, so it saves directly: queueing here
 *  would wait on itself.
 *
 *  ASKS THE ENGINE, not only `pendingSave` (12-31-2026). `onOplogFlush` arms
 *  that slot after about nine round trips to the engine, and a switch right
 *  after an edit gets here first: the slot was empty, nothing was saved, and the
 *  photo's OLDER log on disk stayed good. Restore prefers the log to the
 *  working copy, so coming back showed the photo without its last edit. */
export async function flushPendingOplogSave(tool: object): Promise<void> {
  if (!hasPersistExports(tool)) return;
  const job = cancelPendingSave();
  try {
    if (job?.tool === tool) {
      await saveOplogNow(tool, job.photoId);
      return;
    }
    await inFlight; // a save that just landed moves the binding read below
    const photoId = getEngineDocument();
    if (!photoId || !isOplogPersistenceEnabled()) return;
    if ((await unsavedLogOps(tool, photoId)) !== null) await saveOplogNow(tool, photoId);
  } catch (e) {
    console.warn("[oplog-persist] flush-on-switch failed", e);
    bound = null; // unknown disk state ⇒ the next save rewrites
  }
}

/** Does the engine's log hold something the one on disk doesn't? The ops not
 *  on disk yet, or null when there is nothing to save. Retires the log on disk
 *  when it no longer describes the document. */
async function unsavedLogOps(tool: OplogPersistWasm, photoId: string): Promise<number | null> {
  // The log stopped describing the document ⇒ never write it, and retire
  // whatever is already on disk (it describes a document the user no longer
  // has). Checked BEFORE oplog_active(), which is false in this case too.
  // A pending save is canceled too — it was scheduled when the log was healthy
  // and would only fire to be turned away (the epoch gate in `saveOplogInner`
  // refuses it regardless; this just cancels the pointless wakeup). It is always
  // this photo's: `setActiveOplogPhoto` cancels it on every photo switch.
  if (!(await isLogTrustworthy(tool))) {
    cancelPendingSave();
    await invalidatePersistedLog(photoId, "unrecorded edit or multi-layer");
    return null;
  }
  // ADR-024 — a TRUTHY TRAP, and one of the 36 sites no gate could see before
  // v8.21. Un-awaited, the Promise is truthy, `!` makes it false, and this
  // early return stops firing: every flush would fall through to schedule a
  // save for a document with no log at all.
  if (!(await tool.oplog_active())) return null; // no log yet — nothing to save
  // A live log with ZERO ops is never persisted: it has nothing the working
  // copy doesn't already carry, and its lazily-captured base may predate
  // unlogged setup edits (the 2026-07-14 A/B: a default import's base was the
  // PRE-artboard photo — persisting and then "successfully" restoring it
  // destroyed the Canvas and shrank the document). And if a log for this
  // photo is already on disk, an empty live log means the engine is not
  // holding the document that log describes — retire it (stale flag only,
  // rows kept; reversible) so the working copy carries the resume.
  // ⚠️ `oplog_op_count()` was read TWICE here — once for this guard and again
  // for `len` two lines down. Synchronously that was merely wasteful; awaited,
  // the two reads can straddle a mutation and disagree, so the guard would pass
  // on one value while the no-op comparison below used another. Read once.
  const len = await tool.oplog_op_count();
  if (len === 0) {
    await invalidatePersistedLog(photoId, "empty live log");
    return null;
  }
  const gen = await tool.oplog_generation();
  const cursor = await tool.oplog_cursor();
  // The no-op check is bound to the ENGINE, not just the photo id: a fresh log
  // on the same photo (AI result, re-load) can carry byte-identical counters,
  // and treating that as "nothing new" would silently leave the previous
  // document persisted as this photo's truth.
  const seen = boundTo(tool, photoId);
  if (
    seen &&
    seen.opCount === len &&
    seen.generation === gen &&
    seen.cursor === cursor &&
    // An unrecorded edit moves no op counter, and on a log that already saved
    // this is the only thing that would ever notice it.
    seen.verifiedRevision === (await readRevision(tool))
  ) {
    return null; // nothing new
  }
  return seen && gen === seen.generation ? len - seen.opCount : len;
}

/** The photo whose quick save is waiting its turn. One is enough: it reads the
 *  log when it starts, so it carries every edit made while it waited. */
let quickQueued: string | null = null;
/** A quick save failed (a full disk, say): leave it to the debounced save, which
 *  is not tried on every flush, until one of those lands. */
let quickFailed = false;

/** Put the newest ops on disk without the debounce (01-01-2027). The full save
 *  waits ~2 s because encoding a PNG holds the engine (1.5 s at 2068×1556), and
 *  a reload inside that wait lost the edit. Ops alone are a few bytes. A log not
 *  on disk yet needs its base too: that goes as raw RGBA, and the full save
 *  behind this one replaces it with the PNG. */
function saveOpsNow(tool: OplogPersistWasm, photoId: string): void {
  if (quickFailed || quickQueued === photoId) return;
  quickQueued = photoId;
  void (boundTo(tool, photoId) ? Promise.resolve() : whenStrokeIdle())
    .then(() =>
      saveQueue(async () => {
        if (quickQueued === photoId) quickQueued = null;
        if (activePhotoId !== photoId) return; // switched while it waited
        await chainSave(() => saveOplogInner(tool, photoId, true));
      }),
    )
    .catch((e) => {
      console.warn("[oplog-persist] quick save failed; the full save follows", e);
      quickFailed = true;
      bound = null; // unknown disk state ⇒ the next save rewrites
    });
}

/** Debounced change detector — call after every engine flush (cheap: three
 *  number reads + a map lookup when inactive). */
export async function onOplogFlush(tool: object): Promise<void> {
  if (!isOplogPersistenceEnabled() || !hasPersistExports(tool)) return;
  const photoId = activePhotoId;
  if (!photoId) return;
  const backlog = await unsavedLogOps(tool, photoId);
  if (backlog === null) return;
  saveOpsNow(tool, photoId);
  // Already past its debounce. It reads the log when it starts, so it will carry
  // this change too, and leaving it armed keeps the 20 s bound on the wait.
  if (pendingSave?.timer === null && pendingSave.tool === tool && pendingSave.photoId === photoId) {
    return;
  }
  cancelPendingSave();
  const delay = backlog >= OPS_PER_FORCED_SAVE ? 0 : DEBOUNCE_MS;
  const job: PendingSave = { tool, photoId, timer: null };
  job.timer = setTimeout(() => {
    job.timer = null;
    // Same rule as the archive autosave (useImageSession, 10-07): the save
    // encodes a keyframe PNG on the worker — measured 0.4–1.0 s at
    // 2068×1556 — and a `paint_move` queued behind it waits all of it. Hold
    // until no stroke has ended for the debounce window; bounded inside the
    // gate, so a long burst still saves. The queue comes after the gate, so this
    // wait never holds up a load.
    void whenStrokeQuiet(DEBOUNCE_MS)
      .then(() =>
        saveQueue(async () => {
          if (pendingSave !== job) return; // canceled while it waited
          pendingSave = null;
          await saveOplogNow(tool, photoId);
        }),
      )
      .catch((e) => {
        console.warn("[oplog-persist] save failed; will retry on next change", e);
        bound = null; // unknown disk state ⇒ the next save rewrites
      });
  }, delay);
  pendingSave = job;
}

/** Persist the photo's log now (also the test entry point). One readwrite
 *  transaction; all encoding happens before it opens. */
export async function saveOplogNow(tool: object, photoId: string): Promise<void> {
  if (!hasPersistExports(tool)) return;
  return chainSave(() => saveOplogInner(tool, photoId));
}

function chainSave(save: () => Promise<void>): Promise<void> {
  // Queue behind whatever is already running. The predecessor's REJECTION must
  // not cancel this save, so both settle paths continue to the same body.
  const run = (inFlight ?? Promise.resolve()).then(save, save);
  // The chain's tail must never reject, or an unhandled rejection escapes and
  // every later save chains off a rejected promise. Callers still see `run`.
  inFlight = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/** `quick`: the new ops, and the base as raw RGBA if it has to be rewritten; no
 *  PNG (`saveOpsNow`). */
async function saveOplogInner(tool: object, photoId: string, quick = false): Promise<void> {
  if (!hasPersistExports(tool)) return;
  {
    // Everything this save learns about the log's health is dated from HERE.
    // An invalidation signal arriving after this line — however the rest of
    // the function interleaves with it — disqualifies this save from writing
    // a clean manifest or clearing the photo's invalidated claim.
    const epochAtCheck = invalidationEpochs.get(photoId) ?? 0;
    const raced = () => (invalidationEpochs.get(photoId) ?? 0) !== epochAtCheck;
    // Everything below reads the engine, so it has to be this photo's document.
    // A log check on another photo's document could retire this photo's log.
    if (!engineHolds(photoId)) return;
    // The reads below are separate round trips to the engine, so an edit can land
    // between any two. Compared again before the commit: see the capture check.
    const stateAtStart = await readLogState(tool);
    // Re-checked at fire time, not just when the save was scheduled: a save
    // debounced BEFORE an unrecorded edit (or a new layer) would otherwise
    // land afterwards and persist a log that is missing it.
    if (!(await isLogTrustworthy(tool))) {
      await invalidatePersistedLog(photoId, "unrecorded edit or multi-layer");
      return;
    }
    // The coverage check compares whole documents, so a quick append leaves it to
    // the full save. A log that is new on disk is checked first: until now a
    // resume used the archive, which has the edit the log may be missing.
    const { missingEdit, verifiedRevision } =
      quick && boundTo(tool, photoId)
        ? { missingEdit: false, verifiedRevision: UNVERIFIED }
        : await readCoverage(tool);
    if (missingEdit) {
      await invalidatePersistedLog(photoId, "an edit is missing from the log");
      return;
    }
    // Fire-time zero-op recheck (same reasoning as onOplogFlush): never write
    // an empty log as a restorable document, and retire any on-disk log this
    // engine is no longer holding. Covers the direct entry points too
    // (flushPendingOplogSave, tests) — e.g. `load_image` on a live tool drops
    // the log to None, and writing "opCount 0" for it would delete the
    // photo's chunks and leave a confidently-restorable empty manifest.
    // ADR-024 — read ONCE. `oplog_op_count()` was called here and again for
    // `len` below; awaited, the two can straddle a mutation and disagree, so
    // the guard would clear on one value while the manifest recorded another.
    const len = await tool.oplog_op_count();
    if (len === 0) {
      await invalidatePersistedLog(photoId, "empty live log");
      return;
    }
    const gen = await tool.oplog_generation();
    const cursor = await tool.oplog_cursor();

    // Append ONLY against a live binding — i.e. this engine's log is provably
    // the persisted one. Anything else (fresh engine, reset document, restore
    // that never happened, a save that failed) rewrites from scratch. The
    // on-disk manifest is deliberately NOT consulted here: it cannot prove
    // whose log it describes, and trusting it is how a new log's ops end up
    // spliced onto a previous session's chunks.
    const prior = boundTo(tool, photoId);
    const rewrite = !prior || prior.generation !== gen || len < prior.opCount;
    const fromOp = rewrite ? 0 : prior.opCount;
    if (quick && !rewrite && len === prior.opCount && cursor === prior.cursor) return;

    // ── Encode OUTSIDE the transaction ────────────────────────────────────
    const frames = fromOp < len ? await tool.oplog_encoded_ops(fromOp, len) : new Uint8Array(0);
    const chunk: OpLogChunkRecord | null =
      fromOp < len
        ? {
            photoId,
            branch: BRANCH,
            chunkSeq: rewrite || !prior ? 0 : prior.chunkCount,
            bytes: frames,
            opCount: len - fromOp,
            formatVersion: 1,
            createdAt: Date.now(),
          }
        : null;

    // Keyframes due: every log-resident keyframe not yet on disk (all of
    // them on a rewrite). The base (atOp 0) is what restore replays from;
    // interior ones are future partial-replay accelerators.
    const residentOps = !quick
      ? Array.from(await tool.oplog_mem_keyframe_ops())
      : rewrite ? [0] : [];
    const existing = rewrite || quick
      ? new Set<number>()
      : new Set(
          (
            await db.keyframes
              .where("[photoId+branch+atOp]")
              .between([photoId, BRANCH, 0], [photoId, BRANCH, Infinity], true, true)
              .toArray()
          ).filter((k) => k.blob.type !== RAW_RGBA).map((k) => k.atOp),
        );
    const dueKeyframes: KeyframeRecord[] = [];
    for (const atOp of residentOps) {
      if (existing.has(atOp)) continue;
      const w = await tool.oplog_keyframe_width(atOp);
      const h = await tool.oplog_keyframe_height(atOp);
      if (!w || !h) continue;
      // Preferred: the engine's own PNG codec — byte-exact, no browser
      // canvas transforms. Fallback: raw RGBA through the injectable JS
      // codec (older builds / tests).
      let blob: Blob;
      if (quick) {
        const rgba = await tool.oplog_keyframe_pixels_rgba(atOp);
        if (rgba.length !== w * h * 4) return; // no base, no log
        blob = new Blob([new Uint8Array(rgba)], { type: RAW_RGBA });
      } else if (typeof tool.oplog_keyframe_png === "function") {
        const png = await tool.oplog_keyframe_png(atOp);
        if (!png.length) continue;
        // Copy: the wasm-returned view may sit on a SharedArrayBuffer-typed
        // buffer TS won't accept as a BlobPart.
        blob = new Blob([new Uint8Array(png)], { type: "image/png" });
      } else {
        const rgba = await tool.oplog_keyframe_pixels_rgba(atOp);
        if (rgba.length !== w * h * 4) continue;
        blob = await rgbaToBlob(rgba, w, h);
      }
      dueKeyframes.push({
        photoId,
        branch: BRANCH,
        atOp,
        blob,
        annotations: await tool.oplog_keyframe_annotations(atOp),
        width: w,
        height: h,
        createdAt: Date.now(),
      });
    }

    const manifest: PhotoOplogManifest = {
      photoId,
      branch: BRANCH,
      opCount: len,
      chunkCount:
        rewrite || !prior ? (chunk ? 1 : 0) : prior.chunkCount + (chunk ? 1 : 0),
      formatVersion: 1,
      generation: gen,
      cursor,
      // This log is healthy and (on a rewrite) freshly written — clear any
      // stale mark a previous break left behind.
      stale: false,
      updatedAt: Date.now(),
    };

    if (quick && rewrite && !dueKeyframes.length) return; // no base, no log

    // ── THE RACE GATE (F6) — checked as late as a check can be ────────────
    // The trustworthiness check above ran BEFORE the encode span (port
    // round-trips, PNG encode). An unrecorded edit committing inside that
    // span already invalidated this log — its stale mark either landed on
    // the manifest (which the transaction below would overwrite clean) or
    // no-opped because no manifest exists yet (which the transaction below
    // would then create, clean). Both endings persist a log that is missing
    // the user's newest edit and prefer it at restore. Abort instead: the
    // invalidation's own bookkeeping (set + DB mark, when one exists) is
    // already correct, and the working-copy archive carries the resume.
    // The encode span above is awaited, and only deferred saves are queued.
    if (raced() || !engineHolds(photoId)) return;

    // ── THE CAPTURE CHECK ─────────────────────────────────────────────────
    // Counters, frames and keyframes are only one log if nothing moved across
    // all of those reads. An undo and a new edit in the middle would write the
    // new branch's frames onto the old branch's chunks, and a clean coverage
    // answer would describe a document that has since changed. Nothing is lost by
    // stopping: the edit that moved them flushes, and that flush saves again.
    if ((await readLogState(tool)) !== stateAtStart) return;

    // ── ONE transaction: chunks + keyframes + manifest ────────────────────
    await db.transaction("rw", db.opLogs, db.keyframes, db.oplogManifests, async () => {
      if (rewrite) {
        await db.opLogs.where("photoId").equals(photoId).delete();
        await db.keyframes.where("photoId").equals(photoId).delete();
      }
      if (chunk) await db.opLogs.put(chunk);
      if (dueKeyframes.length) await db.keyframes.bulkPut(dueKeyframes);
      await db.oplogManifests.put(manifest);
    });

    // The narrower tail of the same race: a signal that arrived while the
    // transaction itself was in flight. The invalidation's manifest write
    // may have run before ours (and been overwritten) or found no manifest
    // and skipped — so re-mark explicitly, on the manifest this save just
    // wrote and therefore knows exists. Idempotent with the invalidation's
    // own write, whichever order IndexedDB ran them in.
    if (raced()) {
      await db.oplogManifests.put({ ...manifest, stale: true, updatedAt: Date.now() });
      return;
    }

    // The engine's live log IS the persisted log now — bind, so the next save
    // may append its delta instead of rewriting.
    bound = {
      toolToken: toolToken(tool),
      photoId,
      opCount: len,
      chunkCount: manifest.chunkCount,
      generation: gen,
      cursor,
      verifiedRevision: quick ? UNVERIFIED : verifiedRevision,
    };
    if (!quick) quickFailed = false;
    invalidated.delete(photoId); // healthy again; a later break re-marks it
  }
}

/** The log as `logCarriesEdits` last found it whole. */
let wholeLog: { load: number; log: string; revision: number | null } | null = null;

/** Is the edit log saving this document's edits? "no": only the archive has
 *  them (several layers, or an edit the log can't record). "missing": the log
 *  looks right by its counts and lacks an edit (`readCoverage`).
 *
 *  `readCoverage` holds the engine 0.12 to 0.16 s at 2068×1556, so it is asked
 *  only when the history moved and the log did not, as an edit the log can't
 *  record does. Asked after every pause in drawing; the full save always asks. */
export async function logCarriesEdits(tool: object): Promise<"yes" | "no" | "missing"> {
  if (!isOplogPersistenceEnabled() || !hasPersistExports(tool)) return "no";
  if (!(await isLogTrustworthy(tool)) || !(await tool.oplog_active())) return "no";
  if ((await tool.oplog_op_count()) === 0) return "no";
  const load = engineDocumentLoads();
  const revision = await readRevision(tool);
  const log = [await tool.oplog_generation(), await tool.oplog_op_count(), await tool.oplog_cursor()].join(":");
  const seen = wholeLog?.load === load ? wholeLog : null;
  const moved = seen !== null && seen.log !== log;
  if (!moved && seen?.revision !== revision && (await readCoverage(tool)).missingEdit) return "missing";
  wholeLog = { load, log, revision };
  return "yes";
}

/** The log lacks an edit that is now saved elsewhere: a reload must not use it. */
export const retireOplog = (photoId: string): Promise<void> =>
  invalidatePersistedLog(photoId, "an edit is missing from the log");

/** Whether `photoId` has a persisted, still-current op log with ops in it: the
 *  edits a resume would restore. Read-only. Paste look (lib/look.ts) asks so it
 *  never writes over the stored file of a photo whose own edits would then
 *  restore on top of the wrong pixels. */
export async function hasPersistedOplog(photoId: string): Promise<boolean> {
  const m = await db.oplogManifests.get(photoId);
  return !!m && m.branch === BRANCH && !m.stale && m.opCount > 0;
}

// ── Restore path ─────────────────────────────────────────────────────────────

export type OplogRestoreResult = "restored" | "none" | "failed";

let warnedRestoreFailure = false;

/** Try to rebuild the engine's document + undo history from the persisted
 *  op log. "none" = nothing persisted (or flag off) — use the working-copy
 *  path as always. "failed" = data present but invalid — ALSO fall back
 *  (the op log is new truth, the old path is the safety net; ADR-006). */
export async function restoreOplog(
  tool: object,
  photoId: string,
  /** Called the moment the engine's document is `photoId`'s, before anything
   *  else that can fail. */
  onReplaced?: () => void,
): Promise<OplogRestoreResult> {
  if (!isOplogPersistenceEnabled() || !hasPersistExports(tool)) return "none";
  try {
    const m = await db.oplogManifests.get(photoId);
    if (!m || m.branch !== BRANCH) return "none";
    // Retired log: it replays perfectly, but into a document the user no
    // longer has (an unrecorded edit desynced it, or the document went
    // multi-layer). "none", not "failed" — nothing is wrong, this log simply
    // isn't the truth any more; the working copy / archive is.
    if (m.stale) return "none";
    // A zero-op log is not a restorable document. It has nothing to replay
    // that the working copy doesn't already have — and the write path used to
    // persist empty logs whose base predated unlogged setup edits, so
    // "restoring" one could hand back a document the user never saw (the
    // 2026-07-14 A/B: a default 220×170 import came back as the bare 200×150
    // photo, Canvas destroyed, because this path reported success and
    // short-circuited the working-copy fallback). The write path no longer
    // persists them; this guard also covers zero-op manifests ALREADY on
    // disk. "none", not "failed": nothing is corrupt — there is simply
    // nothing here worth restoring.
    if (m.opCount === 0) return "none";
    if (m.formatVersion !== 1) return "failed";

    const chunks = await getOpLogChunks(photoId, BRANCH);
    const covered = chunks.slice(0, m.chunkCount);
    if (covered.length !== m.chunkCount) return "failed";
    const totalOps = covered.reduce((n, c) => n + c.opCount, 0);
    if (totalOps !== m.opCount || covered.some((c) => c.formatVersion !== 1)) return "failed";

    const base = await latestKeyframeAtOrBefore(photoId, BRANCH, 0);
    if (!base || base.atOp !== 0) return "failed";

    const framesLen = covered.reduce((n, c) => n + c.bytes.length, 0);
    const frames = new Uint8Array(framesLen);
    let at = 0;
    for (const c of covered) {
      frames.set(c.bytes, at);
      at += c.bytes.length;
    }

    const cursor = Math.min(m.cursor ?? m.opCount, m.opCount);
    const annotations = base.annotations ?? new Uint8Array(0);
    // Preferred: hand the PNG bytes straight to the engine codec (the blob
    // stores the engine's own encode when the surface exists). Fallback:
    // decode in JS and use the RGBA entry point.
    // REGISTER BEFORE YOU REPLAY. The replay rasterizes every text it rebuilds,
    // and a `font_id` with no registered bytes is drawn in the embedded Sans —
    // the op log carries `TextFont` faithfully (#195), and the face was still
    // lost here, one step later. Unlike the archive path this cannot cheaply
    // tell whether the log names a runtime face (it is postcard frames), so it
    // always waits, bounded. See `ensureEngineFontsForRestore`.
    // Through `unknown`: this module sees the engine only as `OplogPersistWasm`,
    // and the registrar checks for `register_font` itself before calling it.
    await ensureEngineFontsForRestore(
      tool as unknown as Parameters<typeof ensureEngineFontsForRestore>[0],
    );
    // A FACE THAT MISSED THE WAIT, UNDER A SMART STROKE (PARKING_LOT
    // 12-19-2026). `Op::SmartStroke` replay rebuilds its edges from the
    // composite, text included, and a text whose face isn't registered is
    // drawn in the embedded Sans: the stroke could come back with other
    // pixels than were painted, and no check after the replay can see it.
    // Refuse the log, so the resume uses the working copy, as for any
    // refused log. A log with no Smart stroke replays as before.
    if (typeof tool.oplog_smart_stroke_missing_face === "function") {
      const face = await tool.oplog_smart_stroke_missing_face(annotations, frames);
      if (face) {
        logDiagnostic("WASM_ENGINE", `op log refused: Smart stroke near text in a face that didn't load (${face}, ${photoId})`);
        return "failed";
      }
    }
    const raw = base.blob.type === RAW_RGBA; // closed before its PNG was made
    let ok: boolean;
    if (raw) {
      const rgba = new Uint8Array(await base.blob.arrayBuffer());
      ok = await tool.oplog_restore(rgba, base.width, base.height, annotations, frames, cursor);
    } else if (typeof tool.oplog_restore_png === "function") {
      const png = new Uint8Array(await base.blob.arrayBuffer());
      ok = await tool.oplog_restore_png(png, annotations, frames, cursor);
    } else {
      const baseRgba = await blobToRgba(base.blob, base.width, base.height);
      ok = await tool.oplog_restore(baseRgba, base.width, base.height, annotations, frames, cursor);
    }
    if (!ok) throw new Error("engine rejected the persisted log");
    onReplaced?.();
    // The engine now holds exactly the persisted log ⇒ bind it, so the next
    // save appends its delta. The generation is read back from the ENGINE
    // (a rebuilt log restarts at 0 — see ops.rs `with_base`), not from the
    // manifest: it is the engine's future bumps we compare against.
    bound = {
      toolToken: toolToken(tool),
      photoId,
      opCount: m.opCount,
      chunkCount: m.chunkCount,
      generation: await tool.oplog_generation(),
      cursor,
      // A restore IS the log, so there is nothing to verify yet. A raw base
      // still owes its PNG: the next flush saves.
      verifiedRevision: raw ? UNVERIFIED : await readRevision(tool),
    };
    return "restored";
  } catch (e) {
    if (!warnedRestoreFailure) {
      warnedRestoreFailure = true;
      console.warn(
        "[oplog-persist] restore failed — falling back to the working-copy path",
        e,
      );
    }
    return "failed";
  }
}

/** Test seam: reset module state between tests. */
export function __resetOplogPersistenceForTests(): void {
  activePhotoId = null;
  bound = null;
  invalidated.clear();
  invalidationEpochs.clear();
  cancelPendingSave();
  saveQueue = noQueue;
  quickQueued = null;
  quickFailed = false;
  inFlight = null;
  warnedRestoreFailure = false;
  wholeLog = null;
}
