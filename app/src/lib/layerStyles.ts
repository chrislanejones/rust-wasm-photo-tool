// Layer masks and Color Overlays in the saved document: the engine capture's
// MASK trailer (capture v4, `src/capture.rs`) and the cloud archive's MASK
// section (`editArchive.ts`) have the same layout, read and written here.
//
// Before this, neither carried them: a mask or an overlay lasted only while
// the photo stayed loaded, and a reload or a switch to another photo and back
// gave the photo back without them (and every undo step with them).
//
// Layout (little-endian u32 unless noted):
//   mask_count { png } × M          -- each distinct mask once, 8-bit gray PNG
//   live_count { style } × N        -- the live layers, bottom → top
//   for each undo step, then each redo step:
//     layer_count { style } × n     -- that step's layers
//   style = mask_ref (0xFFFFFFFF = none)
//           has_overlay [ r g b opacity(f64) ]
import type { PersistedColorOverlay, PersistedLayer, SnapEntry } from "./editPersistence";

const NO_MASK = 0xffffffff;

/** The reads `readLayerStyles` needs, over whatever buffer the caller walks. */
export interface StyleReader {
  u32(): number;
  f64(): number;
  bytes(): Uint8Array;
}

export interface Style {
  mask?: Uint8Array;
  overlay?: PersistedColorOverlay;
}

/** One `style` (see the layout above), its mask out of `masks`. */
export function readStyle(r: StyleReader, masks: Uint8Array[]): Style {
  const ref = r.u32();
  const out: Style = {};
  if (ref !== NO_MASK) {
    const m = masks[ref];
    if (!m) throw new Error(`MASK block names mask ${ref}, it has ${masks.length}`);
    out.mask = m;
  }
  if (r.u32() !== 0) out.overlay = { r: r.u32(), g: r.u32(), b: r.u32(), opacity: r.f64() };
  return out;
}

/** Read a MASK trailer or section and put each style on its layer: `live`,
 *  then each step's `layers` in order. A mask several layers share is ONE
 *  `Uint8Array`, so the local record's structured clone stores it once.
 *  Nothing changes unless the whole block reads; a count that doesn't match
 *  the layers throws. Returns the block's mask list, which a branch block
 *  after it continues (ADR-113). */
export function readLayerStyles(r: StyleReader, live: PersistedLayer[] | undefined, steps: SnapEntry[]): Uint8Array[] {
  const masks: Uint8Array[] = [];
  const maskCount = r.u32();
  for (let i = 0; i < maskCount; i++) masks.push(r.bytes());
  const style = (): Style => readStyle(r, masks);
  const list = (layers: PersistedLayer[] | undefined, what: string): Array<[PersistedLayer, Style]> => {
    const n = r.u32();
    const have = layers?.length ?? 0;
    if (n !== have) throw new Error(`MASK block has ${n} styles for ${what}'s ${have} layers`);
    const out: Array<[PersistedLayer, Style]> = [];
    for (let i = 0; i < n; i++) out.push([layers![i], style()]);
    return out;
  };
  const pairs = list(live, "the live stack");
  steps.forEach((s, i) => pairs.push(...list(s.layers, `step ${i}`)));
  for (const [layer, s] of pairs) {
    if (s.mask) layer.mask = s.mask;
    if (s.overlay) layer.overlay = s.overlay;
  }
  return masks;
}

/** Whether any layer, live or in a step, has a mask or an overlay. */
export function hasLayerStyles(live: PersistedLayer[], steps: SnapEntry[]): boolean {
  const styled = (l: PersistedLayer) => Boolean(l.mask || l.overlay);
  return live.some(styled) || steps.some((s) => (s.layers ?? []).some(styled));
}

/** Masks listed once by identity: each one's slot in a MASK block's list. A
 *  BRCH section after the block continues the same list (ADR-113). */
export interface MaskList {
  masks: Uint8Array[];
  at: Map<Uint8Array, number>;
}

/** The MASK block for `live` and the steps' layers, `readLayerStyles`'
 *  layout. Masks are listed once by identity, the way the capture and the
 *  reader hand them out. `list`, when given, is filled with the block's
 *  masks, for a branch section to name. */
export function writeLayerStyles(
  live: PersistedLayer[],
  steps: SnapEntry[],
  list: MaskList = { masks: [], at: new Map() },
): Uint8Array {
  const { masks, at } = list;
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
  const ref = (m: Uint8Array | undefined) => {
    if (!m) return NO_MASK;
    let i = at.get(m);
    if (i === undefined) {
      i = masks.length;
      masks.push(m);
      at.set(m, i);
    }
    return i;
  };
  const stacks = [live, ...steps.map((s) => s.layers ?? [])];
  const refs = stacks.map((layers) => layers.map((l) => ref(l.mask)));
  u32(masks.length);
  for (const m of masks) {
    u32(m.length);
    parts.push(m);
  }
  stacks.forEach((layers, k) => {
    u32(layers.length);
    layers.forEach((l, i) => {
      u32(refs[k][i]);
      const o = l.overlay;
      if (!o) {
        u32(0);
        return;
      }
      u32(1);
      u32(o.r);
      u32(o.g);
      u32(o.b);
      f64(o.opacity);
    });
  });
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let o = 0;
  for (const b of parts) {
    out.set(b, o);
    o += b.length;
  }
  return out;
}
