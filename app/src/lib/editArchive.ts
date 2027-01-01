import { giveFrames, readFrames, writeFrames, type DocFrame } from "./docFrame";
import { logDiagnostic } from "./diagnosticsLog";
import { hasLayerStyles, readLayerStyles, readStyle, writeLayerStyles, type MaskList } from "./layerStyles";
import { parseSnapshotAnnotations, parseShapes, type SavedBranch, type SavedEdit, type SnapEntry, type PersistedAnnotation, type PersistedShape, type PersistedLayer } from "./editPersistence";

// ── Archive encoding ───────────────────────────────────────────────────────
// Packs canvas + full undo/redo history into a single binary blob so one
// Convex storage upload preserves everything, matching IDB behavior.
//
// Format (all little-endian u32; the full layout is in ADR-112):
//   magic(4) version(4) [compat(4), v7+] canvas_w(4) canvas_h(4)
//   canvas_png_len(4) canvas_png(...)
//   undo_count(4)  { label png annotations_json } × N
//   redo_count(4)  { label png annotations_json } × N
//   annotations_json shapes_json  layer stack  active_id  qualities
//   [v6 + trailer] trailer_magic(4) compat(4)              -- what this writes
//   [v7+, or after the trailer] section_count(4) { tag(4) len(4) bytes } × N
//                                                         -- "STEP": step layers
//                                                         -- "MASK": masks and
//                                                            Color Overlays
//                                                         -- "BRCH": Time Machine
//                                                            branches (ADR-113)
//                                                         -- "FRAM": where the opened
//                                                            file sits (ADR-127)

const MAGIC = 0x49485354; // "IHST"
/** v3 appends a per-snapshot annotations JSON blob after each PNG so
 *  per-step text overlays survive cross-session reload. v4 appends a
 *  trailing current-state shapes JSON blob (live shape/arrow overlay).
 *  v5 appends the full layer stack (per layer: id, name, visible, opacity,
 *  pixel PNG, text+shape overlay JSON) plus the active layer id, so layers
 *  survive reload. Older archives are still loadable; missing data (shapes,
 *  layers) comes back empty / collapses to a single layer. */
// ADR-031: v6 appends current and per-snapshot quality; v1–v5 remain readable.
//
// ADR-112: v7 puts a `compat` word after the version (the oldest reader that
// can read this archive), keeps the v6 body byte for byte, and ends with a
// SECTION TABLE: `count { tag len bytes }`. Its one section, STEP, gives each
// undo/redo step its own layer stack (pixels, texts with their ids, shapes),
// in the live layer stack's encoding, with the pixels pooled so a PNG that
// several steps share is stored once. A reader skips a section it doesn't
// know; a reader older than `compat` refuses the archive ("newer version").
//
// ADR-112 §4 (1b): the writer still writes VERSION 6, with the same section
// table as a TRAILER after the v6 body, behind its own magic word. v9.84's
// reader stops after the v6 qualities and never looks further, so a build
// rolled back to v9.84 opens every archive this one wrote, with today's
// flattened undo, instead of "Unknown archive version" and no edit. Both
// layouts are read here; switching the writer to v7 is WRITE_VERSION = 7, once
// rolling back past this build is no longer a real option.
/** The newest archive version this build reads. */
const VERSION = 7;
/** The version this build writes: 6 + trailer (ADR-112 §4, 1b). */
const WRITE_VERSION: 6 | 7 = 6;
/** The oldest reader that can read what this writer writes: for v7 the whole
 *  archive, for the trailer the trailer's sections (the v6 body before it is
 *  readable by every v6 reader). */
const COMPAT = 7;
/** Starts the v6 trailer: bytes "IHTX". Anything else after a v6 body is not a
 *  trailer, and the archive reads as plain v6. */
const TRAILER_MAGIC = 0x58544849;
/** "STEP": per-step layer stacks. */
const TAG_STEP = 0x50455453;
/** "MASK": each layer's mask and Color Overlay, live and in every step, in
 *  `layerStyles.ts`' layout. Written only when some layer has one, so an
 *  archive without them is byte for byte what it was. A reader that doesn't
 *  know the tag skips it and opens the photo without them, as before; no
 *  `COMPAT` bump. */
const TAG_MASK = 0x4b53414d;
/** "BRCH": Time Machine branches (ADR-113, the `history-forks` Beta), each
 *  step a STEP record against the same pool. Written only when there are
 *  branches, which is never with the Beta off, so an archive without them is
 *  byte for byte what it was. A reader without the tag skips it and opens the
 *  photo without its branches (ADR-118); no `COMPAT` bump (ADR-113, amended
 *  12-17). Layout at `encodeBranchSection`. */
