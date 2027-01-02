/**
 * Per-photo edit persistence via IndexedDB.
 *
 * Stores the current canvas state + full undo/redo history as PNG blobs so
 * switching between photos preserves every edit and every undo step.
 */

import type { RefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";

import { logDiagnostic } from "./diagnosticsLog";
import { giveFrames, readFrames, type DocFrame } from "./docFrame";
import { engineDocumentLoads, engineHolds, getEngineDocument } from "./engineDocument";
import { readLayerStyles, readStyle } from "./layerStyles";
import { draftState } from "./strokeGate";

// ── Minimal IndexedDB wrapper ──────────────────────────────────────────────

const DB_NAME = "image-horse-edits";
const STORE = "edits";
let _db: IDBDatabase | null = null;

function openDb(): Promise<IDBDatabase> {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = (e) => {
      _db = (e.target as IDBOpenDBRequest).result;
      // Browsers close idle IndexedDB connections on their own, and a cached
      // CLOSED connection throws InvalidStateError on every transaction after
      // that — which here is every edit save for the rest of the session.
      // Dropping the cache lets the next call reopen. (This store caches the
      // CONNECTION rather than the promise, so unlike its three siblings a
      // failed open was never cached; only the close case needed fixing.)
      _db.onclose = () => {
        _db = null;
      };
      resolve(_db);
    };
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readwrite").objectStore(STORE).put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/** Delete `keys`, and put `value` under `key` if given: one transaction, so a
 *  closing page leaves all of it or none. */
async function idbReplace(keys: string[], key?: string, value?: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    if (key !== undefined) store.put(value, key);
    for (const k of keys) store.delete(k);
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

async function idbClear(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readwrite").objectStore(STORE).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface SnapEntry {
  /** PNG-encoded snapshot (losslessly compressed RGBA). */
  png: Uint8Array;
  label: string;
  /** ADR-031; absent in older saved edits. */
  exportQuality?: number;
  /** Live text annotations active at this history step. Optional for
   *  backwards-compat with older persisted entries; omitted ≡ empty. */
  annotations?: PersistedAnnotation[];
  /** The step's whole layer stack, bottom → top: raw pixels (not the
   *  composite above), texts with their ids, shapes. ADR-112, archive v7.
   *  Absent on every step saved before it, and then the step is restored as
   *  today: one layer from `png`, plus `annotations`.
   *
   *  ⚠️ OPTIONAL, AND NOT INDEXED: no `.version()` bump (this store isn't
   *  Dexie), the reasoning `font_id` gives below. An older build reading a
   *  record with it ignores it and uses `png`, which is why `png` stays.
   *  Steps whose pixels are the same share ONE `Uint8Array`, so structured
   *  clone stores them once. */
  layers?: PersistedLayer[];
  /** Id of the active layer within `layers`. */
  activeLayerId?: number;
  /** Where the opened file sat at this step (ADR-127). Optional, not indexed. */
  frame?: DocFrame;
}

/** One live (non-destructive) text annotation. Mirrors the JSON shape
 *  emitted by Rust's `get_text_annotations` — except `tile_*` fields are
 *  intentionally dropped since the tile is re-rendered on restore. */
export interface PersistedAnnotation {
  id: number;
  text: string;
  x: number;
  y: number;
  font_size: number;
  r: number;
  g: number;
  b: number;
  bold: boolean;
  /** Engine typeface id; absent or `""` = the embedded Liberation Sans, which
   *  is what every annotation written before v8.76 means. v8.76.
   *
   *  ⚠️ OPTIONAL, AND NOT INDEXED — so it needs no Dexie `.version()` bump and
   *  no upgrade function, exactly like `background_kind` and the `shadow_*`
   *  fields below and for the same reason (`db.ts` spells it out on
   *  `stale?`: Dexie versions key paths and indexes, not blob shape). An old
   *  row reads back `undefined`, which the restore paths pass to the engine as
   *  `""`. Nothing is rewritten, nothing is lost. */
  font_id?: string;
  rotation_deg: number;
  // Background fields (optional for backwards-compat with old persisted entries).
  background_kind?: number;
  bg_r?: number;
  bg_g?: number;
  bg_b?: number;
  bg_a?: number;
  bg_padding?: number;
  bg_corner_radius?: number;
  bg_tail?: number;
  // Drop shadow (optional — old persisted entries lack these).
  shadow_box?: boolean;
  shadow_text?: boolean;
  shadow_r?: number;
  shadow_g?: number;
  shadow_b?: number;
  shadow_a?: number;
  shadow_dx?: number;
  shadow_dy?: number;
  shadow_blur?: number;
  /** Reflow width in px (0 / absent = don't wrap, size the box to the text).
   *  The box handle the user drags. v8.81 — ADR-060.
   *
   *  ⚠️ THE ENGINE HAS EMITTED THIS SINCE v8.40 AND THE ARCHIVE NEVER CARRIED
   *  IT. Declaring it here is half the repair; the other half is that the two
   *  strippers below stopped being allowlists, so the next field the engine
   *  grows arrives on disk without anyone remembering to add a line.
   *
   *  OPTIONAL AND NOT INDEXED, so no Dexie `.version()` bump and no upgrade
   *  function — the same reasoning `font_id` states above and `db.ts` spells
   *  out on `stale?`: Dexie versions key paths and indexes, not blob shape. An
   *  archive written before v8.81 reads back `undefined`, which the restore
   *  path passes to the engine as 0: "size the box to the text", which is
   *  exactly what that archive meant. Nothing is rewritten. */
  wrap_width?: number;
  /** Box height in px (0 / absent = size the box to the text). The vertical
   *  twin of `wrap_width` — read that comment, it applies word for word. */
  box_height?: number;
  /** Normalized projective corner quad as the engine writes it: a FLAT
   *  `[x0,y0,x1,y1,x2,y2,x3,y3]`, TL/TR/BR/BL. Absent on every archive written
   *  before v8.81, and on any text the Perspective tool never touched; the
   *  restore path reads an absent or wrong-length value as the identity. */
  perspective?: number[];
  /** The text OUTLINE: width in px (0 / absent = none) and its RGBA. Optional
   *  and not indexed — no Dexie bump, same reasoning as `font_id` above. An
   *  archive written before the outline existed reads back `undefined`, which
   *  the restore path passes as 0: no outline, exactly what it meant. */
  stroke_width?: number;
  stroke_r?: number;
  stroke_g?: number;
  stroke_b?: number;
  stroke_a?: number;
  /** Where the text sits in its box: `row * 3 + column`, 0-8 (v16, ADR-104).
   *  Absent on every archive written before it: 0, top-left, what it meant. */
  align?: number;
  /** The BOX BORDER: width in px (0 / absent = none) and its RGBA (v17,
   *  ADR-109, what a stamp is). Optional, not indexed, no Dexie bump — the
   *  outline's reasoning above. Absent reads back as 0: no border. */
  border_width?: number;
  border_r?: number;
  border_g?: number;
  border_b?: number;
  border_a?: number;
  /** The text color's ALPHA, 0-255 (v18, ADR-114). Optional, not indexed, no
   *  Dexie bump — the outline's reasoning above. Absent on every archive
   *  written before it, and the restore path passes `undefined`, which the
   *  engine reads as 255: opaque, exactly what that text was. */
  a?: number;
}

/** One live (non-destructive) shape/arrow annotation, as emitted by Rust's
 *  `get_shape_annotations`. The `id` is regenerated on restore. */
export interface PersistedShape {
  id?: number;
  kind: number; // 0=rect,1=circle,2=line,3=handCircle(legacy),4=arrow,5=pin,
                // 6=polyline,7=bezier,8=diamond,9=star,10=triangle
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  r: number;
  g: number;
  b: number;
  /** The stroke's ALPHA, 0-255 (v18, ADR-114): the outline, the arrow, the
   *  pen line, a pin's disc. Absent on saves before it = opaque (the engine
   *  reads `undefined` as 255). Additive, like `rotation`; no Dexie bump. */
  a?: number;
  stroke_width: number;
  arrow_style: number;
  /** Pin sequence index (kind 5). */
  number?: number;
  /** Pin label style (kind 5): 0 = number, 1 = letter. Absent on older saves. */
  label_kind?: number;
  /** Stroke sloppiness 0-100 (how hand-drawn the outline is). Absent on older
   *  saves — meaning "firm", so restore defaults to 0 (kind 3 hand-drawn
   *  circles read as a sloppy circle instead; the engine re-renders them as a
   *  circle at seed their look — see SHAPE_KIND_NAME). */
  sloppiness?: number;
  /** Interior fill (rect/circle): 0 none, 1 solid, 2 linear gradient. Older
   *  saves omit these — treat absent as 0/no-fill on restore. */
  fill_kind?: number;
  fill_r?: number; fill_g?: number; fill_b?: number; fill_a?: number;
  fill2_r?: number; fill2_g?: number; fill2_b?: number; fill2_a?: number;
  fill_angle?: number;
  /** Mosaic block size (px) for fill_kind 3 (pixelate). Absent on older saves. */
  fill_block?: number;
  /** Polyline vertices (kind 6) as [[x,y],…]. */
  points?: number[][];
  /** Degrees clockwise about the box center. Absent on saves before
   *  rotation shipped — restore passes 0 (upright). No archive version bump:
   *  shapes are stored as the engine's JSON, so a new key is additive. */
  rotation?: number;
  /** Star point count; absent or 0 = the classic 5. */
  starPoints?: number;
  /** Corner radii in px. Absent on saves before corner radius shipped —
   *  restore passes none (square corners). Additive, like `rotation`. */
  cornerRadii?: number[];
}

/** Parse the JSON emitted by `get_shape_annotations`. */
export function parseShapes(raw: string): PersistedShape[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PersistedShape[];
  } catch {
    return [];
  }
}

/** One persisted layer: pixels (PNG) + metadata + its own overlays. */
export interface PersistedLayer {
  id: number;
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  /** Layer pixels, PNG-encoded (raw layer buffer, not composited). */
  png: Uint8Array;
  annotations: PersistedAnnotation[];
  shapes: PersistedShape[];
  /** The layer's mask, an 8-bit grayscale PNG (255 = shown, 0 = hidden).
   *  Capture v4; absent = no mask, and on every record written before it.
   *  Layers with the same mask share ONE `Uint8Array`, so the record stores
   *  it once. Optional and not indexed: no store version bump, `font_id`'s
   *  reasoning above. */
  mask?: Uint8Array;
  /** The layer's Color Overlay. Capture v4; absent = none. */
  overlay?: PersistedColorOverlay;
}

/** A layer's Color Overlay, the engine's `ColorOverlay`: 0-255 channels and
 *  an opacity of 0-1. */
export interface PersistedColorOverlay {
  r: number;
  g: number;
  b: number;
  opacity: number;
}

/** One Time Machine branch (ADR-113, the `history-forks` Beta): the redo
 *  tail an edit after an undo kept, saved as steps beside the undo steps.
 *  `fork` is where it hangs, as a POSITION in this record (a session's node
 *  ids are never saved): `kind` 0 = undo step `index`, 1 = redo step
 *  `index`, 2 = the live document, 3 = step `index` counted through every
 *  branch's steps in this list. Its steps are oldest first; each carries
 *  its layers, like an undo step since ADR-112.
 *
 *  ⚠️ OPTIONAL, AND NOT INDEXED, like `SnapEntry.layers`: no store bump, and
 *  an older build ignores it (the photo opens without its branches). Absent
 *  whenever the Beta is off, so a record is then exactly what it was. */
export interface SavedBranch {
  label: string;
  fork: { kind: number; index: number };
  steps: SnapEntry[];
}

/** Metadata shape of one entry in `get_layers()` JSON. */
interface LayerMeta {
  id: number;
  name: string;
  visible: boolean;
  opacity: number;
  active: boolean;
}

/** Everything one `capture_state()` call hands back, already decoded into the
 *  shapes the two save paths were building by hand. */
export interface CapturedState {
  /** Where the opened file sits (ADR-127); absent for none. */
  frame?: DocFrame;
  /** 7 when the steps carry their layers (capture v3, ADR-112). */
  archiveVersion?: number;
  canvasW: number;
  canvasH: number;
  /** Committed export quality; absent in legacy captures/archives. */
  exportQuality?: number;
  canvasPng: Uint8Array;
  undoStack: SnapEntry[];
  redoStack: SnapEntry[];
  /** Live text overlays, tile cache stripped — same as `stripLiveAnnotations`. */
  annotations: PersistedAnnotation[];
  shapes: PersistedShape[];
  layers: PersistedLayer[];
  activeLayerId: number;
  /** The Time Machine branches (ADR-113): only with the Beta on and a
   *  branch held, absent otherwise. */
  branches?: SavedBranch[];
}

const CAPTURE_MAGIC = 0x49484353; // "IHCS"
/** v3 (ADR-112) appends the STEP trailer: each step's layer stack. v4 appends
 *  the MASK trailer: each layer's mask and Color Overlay, live and in every
 *  step (`layerStyles.ts`). v5 appended the FRAM tail: where the opened file
 *  sits, live and in every step (ADR-127, `docFrame.ts`). */
const CAPTURE_VERSION = 5;
/** STEP `png_ref`: "this step's own composite PNG" (see src/capture.rs). */
const SAME_AS_COMPOSITE = 0xffffffff;
/** STEP pool entry kinds (see src/capture.rs). */
const POOL_BYTES = 0;
const POOL_LIVE_LAYER = 1;
/** "BRCH": the branch tail after the MASK trailer (src/capture/branches.rs). */
const CAPTURE_BRANCH_TAG = 0x48435242;
/** "FRAM": the frame tail, always last (src/capture.rs). */
const CAPTURE_FRAME_TAG = 0x4d415246;
/** A branch step's composite the frame didn't carry yet: its PNG follows. */
const NEW_COMPOSITE = 0xffffffff;

/**
 * Decode the engine's one-call state capture. ADR-024 Stage 3.5.
 *
 * WHY THIS REPLACES ~18 SEPARATE READS. `useEditPersistence.ts` states the
 * invariant the save path depends on: "Everything above reads the engine, and
 * there is not a single `await` in it. That is load-bearing, not incidental."
 * `detachCloudUpload` lets a photo switch return the moment the local write
 * lands rather than blocking ~13s on the network, and that is only safe
 * because the bytes were already captured. A capture that yields midway can
 * have the switch complete underneath it, so the second half of the archive
 * describes the INCOMING photo while being stored under the OUTGOING photo's
 * key.
 *
 * Converting those reads one-by-one — Stage 3.5's mechanical instruction —
 * creates exactly that. One call cannot be interleaved, so the sequence is
 * removed rather than guarded.
 *
 * The frame is TRANSPORT only, never persisted: `savePhotoEdit` and
 * `encodeArchive` still own what lands on disk. See `src/capture.rs`.
 */
export function decodeCapture(blob: Uint8Array): CapturedState {
  const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  let p = 0;
  const u32 = () => {
    const v = dv.getUint32(p, true);
    p += 4;
    return v;
  };
  // Copies rather than subarray views: these outlive the frame (they go into
  // IndexedDB and, on the cloud path, into an upload), and a view would pin
  // the whole capture buffer alive behind every snapshot PNG.
  const bytes = () => {
    const n = u32();
    const out = blob.slice(p, p + n);
    p += n;
    return out;
  };
  const dec = new TextDecoder();
  const text = () => dec.decode(bytes());

  const magic = u32();
  const version = u32();
  if (magic !== CAPTURE_MAGIC || version < 1 || version > CAPTURE_VERSION) {
    // Loud, not silent. A mismatch means the wasm and the JS disagree about
    // the frame — almost always a stale `pkg/` — and a half-decoded archive
    // written to IndexedDB is far worse than a failed save.
    throw new Error(
      `capture_state frame mismatch (magic 0x${magic.toString(16)}, version ${version}). ` +
        "The engine and this decoder disagree — rebuild with `pnpm run build:wasm`.",
    );
  }

  const canvasW = u32();
  const canvasH = u32();
  const canvasPng = bytes();

  const readStack = (): SnapEntry[] => {
    const n = u32();
    const out: SnapEntry[] = [];
    for (let i = 0; i < n; i++) {
      const label = text();
      const png = bytes();
      const annotations = parseSnapshotAnnotations(text());
      out.push({ png, label, annotations });
    }
    return out;
  };
  const undoStack = readStack();
  const redoStack = readStack();

  const annotations = stripLiveAnnotations(text());
  const shapes = parseShapes(text());

  let metas: LayerMeta[];
  try {
    metas = JSON.parse(text()) as LayerMeta[];
  } catch {
    metas = [];
  }
  const layerCount = u32();
  const layers: PersistedLayer[] = [];
  for (let i = 0; i < layerCount; i++) {
    const png = bytes();
    const layerAnnotations = parseSnapshotAnnotations(text());
    const layerShapes = parseShapes(text());
    const m = metas[i];
    // Metadata and pixels are indexed the same way by the engine. If they ever
    // disagree in length, prefer keeping the pixels over dropping a layer.
    layers.push({
      id: m?.id ?? i,
      name: m?.name ?? `Layer ${i + 1}`,
      visible: m?.visible ?? true,
      opacity: m?.opacity ?? 1,
      png,
      annotations: layerAnnotations,
      shapes: layerShapes,
    });
  }

  const activeLayerId = u32();
  let exportQuality: number | undefined;
  if (version >= 2) {
    exportQuality = u32();
    for (const snapshot of undoStack) snapshot.exportQuality = u32();
    for (const snapshot of redoStack) snapshot.exportQuality = u32();
  }

  // v3 (ADR-112): the STEP trailer. A pooled PNG is ONE object shared by
  // every step that names it (and by the live layer, when it is that layer's
  // pixels), so the local record's structured clone stores it once.
  const f64 = () => {
    const v = dv.getFloat64(p, true);
    p += 8;
    return v;
  };
  const pool: Uint8Array[] = [];
  const readPool = () => {
    const poolCount = u32();
    for (let i = 0; i < poolCount; i++) {
      const kind = u32();
      if (kind === POOL_BYTES) pool.push(bytes());
      else if (kind === POOL_LIVE_LAYER) {
        const live = layers[u32()];
        if (!live) throw new Error("capture_state STEP pool names a layer the frame doesn't have");
        pool.push(live.png);
      } else throw new Error(`capture_state STEP pool kind ${kind} unknown`);
    }
  };
  /** One step's layers out of the STEP record, `step.png` for its composite. */
  const readStepLayers = (step: SnapEntry, style?: () => Pick<PersistedLayer, "mask" | "overlay">) => {
    const n = u32();
    const stepLayers: PersistedLayer[] = [];
    for (let i = 0; i < n; i++) {
      const id = u32();
      const name = text();
      const visible = u32() !== 0;
      const opacity = f64();
      const ref = u32();
      const png = ref === SAME_AS_COMPOSITE ? step.png : pool[ref];
      if (!png) throw new Error(`capture_state STEP names pooled PNG ${ref}, pool has ${pool.length}`);
      const layer: PersistedLayer = {
        id, name, visible, opacity, png,
        annotations: parseSnapshotAnnotations(text()),
        shapes: parseShapes(text()),
      };
      if (style) {
        const s = style();
        if (s.mask) layer.mask = s.mask;
        if (s.overlay) layer.overlay = s.overlay;
      }
      stepLayers.push(layer);
    }
    const active = u32();
    if (stepLayers.length > 0) {
      step.layers = stepLayers;
      step.activeLayerId = active;
    }
  };
  if (version >= 3) {
    readPool();
    for (const step of [...undoStack, ...redoStack]) readStepLayers(step);
  }

  // v4: the MASK trailer. Each mask a PNG, once, however many layers and
  // steps share it.
  const masks: Uint8Array[] = [];
  if (version >= 4) {
    masks.push(...readLayerStyles({ u32, bytes, f64 }, layers, [...undoStack, ...redoStack]));
  }

  // The BRCH tail (ADR-113): only with the Time Machine Beta on and a branch
  // held. Its pool and mask list continue the STEP pool's and the MASK
  // list's, and a step's composite is one the frame already carries (the
  // canvas, an undo or redo step's) or a new one: each named PNG is the SAME
  // object, so the record stores it once.
  let branches: SavedBranch[] | undefined;
  if (version >= 4 && p < blob.byteLength && dv.getUint32(p, true) === CAPTURE_BRANCH_TAG) {
    p += 4;
    readPool();
    const maskCount = u32();
    for (let i = 0; i < maskCount; i++) masks.push(bytes());
    const composites: Uint8Array[] = [canvasPng, ...undoStack.map((s) => s.png), ...redoStack.map((s) => s.png)];
    branches = [];
    const branchCount = u32();
    for (let b = 0; b < branchCount; b++) {
      const label = text();
      const fork = { kind: u32(), index: u32() };
      const steps: SnapEntry[] = [];
      const stepCount = u32();
      for (let i = 0; i < stepCount; i++) {
        const stepLabel = text();
        const ref = u32();
        let png: Uint8Array | undefined;
        if (ref === NEW_COMPOSITE) {
          png = bytes();
          composites.push(png);
        } else png = composites[ref];
        if (!png) throw new Error(`capture_state BRCH names composite ${ref}, the frame has ${composites.length}`);
        const step: SnapEntry = { png, label: stepLabel, annotations: parseSnapshotAnnotations(text()) };
        step.exportQuality = u32();
        readStepLayers(step, () => readStyle({ u32, bytes, f64 }, masks));
        steps.push(step);
      }
      branches.push({ label, fork, steps });
    }
  }

  // v5: the FRAM tail (ADR-127), always last: the document's frame, then each
  // step's, then each branch step's.
  const live: { frame?: DocFrame } = {};
  if (version >= 5) {
    if (u32() !== CAPTURE_FRAME_TAG) throw new Error("capture_state frame has no FRAM tail");
    giveFrames([live, ...undoStack, ...redoStack, ...(branches ?? []).flatMap((b) => b.steps)], readFrames(u32));
  }

  if (p !== blob.byteLength) {
    throw new Error(
      `capture_state frame not fully consumed (${p} of ${blob.byteLength} bytes) — ` +
        "the decoder and the engine's writer have drifted.",
    );
  }

  return {
    ...(version >= 3 ? { archiveVersion: 7 } : {}),
    canvasW,
    canvasH,
    exportQuality,
    canvasPng,
    undoStack,
    redoStack,
    annotations,
    shapes,
    layers,
    activeLayerId,
    ...(branches ? { branches } : {}),
    ...live,
  };
}

// `collectLayers(t)` used to live here and read the layer stack out of the
// engine one call at a time. Both of its callers — the IDB path below and the
// Convex path in `useEditPersistence.ts` — now get the stack from
// `decodeCapture(t.capture_state())` instead, so it had no callers left.
//
// Deleted rather than kept: this is supersession, not the zero-reference
// export that turned out to be a MISSING WIRE last time (`useRealTier`, the
// paid-tier gating bug). The difference is that here the reason is known —
// its two call sites were replaced in the same change — and it was checked
// repo-wide before removal, not assumed dead from a grep.

export interface SavedEdit {
  canvasW: number;
  canvasH: number;
  exportQuality?: number;
  /** Current canvas state as PNG. */
  canvasPng: Uint8Array;
  /** Undo stack, oldest → newest. */
  undoStack: SnapEntry[];
  /** Redo stack, oldest → newest (same order as internal WASM redo_stack). */
  redoStack: SnapEntry[];
  /** Live text annotations (re-editable overlay layer). Optional for
   *  backwards-compat with older persisted entries. */
  annotations?: PersistedAnnotation[];
  /** Live shape/arrow annotations (re-editable overlay layer). Optional for
   *  backwards-compat with older persisted entries. */
  shapes?: PersistedShape[];
  /** Full layer stack, bottom → top (archive v5+). Absent ≡ legacy single
   *  layer (rebuilt from canvasPng + annotations/shapes). */
  layers?: PersistedLayer[];
  /** Id of the active layer within `layers`. */
  activeLayerId?: number;
  /** 7 when the steps may carry `layers` (ADR-112). Absent on every record
   *  written before it; the restore path then takes today's route. */
  archiveVersion?: number;
  /** The Time Machine branches (ADR-113), only with the Beta on and a branch
   *  held. ⚠️ OPTIONAL, AND NOT INDEXED: no store version bump (`SnapEntry.
   *  layers`' reasoning); a build without it ignores the field and opens the
   *  photo without its branches. A PNG a branch shares with a step or the
   *  canvas is the SAME object, so the structured clone stores it once. */
  branches?: SavedBranch[];
  /** Where the opened file sits in the document (ADR-127). ⚠️ OPTIONAL, AND
   *  NOT INDEXED, as `branches`: a record without it exports as it always did,
   *  and a build without it ignores the field and trims, as it does today. */
  frame?: DocFrame;
  /** This write of the record, for the quick save beside it (ADR-129). New on
   *  every write. ⚠️ OPTIONAL: no build before it wrote one. */
  saveId?: string;
  /** This is an online backup without undo steps (ADR-128), just read from the
   *  server. Never stored: `keepBackupLocally` leaves it out. */
  stepsElsewhere?: true;
}

/** The tile cache the engine re-renders on restore. The ONLY thing either
 *  stripper below removes.
 *
 *  Persisting it would bake in something stale — and possibly pre-rotated, so
 *  a restored annotation would be drawn twice-rotated. */
const TILE_FIELDS = ["tile_w", "tile_h", "tile_offset_x", "tile_offset_y"] as const;

/** THE one place live text annotations are prepared for persistence.
 *
 *  Drops `tile_*` and keeps EVERYTHING ELSE the engine emitted.
 *
 *  ⚠️ IT IS A DENYLIST ON PURPOSE, AND IT USED TO BE AN ALLOWLIST (ADR-060).
 *  Naming the fields to keep means a field the engine grows is silently absent
 *  from disk rather than an error, and that has now happened twice. #22 lost
 *  all nine `shadow_*` on the cloud path. Then `wrap_width` (v8.40),
 *  `box_height` (v8.41) and `perspective` (v8.42) were emitted by
 *  `annotations_to_json` for four versions and NEVER reached a user's
 *  IndexedDB — measured 2026-09-20 against a live production archive record,
 *  which is why a dragged text box came back unwrapped after a reload.
 *
 *  A denylist inverts the default: the engine is the source of truth for what
 *  an annotation is, and the archive follows it automatically. `parseShapes`
 *  has always worked this way, which is precisely why the shape twins
 *  (`sloppiness`, the shape quad) never went missing. This is the text side
 *  catching up, not a new idea.
 *
 *  The cost is real and accepted: a field the engine adds now lands in
 *  IndexedDB before anyone decides it should be persisted. It is bounded —
 *  `annotations_to_json` writes a fixed struct, not arbitrary data — and the
 *  alternative cost was measured at four versions of silent loss.
 *
 *  WHY IT IS SHARED (#22). This map existed TWICE — here for the local
 *  IndexedDB save, and again inline in the cloud-archive path in
 *  `hooks/useEditPersistence.ts` — and the copies had drifted: the cloud one
 *  stopped at `bg_tail` and silently dropped all NINE `shadow_*` fields. Local
 *  restore kept your drop shadows; cross-device restore lost them, with no
 *  error either side. Two copies of an allowlist is the bug; one exported
 *  function is the fix, and `editPersistence.stripDrift.test.ts` pins that the
 *  set it emits is exactly what the ENGINE emits minus `tile_*` — the engine's
 *  own captured JSON, not a type declared in this file, because a guard built
 *  from the app's allowlist cannot see a field the allowlist never had.
 *
 *  Invisible until v7.56, because the cloud path never ran in production. */
export function stripLiveAnnotations(raw: string): PersistedAnnotation[] {
  try {
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    return parsed.map((a) => {
      const kept: Record<string, unknown> = { ...a };
      for (const k of TILE_FIELDS) delete kept[k];
      return kept as unknown as PersistedAnnotation;
    });
  } catch {
    return [];
  }
}

/** Parse the JSON emitted by `get_*_snapshot_annotations` — the per-layer and
 *  per-history-step overlays.
 *
 *  ⚠️ IT IS `stripLiveAnnotations`, DELIBERATELY. This used to be a second
 *  hand-maintained allowlist with the same 28 lines in it, and it is the one
 *  that matters most: `decodeCapture` builds `PersistedLayer.annotations` from
 *  THIS function, and `restoreLayerStack` reads those — so a field missing
 *  here is a field the resume path can never give back, no matter what the
 *  save path carried. It dropped `wrap_width` / `box_height` / `perspective`
 *  for four versions alongside its twin (ADR-060).
 *
 *  #22's lesson was "two copies of an allowlist is the bug". Two copies of a
 *  denylist is the same bug with better odds, so there is one implementation
 *  and two names. The names stay because the call sites mean different things
 *  — live overlays vs. a history step's overlays — and the engine emits the
 *  identical JSON for both. */
export const parseSnapshotAnnotations = stripLiveAnnotations;

// ── Public API ─────────────────────────────────────────────────────────────

/** Where a state is in a saved record: undo step 2 is "u2", redo step 0 is
 *  "r0", and its live document is "now". */
type StateRef = string;

/** The quick save's companion to `edit-<photoId>` (ADR-129): the document as
 *  it was after the newest edit, without undo steps. Only ever newer than the
 *  record beside it, because every write of that record deletes this one. */
interface LiveEdit {
  edit: SavedEdit;
  /** The `saveId` of the record it was written beside. */
  base: string;
  /** The states of that record still in the history, each with the label it has
   *  there now. Absent when that isn't known (the record is from another load). */
  steps?: { undo: [StateRef, string][]; redo: [StateRef, string][] };
  /** The newest undo step's label. */
  label: string;
}

const editKey = (photoId: string) => `edit-${photoId}`;
const liveKey = (photoId: string) => `live-${photoId}`;

/** `history_timeline_json()`: [history_node, label] per step, in stack order. */
interface Timeline {
  undo: [number, string][];
  now: number;
  redo: [number, string][];
  branches: number;
}

/** What this session knows of a photo's stored record, so that a quick save
 *  doesn't read it. `saveId` is "none" with no record. */
interface StoredMark {
  saveId: string;
  branches: boolean;
  /** Its states by `history_node`, and the document load those belong to. */
  states?: { load: number; refs: Map<number, StateRef> };
}
const marks = new Map<string, StoredMark>();

/** Every write of a photo's record goes through here. */
async function putEdit(photoId: string, edit: SavedEdit, states?: StoredMark["states"]): Promise<void> {
  marks.delete(photoId);
  const saveId = crypto.randomUUID();
  await idbReplace([liveKey(photoId)], editKey(photoId), { ...edit, saveId });
  marks.set(photoId, { saveId, branches: Boolean(edit.branches?.length), ...(states ? { states } : {}) });
}

/** A record written by this page is known; another is read once. One from a
 *  build without `saveId` is given one: such a build writes none, so a record it
 *  wrote over this one never matches an older quick save. */
async function storedMark(photoId: string): Promise<StoredMark> {
  const known = marks.get(photoId);
  if (known) return known;
  const edit = await idbGet<SavedEdit>(editKey(photoId));
  const saveId = edit ? edit.saveId ?? crypto.randomUUID() : "none";
  if (edit && !edit.saveId) await idbSet<SavedEdit>(editKey(photoId), { ...edit, saveId });
  const mark = { saveId, branches: Boolean(edit?.branches?.length) };
  marks.set(photoId, mark);
  return mark;
}

/** The record's states by identity, or nothing if the history has steps the
 *  timeline doesn't (an op-log resume's). */
function statesOf(line: Timeline | null, edit: { undoStack: unknown[]; redoStack: unknown[] }, load: number): StoredMark["states"] {
  if (!line || line.undo.length !== edit.undoStack.length || line.redo.length !== edit.redoStack.length) return undefined;
  const refs = new Map<number, StateRef>([[line.now, "now"]]);
  line.undo.forEach(([node], i) => refs.set(node, `u${i}`));
  line.redo.forEach(([node], i) => refs.set(node, `r${i}`));
  return { load, refs };
}

/** Put the quick save over the full one it was written beside, with the steps
 *  of it that were still in the history. Where that isn't known, all its undo
 *  steps and its own document are, and its redo steps are not offered. */
function withLiveEdit(edit: SavedEdit | undefined, live: LiveEdit | undefined): SavedEdit | null {
  if (!live || live.base !== (edit ? edit.saveId : "none")) return edit ?? null;
  if (!edit) return live.edit;
  if (!live.steps) {
    return { ...live.edit, undoStack: [...edit.undoStack, asStep(edit, live.label)], redoStack: [] };
  }
  const step = ([ref, label]: [StateRef, string]): SnapEntry => {
    if (ref === "now") return asStep(edit, label);
    return { ...(ref[0] === "u" ? edit.undoStack : edit.redoStack)[Number(ref.slice(1))]!, label };
  };
  return { ...live.edit, undoStack: live.steps.undo.map(step), redoStack: live.steps.redo.map(step) };
}

/** A saved document as an undo step of a newer one. */
function asStep(edit: SavedEdit, label: string): SnapEntry {
  return {
    png: edit.canvasPng,
    label,
    ...(edit.exportQuality === undefined ? {} : { exportQuality: edit.exportQuality }),
    annotations: edit.annotations ?? [],
    ...(edit.layers ? { layers: edit.layers, activeLayerId: edit.activeLayerId } : {}),
    ...(edit.frame ? { frame: edit.frame } : {}),
  };
}

/** Is the engine free to be captured for `photoId`? Says why not in Diagnostics. */
function mayCapture(photoId: string): boolean {
  // Ahead of export_png() on purpose: a refused save should cost nothing, and
  // encoding a full canvas we are about to discard is the expensive part.
  if (!engineHolds(photoId)) {
    logDiagnostic(
      "CONSOLE",
      `Save refused: engine holds ${getEngineDocument() ?? "nothing"}, not ${photoId}`,
    );
    return false;
  }

  // A typed number draft is on the canvas (previewed, not yet decided by
  // Enter, blur or Escape): this capture would store pixels the user may still
  // Escape (CodeRabbit on #594). Checked HERE, with nothing awaited between it
  // and the capture call, because the engine port is FIFO and the field sets
  // the flag before it sends its preview: a draft that opens after this line
  // queues behind the capture. A check any earlier (the flush, before its turn
  // in the engine queue) leaves a window. Quiet, like the ownership refusal;
  // the session keeps the photo unsaved and saves once the draft is decided.
  if (draftState().open) {
    logDiagnostic("CONSOLE", `Save deferred: a typed number draft is open (${photoId})`);
    return false;
  }
  return true;
}

/**
 * Save the document without its undo steps, soon after an edit (ADR-129). The
 * full save is what restores undo and it replaces this; this is for the page
 * that closes before it runs. False when nothing was written.
 */
export async function saveLiveEdit(
  photoId: string,
  toolRef: RefObject<ImageHorseTool | null>,
): Promise<boolean> {
  const t = toolRef.current;
  if (!t || typeof t.capture_live !== "function") return false; // an older wasm
  await storedMark(photoId);
  const load = engineDocumentLoads();
  const json = await t.history_timeline_json();
  if (!mayCapture(photoId)) return false; // nothing awaited between this and the capture
  const frame = await t.capture_live();
  // An edit or an undo landed in between: it has asked for a save of its own.
  if ((await t.history_timeline_json()) !== json) return false;
  const line = JSON.parse(json) as Timeline;
  const mark = marks.get(photoId);
  if (!mark) return false; // deleted while this read
  // Time Machine branches are only in the full save, and this can't say what
  // became of them. Left to it, a photo with some is as safe as before.
  if (mark.branches || line.branches > 0) return false;
  const refs = mark.states?.load === load ? mark.states.refs : null;
  const kept = (steps: [number, string][]) =>
    steps.flatMap(([node, label]): [StateRef, string][] => (refs!.has(node) ? [[refs!.get(node)!, label]] : []));
  await idbSet<LiveEdit>(liveKey(photoId), {
    edit: decodeCapture(frame) as SavedEdit,
    base: mark.saveId,
    label: line.undo[line.undo.length - 1]?.[1] ?? "",
    ...(refs ? { steps: { undo: kept(line.undo), redo: kept(line.redo) } } : {}),
  });
  return true;
}

/**
 * Snapshot the current WASM canvas + full undo/redo history and persist it
 * under `edit-<photoId>` in IndexedDB. Each history snapshot is PNG-encoded
 * to keep storage compact.
 *
 * Returns whether the archive was actually written. `false` means either there
 * was no engine to read or the OWNERSHIP GUARD refused — the engine was holding
 * a different photo's document, so writing it under `photoId` would have
 * corrupted that photo's archive (see lib/engineDocument.ts for the measured
 * sequence). Callers with a second persistence leg — the Convex upload in
 * `hooks/useEditPersistence` — must gate it on this, or they will push the
 * wrong pixels to the cloud after the local write was correctly refused.
 *
 * A refusal is deliberately quiet: no toast, no throw. It means the user's work
 * is still safe in the engine and the save will land under the right id once
 * the document catches up, which is not an event worth interrupting anyone for.
 * The Diagnostics line is there so it is never invisible.
 */
export async function savePhotoEdit(
  photoId: string,
  toolRef: RefObject<ImageHorseTool | null>,
): Promise<boolean> {
  const t = toolRef.current;
  if (!t) return false;

  // Which steps this save holds, for the quick saves after it. Only if nothing
  // moved while it was captured.
  const load = engineDocumentLoads();
  const named = typeof t.history_timeline_json === "function";
  const json = named ? await t.history_timeline_json() : null;

  if (!mayCapture(photoId)) return false; // nothing awaited between this and the capture

  // ONE call, not eighteen. ADR-024 Stage 3.5 — see `decodeCapture` above for
  // why the sequence was removed rather than converted call-by-call. The whole
  // document is read while the engine cannot change, which is the property the
  // old run of separate reads had only by virtue of being synchronous.
  const {
    archiveVersion,
    canvasW,
    canvasH,
    exportQuality,
    canvasPng,
    undoStack,
    redoStack,
    annotations,
    shapes,
    layers,
    activeLayerId,
    branches,
    frame,
  } = decodeCapture(await t.capture_state());
  const line = json !== null && (await t.history_timeline_json()) === json ? (JSON.parse(json) as Timeline) : null;

  await putEdit(photoId, {
    ...(archiveVersion ? { archiveVersion } : {}),
    // Only when held: with the Beta off the record is exactly what it was.
    ...(branches ? { branches } : {}),
    ...(frame ? { frame } : {}),
    canvasW,
    canvasH,
    exportQuality,
    canvasPng,
    undoStack,
    redoStack,
    annotations,
    shapes,
    layers,
    activeLayerId,
  }, statesOf(line, { undoStack, redoStack }, load));
  return true;
}

/** Store an opened online backup in this browser, so the edit is here the next
 *  time, signed in or not. The autosave won't: with no undo steps the photo
 *  reads as having nothing to save. */
export async function keepBackupLocally(photoId: string, backup: SavedEdit): Promise<void> {
  const { stepsElsewhere: _flag, ...edit } = backup;
  await putEdit(photoId, edit);
}

/** Return the persisted edit for a photo, or null if none exists. */
export async function loadPhotoEdit(photoId: string): Promise<SavedEdit | null> {
  const edit = await idbGet<SavedEdit>(editKey(photoId));
  const newest = withLiveEdit(edit, await idbGet<LiveEdit>(liveKey(photoId)));
  delete newest?.saveId; // the store's own, of no use outside it
  return newest;
}

/** Remove the persisted edit for a photo (e.g. when the photo is deleted). */
export async function deletePhotoEdit(photoId: string): Promise<void> {
  marks.delete(photoId);
  await idbReplace([editKey(photoId), liveKey(photoId)]);
}

/** Copy a photo's persisted edit onto a new photo id (gallery Duplicate). The
 *  stored archive — canvas + undo/redo snapshots produced by Rust's
 *  `export_png` — is structure-cloned as-is, so no re-encode is needed. No-op
 *  when the source has no saved edit (a pristine original). */
export async function copyPhotoEdit(srcId: string, destId: string): Promise<void> {
  const edit = await loadPhotoEdit(srcId);
  if (edit) await putEdit(destId, edit);
}

/** Wipe all persisted edits (e.g. Delete All). */
export async function clearAllEdits(): Promise<void> {
  marks.clear();
  await idbClear();
}