const TAG_BRCH = 0x48435242;
/** "FRAM": where the opened file sits (ADR-127), one box for the canvas, one
 *  for each undo then redo step, one for each branch step, in `docFrame.ts`'
 *  layout. Written only when some document has one. Always last, so a BRCH
 *  section is where it was. A reader without the tag skips it and exports the
 *  photo trimmed (ADR-118); no `COMPAT` bump. */
const TAG_FRAM = 0x4d415246;
/** `png_ref` meaning "this step's own composite PNG" (one layer, no overlays:
 *  the same pixels, so they are not stored twice). */
const SAME_AS_COMPOSITE = 0xffffffff;
/** A BRCH step's `composite` the archive doesn't hold yet: its PNG follows. */
const NEW_COMPOSITE = 0xffffffff;

/** The STEP section's PNG pool, by identity, for the BRCH section to share. */
interface PngPool {
  pngs: Uint8Array[];
  at: Map<Uint8Array, number>;
}
const enc = new TextEncoder();
const dec = new TextDecoder();

export function encodeArchive(
  canvasW: number,
  canvasH: number,
  canvasPng: Uint8Array,
  undoStack: SnapEntry[],
  redoStack: SnapEntry[],
  annotationsJson: string,
  shapesJson: string,
  layers: PersistedLayer[],
  activeLayerId: number,
  exportQuality: number = 75,
  /** The Time Machine branches (ADR-113). Absent or empty: no BRCH section,
   *  and the archive is byte for byte what it was. */
  branches?: SavedBranch[],
  /** Where the opened file sits (ADR-127); the steps carry their own. */
  frame?: DocFrame,
): Uint8Array {
  const labelBytes = (s: string) => enc.encode(s);
  const annBytes = enc.encode(annotationsJson);
  const shapesBytes = enc.encode(shapesJson);
  // Pre-encode per-snapshot annotation JSON to avoid double work.
  const undoAnnBytes = undoStack.map((s) =>
    enc.encode(s.annotations ? JSON.stringify(s.annotations) : "[]"),
  );
  const redoAnnBytes = redoStack.map((s) =>
    enc.encode(s.annotations ? JSON.stringify(s.annotations) : "[]"),
  );
  // Pre-encode per-layer name + overlay JSON.
  const layerNameBytes = layers.map((l) => enc.encode(l.name));
  const layerAnnBytes = layers.map((l) => enc.encode(JSON.stringify(l.annotations ?? [])));
  const layerShapeBytes = layers.map((l) => enc.encode(JSON.stringify(l.shapes ?? [])));

  let size = 4 + 4 + 4 + 4 + 4 + 4 + canvasPng.length + 4 + 4;
  for (let i = 0; i < undoStack.length; i++) {
    size += 4 + labelBytes(undoStack[i].label).length + 4 + undoStack[i].png.length + 4 + undoAnnBytes[i].length;
  }
  for (let i = 0; i < redoStack.length; i++) {
    size += 4 + labelBytes(redoStack[i].label).length + 4 + redoStack[i].png.length + 4 + redoAnnBytes[i].length;
  }
  size += 4 + annBytes.length; // trailing current-state annotations JSON
  size += 4 + shapesBytes.length; // trailing current-state shapes JSON (v4)
  // v5 layer stack: count(4) + per layer + active id(4).
  size += 4;
  for (let i = 0; i < layers.length; i++) {
    size += 4 // id
      + 4 + layerNameBytes[i].length // name
      + 4 // visible (u32)
      + 8 // opacity (f64)
      + 4 + layers[i].png.length // pixel PNG
      + 4 + layerAnnBytes[i].length // text overlays JSON
      + 4 + layerShapeBytes[i].length; // shape overlays JSON
  }
  size += 4; // active layer id

  size += 4 * (1 + undoStack.length + redoStack.length); // v6 qualities
  const steps = [...undoStack, ...redoStack];
  const pool: PngPool = { pngs: [], at: new Map() };
  const maskList: MaskList = { masks: [], at: new Map() };
  const stepSection = encodeStepSection(steps, pool);
  const maskSection = hasLayerStyles(layers, steps) ? writeLayerStyles(layers, steps, maskList) : null;
  const branchSection = branches && branches.length > 0
    ? encodeBranchSection(branches, pool, maskList, [canvasPng, ...steps.map((s) => s.png)])
    : null;
  const frames = [frame, ...[...steps, ...(branches ?? []).flatMap((b) => b.steps)].map((s) => s.frame)];
  const w = partsWriter();
  if (frames.some(Boolean)) writeFrames(w.u32, frames);
  const frameSection = frames.some(Boolean) ? w.join() : null;
  // The compat word is in the header sum above; v6 + trailer writes it in the
  // trailer instead, after the trailer's magic.
  if (WRITE_VERSION < 7) size += 4; // trailer magic
  size += 4; // section count
  if (stepSection) size += 4 + 4 + stepSection.length;
  if (maskSection) size += 4 + 4 + maskSection.length;
  if (branchSection) size += 4 + 4 + branchSection.length;
  if (frameSection) size += 4 + 4 + frameSection.length;
  const buf = new ArrayBuffer(size);
  const view = new DataView(buf);
  const u8 = new Uint8Array(buf);
  let pos = 0;

  const w32 = (v: number) => { view.setUint32(pos, v, true); pos += 4; };
  const wf64 = (v: number) => { view.setFloat64(pos, v, true); pos += 8; };
  const wb  = (b: Uint8Array) => { u8.set(b, pos); pos += b.length; };
  const wstr = (s: string) => { const b = labelBytes(s); w32(b.length); wb(b); };
  const wbytes = (b: Uint8Array) => { w32(b.length); wb(b); };

  w32(MAGIC); w32(WRITE_VERSION);
  if (WRITE_VERSION >= 7) w32(COMPAT);
  w32(canvasW); w32(canvasH);
  w32(canvasPng.length); wb(canvasPng);

  w32(undoStack.length);
  for (let i = 0; i < undoStack.length; i++) {
    wstr(undoStack[i].label);
    w32(undoStack[i].png.length); wb(undoStack[i].png);
    w32(undoAnnBytes[i].length); wb(undoAnnBytes[i]);
  }

  w32(redoStack.length);
  for (let i = 0; i < redoStack.length; i++) {
    wstr(redoStack[i].label);
    w32(redoStack[i].png.length); wb(redoStack[i].png);
    w32(redoAnnBytes[i].length); wb(redoAnnBytes[i]);
  }

  w32(annBytes.length); wb(annBytes);
  w32(shapesBytes.length); wb(shapesBytes);

  // v5 layer stack.
  w32(layers.length);
  for (let i = 0; i < layers.length; i++) {
    w32(layers[i].id);
    wbytes(layerNameBytes[i]);
    w32(layers[i].visible ? 1 : 0);
    wf64(layers[i].opacity);
    w32(layers[i].png.length); wb(layers[i].png);
    wbytes(layerAnnBytes[i]);
    wbytes(layerShapeBytes[i]);
  }
  w32(activeLayerId);
  w32(exportQuality);
  for (const snapshot of undoStack) w32(snapshot.exportQuality ?? 75);
  for (const snapshot of redoStack) w32(snapshot.exportQuality ?? 75);

  // The section table: v7's tail, or the v6 trailer (magic, compat, table).
  if (WRITE_VERSION < 7) { w32(TRAILER_MAGIC); w32(COMPAT); }
  w32((stepSection ? 1 : 0) + (maskSection ? 1 : 0) + (branchSection ? 1 : 0) + (frameSection ? 1 : 0));
  if (stepSection) {
    w32(TAG_STEP);
    wbytes(stepSection);
  }
  // After STEP: the steps' layers it names are read first.
  if (maskSection) {
    w32(TAG_MASK);
    wbytes(maskSection);
  }
  // After both: it names the pool and the masks they wrote.
  if (branchSection) {
    w32(TAG_BRCH);
    wbytes(branchSection);
  }
  // Last: it counts the branch steps too.
  if (frameSection) {
    w32(TAG_FRAM);
    wbytes(frameSection);
  }

  return u8;
}

/** Little-endian parts, joined at the end: what the section encoders build. */
function partsWriter() {
  const parts: Uint8Array[] = [];
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    parts.push(b);
  };
  const f64 = (v: number) => {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setFloat64(0, v, true);
    parts.push(b);
  };
  const bytes = (b: Uint8Array) => {
    u32(b.length);
    parts.push(b);
  };
  const str = (v: string) => bytes(enc.encode(v));
  const join = () => {
    const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
    let o = 0;
    for (const b of parts) {
      out.set(b, o);
      o += b.length;
    }
    return out;
  };
  return { u32, f64, bytes, str, join };
}

/** The BRCH section (ADR-113 §1-2):
 *
 *    step_pool_base(4) mask_base(4)   -- the STEP pool's and the MASK list's
 *                                        sizes, which this continues
 *    pool_count(4) { png } × K        -- its own PNGs: pool slots base..
 *    mask_count(4) { gray_png } × J   -- its own masks: mask slots base..
 *    branch_count(4) {                -- age order, oldest first
 *      label fork_kind(4) fork_index(4)
 *      step_count(4) {                -- oldest first
 *        label composite(4) [png if NEW_COMPOSITE] annotations_json
 *        export_quality(4)
 *        layer_count(4) { id(4) name visible(4) opacity(f64) png_ref(4)
 *                         texts_json shapes_json style } × n
 *        active_layer_id(4)
 *      } × n
 *    } × N
 *
 *  `composite` indexes the archive's composites: the canvas, then each undo
 *  step's, then each redo step's, then each NEW one here in order. `png_ref`
 *  is a pool slot or SAME_AS_COMPOSITE, as in STEP; `style` is
 *  `layerStyles`'. So a branch step whose pixels the archive holds stores
 *  none (§1: the same pool). Everything is by identity: the capture and the
 *  reader hand the same object to every place the same pixels are. */
function encodeBranchSection(
  branches: SavedBranch[],
  pool: PngPool,
  maskList: MaskList,
  composites: Uint8Array[],
): Uint8Array {
  const stepPoolBase = pool.pngs.length;
  const maskBase = maskList.masks.length;
  const compositeAt = new Map<Uint8Array, number>();
  composites.forEach((c, i) => {
    if (!compositeAt.has(c)) compositeAt.set(c, i);
  });
  let composite_count = composites.length;
  const pngRef = (step: SnapEntry, p: Uint8Array) => {
    if (p === step.png) return SAME_AS_COMPOSITE;
    let i = pool.at.get(p);
    if (i === undefined) {
      i = pool.pngs.length;
      pool.pngs.push(p);
      pool.at.set(p, i);
    }
    return i;
  };
  const maskRef = (m: Uint8Array | undefined) => {
    if (!m) return 0xffffffff;
    let i = maskList.at.get(m);
    if (i === undefined) {
      i = maskList.masks.length;
      maskList.masks.push(m);
      maskList.at.set(m, i);
    }
    return i;
  };
  const w = partsWriter();
  const body: Array<() => void> = [];
  for (const b of branches) {
    const steps = b.steps.map((step) => {
      const layers = step.layers ?? [];
      // Resolved now, so the section's own pool and masks are complete
      // before the steps that name them are written.
      const refs = layers.map((l) => [pngRef(step, l.png), maskRef(l.mask)] as const);
      let composite = compositeAt.get(step.png);
      const isNew = composite === undefined;
      if (isNew) {
        composite = composite_count++;
        compositeAt.set(step.png, composite);
      }
      return { step, layers, refs, composite: composite!, isNew };
    });
    body.push(() => {
      w.str(b.label);
      w.u32(b.fork.kind);
      w.u32(b.fork.index);
      w.u32(steps.length);
      for (const { step, layers, refs, composite, isNew } of steps) {
        w.str(step.label);
        if (isNew) {
          w.u32(NEW_COMPOSITE);
          w.bytes(step.png);
        } else w.u32(composite);
        w.str(step.annotations ? JSON.stringify(step.annotations) : "[]");
        w.u32(step.exportQuality ?? 75);
        w.u32(layers.length);
        layers.forEach((l, i) => {
          w.u32(l.id);
          w.str(l.name);
          w.u32(l.visible ? 1 : 0);
          w.f64(l.opacity);
          w.u32(refs[i][0]);
          w.str(JSON.stringify(l.annotations ?? []));
          w.str(JSON.stringify(l.shapes ?? []));
          w.u32(refs[i][1]);
          const o = l.overlay;
          if (!o) w.u32(0);
          else {
            w.u32(1);
            w.u32(o.r);
            w.u32(o.g);
            w.u32(o.b);
            w.f64(o.opacity);
          }
        });
        w.u32(step.activeLayerId ?? layers[layers.length - 1]?.id ?? 0);
      }
    });
  }
  w.u32(stepPoolBase);
  w.u32(maskBase);
  w.u32(pool.pngs.length - stepPoolBase);
  for (const p of pool.pngs.slice(stepPoolBase)) w.bytes(p);
  w.u32(maskList.masks.length - maskBase);
  for (const m of maskList.masks.slice(maskBase)) w.bytes(m);
  w.u32(branches.length);
  for (const write of body) write();
  return w.join();
}

/** Read a BRCH section. Throws on a malformed one, or one that continues a
 *  pool or mask list this reader didn't read whole (a STEP or MASK section
 *  that failed): its slot numbers would name the wrong pixels. The caller
 *  then opens the photo without its branches. */
function decodeBranchSection(
  data: Uint8Array,
  pool: Uint8Array[] | undefined,
  masks: Uint8Array[] | undefined,
  composites: Uint8Array[],
): SavedBranch[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;
  const need = (n: number) => {
    if (pos + n > data.length) throw new Error("BRCH section truncated");
  };
  const u32 = () => { need(4); const v = view.getUint32(pos, true); pos += 4; return v; };
  const f64 = () => { need(8); const v = view.getFloat64(pos, true); pos += 8; return v; };
  const bytes = () => { const n = u32(); need(n); const v = data.slice(pos, pos + n); pos += n; return v; };
  const str = () => dec.decode(bytes());

  const poolBase = u32();
  const maskBase = u32();
  if (poolBase !== (pool?.length ?? 0) || maskBase !== (masks?.length ?? 0)) {
    throw new Error(`BRCH continues a pool of ${poolBase} and ${maskBase} masks; this read has ${pool?.length ?? 0} and ${masks?.length ?? 0}`);
  }
  const allPngs = [...(pool ?? [])];
  const allMasks = [...(masks ?? [])];
  const all = [...composites];
  for (let i = 0, n = u32(); i < n; i++) allPngs.push(bytes());
  for (let i = 0, n = u32(); i < n; i++) allMasks.push(bytes());
  const out: SavedBranch[] = [];
  for (let b = 0, n = u32(); b < n; b++) {
    const label = str();
    const fork = { kind: u32(), index: u32() };
    const steps: SnapEntry[] = [];
    for (let s = 0, m = u32(); s < m; s++) {
      const stepLabel = str();
      const ref = u32();
      let png: Uint8Array | undefined;
      if (ref === NEW_COMPOSITE) {
        png = bytes();
        all.push(png);
      } else png = all[ref];
      if (!png) throw new Error(`BRCH names composite ${ref}, the archive has ${all.length}`);
      const step: SnapEntry = { png, label: stepLabel, annotations: parseSnapshotAnnotations(str()) };
      step.exportQuality = u32();
      const layers: PersistedLayer[] = [];
      for (let i = 0, k = u32(); i < k; i++) {
        const id = u32();
        const name = str();
        const visible = u32() !== 0;
        const opacity = f64();
        const pref = u32();
        const lpng = pref === SAME_AS_COMPOSITE ? png : allPngs[pref];
        if (!lpng) throw new Error(`BRCH names pooled PNG ${pref}, the pool has ${allPngs.length}`);
        const layer: PersistedLayer = {
          id, name, visible, opacity, png: lpng,
          annotations: parseSnapshotAnnotations(str()),
          shapes: parseShapes(str()),
        };
        const style = readStyle({ u32, f64, bytes }, allMasks);
        if (style.mask) layer.mask = style.mask;
        if (style.overlay) layer.overlay = style.overlay;
        layers.push(layer);
      }
      const active = u32();
      if (layers.length > 0) {
        step.layers = layers;
        step.activeLayerId = active;
      }
      steps.push(step);
    }
    out.push({ label, fork, steps });
  }
  return out;
}

/** The branches whose fork is in this record's history (ADR-113 §2): an
 *  undo or redo step it holds, the live document, or a step of another
 *  branch kept here. Any other is dropped, with every branch that hangs
 *  inside it, and the kept ones' branch-step positions are renumbered to
 *  count through the kept branches only. Never guessed: a dropped fork is
 *  not moved to the nearest step. */
function branchesInHistory(branches: SavedBranch[], undoCount: number, redoCount: number): SavedBranch[] {
  const starts: number[] = [];
  let total = 0;
  for (const b of branches) {
    starts.push(total);
    total += b.steps.length;
  }
  const owner = (i: number) => branches.findIndex((b, j) => i >= starts[j] && i < starts[j] + b.steps.length);
  const keep = branches.map((b) => {
    if (b.steps.length === 0) return false;
    const { kind, index } = b.fork;
    if (kind === 0) return index < undoCount;
    if (kind === 1) return index < redoCount;
    return kind === 2;
  });
  // Branch-step forks: kept once the branch they hang inside is, to a fixpoint.
  for (let moved = true; moved; ) {
    moved = false;
    branches.forEach((b, j) => {
      if (keep[j] || b.fork.kind !== 3 || b.steps.length === 0) return;
      const o = owner(b.fork.index);
      if (o >= 0 && o !== j && keep[o]) {
        keep[j] = true;
        moved = true;
      }
    });
  }
  const newStart: number[] = [];
  let at = 0;
  branches.forEach((b, j) => {
    newStart.push(at);
    if (keep[j]) at += b.steps.length;
  });
  return branches
    .map((b, j) => {
      if (!keep[j]) return null;
      if (b.fork.kind !== 3) return b;
      const o = owner(b.fork.index);
      return { ...b, fork: { kind: 3, index: newStart[o] + (b.fork.index - starts[o]) } };
    })
    .filter((b): b is SavedBranch => b !== null);
}

/** The STEP section, or null when no step carries layers (then the archive
 *  has no sections, and every step reads back as today's flattened step).
 *  `shared` is filled with the section's pool, for the BRCH section. */
function encodeStepSection(steps: SnapEntry[], shared: PngPool): Uint8Array | null {
  if (!steps.some((s) => s.layers && s.layers.length > 0)) return null;
  // Pool by identity: the capture and the reader both hand the SAME object to
  // every step whose pixels are the same, so identity is the dedup.
  const { pngs: pool, at } = shared;
  const ref = (step: SnapEntry, p: Uint8Array) => {
    if (p === step.png) return SAME_AS_COMPOSITE;
    let i = at.get(p);
    if (i === undefined) {
      i = pool.length;
      pool.push(p);
      at.set(p, i);
    }
    return i;
  };
  const parts: Uint8Array[] = [];
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    parts.push(b);
  };
  const f64 = (v: number) => {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setFloat64(0, v, true);
    parts.push(b);
  };
  const bytes = (b: Uint8Array) => {
    u32(b.length);
    parts.push(b);
  };
  const str = (v: string) => bytes(enc.encode(v));

  const body: Array<() => void> = [];
  for (const step of steps) {
    const layers = step.layers ?? [];
    const refs = layers.map((l) => ref(step, l.png));
    body.push(() => {
      u32(layers.length);
      layers.forEach((l, i) => {
        u32(l.id);
        str(l.name);
        u32(l.visible ? 1 : 0);
        f64(l.opacity);
        u32(refs[i]);
        str(JSON.stringify(l.annotations ?? []));
        str(JSON.stringify(l.shapes ?? []));
      });
      u32(step.activeLayerId ?? layers[layers.length - 1]?.id ?? 0);
    });
  }
  u32(pool.length);
  for (const p of pool) bytes(p);
  for (const write of body) write();

  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of parts) {
    out.set(b, o);
    o += b.length;
  }
  return out;
}

/** Read a STEP section into the steps, in place, and return its pool (the
 *  BRCH section continues it). Throws on a malformed section; the caller
 *  then leaves every step flattened. */
function decodeStepSection(data: Uint8Array, steps: SnapEntry[]): Uint8Array[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;
  const r32 = () => { const v = view.getUint32(pos, true); pos += 4; return v; };
  const rf64 = () => { const v = view.getFloat64(pos, true); pos += 8; return v; };
  const rb = (n: number) => {
    if (pos + n > data.length) throw new Error("STEP section truncated");
    const v = data.slice(pos, pos + n); pos += n; return v;
  };
  const rstr = () => dec.decode(rb(r32()));

  const pool: Uint8Array[] = [];
  const poolCount = r32();
  for (let i = 0; i < poolCount; i++) pool.push(rb(r32()));
  const out: Array<{ layers: PersistedLayer[]; active: number }> = [];
  for (const step of steps) {
    const n = r32();
    const layers: PersistedLayer[] = [];
    for (let i = 0; i < n; i++) {
      const id = r32();
      const name = rstr();
      const visible = r32() !== 0;
      const opacity = rf64();
      const ref = r32();
      const png = ref === SAME_AS_COMPOSITE ? step.png : pool[ref];
      if (!png) throw new Error(`STEP section: no pooled PNG ${ref}`);
      const annotations = parseSnapshotAnnotations(rstr());
      const shapes = parseShapes(rstr());
      layers.push({ id, name, visible, opacity, png, annotations, shapes });
    }
    out.push({ layers, active: r32() });
  }
  // Only now, with the whole section read, do the steps change.
  steps.forEach((step, i) => {
    if (out[i].layers.length === 0) return;
    step.layers = out[i].layers;
    step.activeLayerId = out[i].active;
  });
  return pool;
}

/** Read a FRAM section onto the canvas and the steps. The branch steps' boxes
 *  come last, and are used only when BRCH read whole. */
function decodeFrameSection(
  data: Uint8Array,
  docs: Array<{ frame?: DocFrame }>,
  branchSteps: SnapEntry[],
): void {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;
  const frames = readFrames(() => {
    if (pos + 4 > data.length) throw new Error("FRAM section truncated");
    const v = view.getUint32(pos, true);
    pos += 4;
    return v;
  });
  const extra = frames.slice(docs.length);
  giveFrames(docs, frames.slice(0, docs.length));
  if (extra.length === branchSteps.length) giveFrames(branchSteps, extra);
}

/** Read a MASK section onto the live layers and the steps' layers. One that
 *  won't read is dropped on its own, said once: the photo then opens without
 *  its masks and overlays, as every archive before the section did, and keeps
 *  its pixels and its undo steps. */
function decodeMaskSection(data: Uint8Array, live: PersistedLayer[] | undefined, steps: SnapEntry[]): Uint8Array[] | undefined {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;
  const need = (n: number) => {
    if (pos + n > data.length) throw new Error("MASK section truncated");
  };
  try {
    return readLayerStyles(
      {
        u32: () => { need(4); const v = view.getUint32(pos, true); pos += 4; return v; },
        f64: () => { need(8); const v = view.getFloat64(pos, true); pos += 8; return v; },
        bytes: () => {
          need(4);
          const n = view.getUint32(pos, true);
          pos += 4;
          need(n);
          const v = data.slice(pos, pos + n);
          pos += n;
          return v;
        },
      },
      live,
      steps,
    );
  } catch (e) {
    logDiagnostic("CONVEX_DB", `Archive MASK section didn't read (${(e as Error).message}); opening without masks and overlays.`);
    return undefined;
  }
}

/** The 8-byte PNG signature. The ONLY thing that makes a non-archive blob a
 *  legitimate legacy single-PNG edit rather than corruption. */
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function looksLikePng(data: Uint8Array): boolean {
  return data.byteLength >= 8 && PNG_MAGIC.every((b, i) => data[i] === b);
}

/** What `readArchive` found. `newer` means the archive was written by a
 *  newer version of Image Horse that this one can't read: nothing was read,
 *  and the bytes are untouched. `sectionsAt` is the byte offset of the
 *  section table, v7's or the v6 trailer's (for tooling and tests; absent
 *  when there is none). */
export type ArchiveRead =
  | { kind: "ok"; edit: SavedEdit; sectionsAt?: number }
  | { kind: "newer"; version: number };

/** The error `decodeArchive` throws for a `newer` archive. */
class ArchiveTooNewError extends Error {
  constructor(readonly version: number) {
    super(`This edit was made by a newer version of Image Horse (archive v${version}); this version reads up to v${VERSION}.`);
    this.name = "ArchiveTooNewError";
  }
}

/** Decode an archive, throwing on anything it can't read — a newer archive
 *  throws `ArchiveTooNewError`. Prefer `readArchive` where "newer" needs its
 *  own answer. */
export function decodeArchive(data: Uint8Array): SavedEdit {
  const r = readArchive(data);
  if (r.kind === "newer") throw new ArchiveTooNewError(r.version);
  return r.edit;
}

/** Decode an archive. Throws on corrupt bytes; a newer archive this build
 *  can't read is `{ kind: "newer" }`, not a throw. */
export function readArchive(data: Uint8Array): ArchiveRead {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let pos = 0;

  const r32  = () => { const v = view.getUint32(pos, true); pos += 4; return v; };
  const rf64 = () => { const v = view.getFloat64(pos, true); pos += 8; return v; };
  const rb   = (n: number) => { const v = data.slice(pos, pos + n); pos += n; return v; };
  const rstr = () => dec.decode(rb(r32()));

  if (r32() !== MAGIC) throw new Error("Invalid archive");
  const version = r32();
  if (version < 1) {
    throw new Error("Unknown archive version");
  }
  // v7+: the oldest reader that can read it. Newer than this build → refuse.
  const compat = version >= 7 ? r32() : version;
  if (version > VERSION && compat > VERSION) {
    return { kind: "newer", version };
  }

  const canvasW = r32();
  const canvasH = r32();
  const canvasPng = rb(r32());

  const undoStack: SnapEntry[] = [];
  const undoCount = r32();
  for (let i = 0; i < undoCount; i++) {
    const label = rstr();
    const png = rb(r32());
    let annotations: PersistedAnnotation[] | undefined;
    if (version >= 3) {
      annotations = parseSnapshotAnnotations(rstr());
    }
    undoStack.push({ png, label, annotations });
  }

  const redoStack: SnapEntry[] = [];
  const redoCount = r32();
  for (let i = 0; i < redoCount; i++) {
    const label = rstr();
    const png = rb(r32());
    let annotations: PersistedAnnotation[] | undefined;
    if (version >= 3) {
      annotations = parseSnapshotAnnotations(rstr());
    }
    redoStack.push({ png, label, annotations });
  }

  let annotations: PersistedAnnotation[] = [];
  if (version >= 2 && pos < data.length) {
    try {
      const annJson = rstr();
      if (annJson) annotations = JSON.parse(annJson) as PersistedAnnotation[];
    } catch {
      annotations = [];
    }
  }

  let shapes: PersistedShape[] = [];
  if (version >= 4 && pos < data.length) {
    try {
      shapes = parseShapes(rstr());
    } catch {
      shapes = [];
    }
  }

  let layers: PersistedLayer[] | undefined;
  let activeLayerId: number | undefined;
  if (version >= 5 && pos < data.length) {
    try {
      const layerCount = r32();
      const out: PersistedLayer[] = [];
      for (let i = 0; i < layerCount; i++) {
        const id = r32();
        const name = rstr();
        const visible = r32() !== 0;
        const opacity = rf64();
        const png = rb(r32());
        const lAnn = parseSnapshotAnnotations(rstr());
        const lShapes = parseShapes(rstr());
        out.push({ id, name, visible, opacity, png, annotations: lAnn, shapes: lShapes });
      }
      activeLayerId = r32();
      layers = out;
    } catch {
      layers = undefined;
    }
  }

  let exportQuality: number | undefined;
  if (version >= 6) {
    exportQuality = r32();
    for (const snapshot of undoStack) snapshot.exportQuality = r32();
    for (const snapshot of redoStack) snapshot.exportQuality = r32();
  }

  const edit: SavedEdit = {
    exportQuality,
    canvasW, canvasH, canvasPng, undoStack, redoStack, annotations, shapes,
    layers, activeLayerId,
  };
  if (version < 6) return { kind: "ok", edit };
  if (version === 6) {
    // Plain v6 (v9.84 and older) ends here. Anything after the body has to be
    // OUR trailer; otherwise it is ignored, as v9.84 ignores it, and said once.
    if (pos === data.length) return { kind: "ok", edit };
    if (pos + 12 > data.length || view.getUint32(pos, true) !== TRAILER_MAGIC) {
      logDiagnostic(
        "CONVEX_DB",
        `Archive v6 has ${data.length - pos} bytes after its body that aren't a trailer; reading it as plain v6 (flattened undo).`,
      );
      return { kind: "ok", edit };
    }
    const trailerCompat = view.getUint32(pos + 4, true);
    if (trailerCompat > VERSION) {
      // A newer build's trailer: its body is still v6 and fully read above.
      logDiagnostic(
        "CONVEX_DB",
        `Archive v6 trailer needs reader v${trailerCompat}; this build reads up to v${VERSION}. Reading it as plain v6 (flattened undo).`,
      );
      return { kind: "ok", edit };
    }
    pos += 8;
  }

  // The section table (v7's tail, or the v6 trailer's). A section this reader
  // doesn't know is skipped; a STEP section that won't read leaves the steps
  // flattened (today's steps) rather than failing the whole archive, the same
  // choice v5 made for layers. A table that breaks AFTER the STEP section has
  // read whole (a MASK section's length past the end) costs only what follows:
  // the steps keep their layers.
  edit.archiveVersion = 7;
  const sectionsAt = pos;
  let stepsRead = false;
  // What a BRCH section continues: the STEP pool and the MASK list as read.
  let pool: Uint8Array[] | undefined;
  let masks: Uint8Array[] | undefined;
  let branchSteps: SnapEntry[] = [];
  try {
    const count = r32();
    for (let i = 0; i < count; i++) {
      const tag = r32();
      const len = r32();
      if (pos + len > data.length) throw new Error("archive section truncated");
      const body = data.subarray(pos, pos + len);
      pos += len;
      if (tag === TAG_STEP) {
        pool = decodeStepSection(body, [...undoStack, ...redoStack]);
        stepsRead = true;
      } else if (tag === TAG_MASK) masks = decodeMaskSection(body, layers, [...undoStack, ...redoStack]);
      else if (tag === TAG_BRCH) {
        // Branches are the one thing a bad section may cost (ADR-118): the
        // photo, its steps and its masks are already read.
        try {
          const read = decodeBranchSection(body, pool, masks, [canvasPng, ...undoStack.map((s) => s.png), ...redoStack.map((s) => s.png)]);
          branchSteps = read.flatMap((b) => b.steps);
          const kept = branchesInHistory(read, undoStack.length, redoStack.length);
          if (kept.length < read.length) {
            logDiagnostic("CONVEX_DB", `Archive BRCH: ${read.length - kept.length} of ${read.length} branches fork from a step this archive doesn't hold; opening without them.`);
          }
          if (kept.length > 0) edit.branches = kept;
        } catch (e) {
          logDiagnostic("CONVEX_DB", `Archive BRCH section didn't read (${(e as Error).message}); opening without its branches.`);
        }
      } else if (tag === TAG_FRAM) {
        try {
          decodeFrameSection(body, [edit, ...undoStack, ...redoStack], branchSteps);
        } catch (e) {
          logDiagnostic("CONVEX_DB", `Archive FRAM section didn't read (${(e as Error).message}); the photo exports trimmed to what is drawn.`);
        }
      }
    }
  } catch (e) {
    if (stepsRead) {
      logDiagnostic("CONVEX_DB", `Archive section table ends early (${(e as Error).message}); keeping the steps it read.`);
    } else {
      for (const s of [...undoStack, ...redoStack]) {
        delete s.layers;
        delete s.activeLayerId;
      }
    }
  }
  return { kind: "ok", edit, sectionsAt };
}
