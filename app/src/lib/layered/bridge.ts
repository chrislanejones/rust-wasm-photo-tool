// The ONLY code that moves a LayeredDocument in and out of the engine. Shared
// by the built-in PSD format (lib/psd) and format plugins (lib/plugins).
//
// A format plugin is bytes ⇄ LayeredDocument and nothing more (document.ts).
// Everything that touches `ImageHorseTool` for a layered format — reading the
// live stack out, rebuilding it from a file — is here, once, so a format adds
// a codec and not another copy of the restore dance (canvas size from the
// first pushed layer, bottom-first order, the active-layer fallback). PSD,
// format plugins and, since 12-16-2026, OpenRaster (lib/openraster) use it.
//
// ATOMIC CAPTURE (ADR-024). `capture_layer_stack` is one call for count,
// size and the layer list, so the document described here is one document.
// The per-layer `get_layer_png` reads that follow are separate awaits and are
// NOT covered by that — the open window ADR-024 ("b2") documents at length. A
// format inherits it and does not widen it.
//
// NO PHOTO LOAD LANDS IN THAT WINDOW. The engine proxy names no document, so
// a switch mid-capture made the later reads return the NEXT photo's layers,
// and a photo of the same size passed the size check: one file, two photos
// (CodeRabbit on #639). The capture now takes its turn in the document queue
// (hooks/engineLoadQueue), the one every load and archive save already runs
// through, so a switch asked for during an export loads after it, A→B→A
// included. Inside its turn it refuses a switch that has not reached the
// queue yet (the active photo is not the engine's), and checks the engine's
// photo and load count did not move: the queue's guarantee, verified. An edit
// to the SAME photo in the window is still not detected: that needs the
// engine's own document generation (ADR-024 "b2").
import type { ImageHorseTool } from "stamp_tool";
import type { LayerInfo } from "@/hooks/useEngineCore";
import { FileError, fileMessage } from "@/lib/fileMessage";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { LayeredDocument, LayeredLayer, LayeredOverlay } from "./document";

// Engine-call audit (ADR-076): the capture's awaited sites were three,
// `capture_layer_stack` for the stack, `get_layer_png` per layer and
// `export_png` for the merged image, the "+3: plugins bridge" in
// engineAsyncMigration.contract.test.ts (175 -> 178). PSD Night 2 adds the
// layer read with its annotations drawn in, `get_layer_mask` and the merged
// read with every annotation (`export_png_with_annotations`, in place of
// `export_png`) to the capture; the restore sends `restore_layer_mask` and
// `restore_layer_color_overlay` un-awaited in one burst behind the rebuild and
// awaits one `layer_count` after it (that count is a floor since 12-04-2026,
// not a tally). A codec never calls the engine (a plugin's,
// or the built-in PSD's in lib/psd), so a second format adds none.
async function engine() {
  const mod = await import("stamp_tool");
  await mod.default(); // idempotent: returns the already-initialized wasm
  return mod;
}

/** PNG → RGBA through the engine's own decoder, so a plugin's pixels take
 *  the same codec path the engine's `get_layer_png` wrote them with. The .ora
 *  codec's decoder in the app (openraster/open.ts). */
export async function decodePng(png: Uint8Array): Promise<{ rgba: Uint8Array; w: number; h: number }> {
  const mod = await engine();
  const decoded = mod.decode_png_to_rgba(png);
  const out = { rgba: decoded.rgba, w: decoded.width, h: decoded.height };
  decoded.free();
  return out;
}

/** Which photo the engine holds and how many loads it has had. Both move only
 *  inside the document queue, so in a capture's turn neither may change. */
function documentStamp(): string {
  const g = useGalleryStore.getState();
  return `${g.documentPhotoId}:${g.documentRevision}`;
}

type DocumentQueue = <T>(run: () => Promise<T>) => Promise<T>;
const noQueue: DocumentQueue = (run) => run();
let documentQueue: DocumentQueue = noQueue;

/** The engine's document queue (useEngineCore's `serialize`), registered by
 *  the session as it registers the op-log save queue. Until then (tests, a
 *  page with no engine) a capture runs at once. */
export function setLayeredCaptureQueue(queue: DocumentQueue | null): void {
  documentQueue = queue ?? noQueue;
}

/** Run `run` as one turn of that queue: no photo load or archive save runs
 *  inside it. The layered open restores and saves its new photo this way
 *  (importAsNewPhoto.ts). */
export function inDocumentQueue<T>(run: () => Promise<T>): Promise<T> {
  return documentQueue(run);
}

export interface CapturedDocument {
  doc: LayeredDocument;
  /** True when a layer's live text or shapes were drawn into its pixels in
   *  the FILE (the open photo keeps them live). Worth a sentence in the toast. */
  drewAnnotations: boolean;
}

/** `#rrggbb` → the overlay's three bytes. */
function overlayFrom(o: { color: string; opacity: number } | null | undefined): LayeredOverlay | null {
  if (!o || !/^#[0-9a-f]{6}$/i.test(o.color)) return null;
  const byte = (i: number) => parseInt(o.color.slice(i, i + 2), 16);
  return { r: byte(1), g: byte(3), b: byte(5), opacity: o.opacity };
}

/**
 * Read the live document out as a LayeredDocument: every layer as full-canvas
 * RGBA with its mask and Color Overlay, plus the engine's own composite.
 *
 * Live text and shapes reach the file as pixels, drawn into a COPY of each
 * layer (`get_layer_png_with_annotations`): the open photo, its undo history
 * and its redo stack are left exactly as they were. (This used to flatten them
 * in place, as .ora export also did until 12-16-2026, which added an undo step
 * and cleared redo; docs/22-Native-PSD-Plan.md, Night 2.)
 */
export function captureLayeredDocument(tool: ImageHorseTool): Promise<CapturedDocument> {
  // Which photo is exported is decided HERE, when the export is asked for:
  // the caller names the file after the engine's photo in this same turn. The
  // capture itself runs later, behind any load already queued, so the queued
  // part checks that it is still that photo before it reads a pixel; else a
  // load landing first would put B's pixels in a file named for A (CodeRabbit
  // on #639).
  // And only from a settled document: the active photo moved but the engine's
  // did not, so the export would be of a photo the person has already left.
  const g = useGalleryStore.getState();
  if (g.activePhotoId !== g.documentPhotoId) {
    return Promise.reject(new FileError(fileMessage("files.save.stillOpening")));
  }
  const askedOn = documentStamp();
  return documentQueue(() => captureInQueue(tool, askedOn));
}

const changedMidExport = () => new FileError(fileMessage("files.save.changed"));

async function captureInQueue(tool: ImageHorseTool, askedOn: string): Promise<CapturedDocument> {
  if (documentStamp() !== askedOn) throw changedMidExport();

  const stack = await tool.capture_layer_stack();
  const n = stack.layer_count;
  const width = stack.width;
  const height = stack.height;
  const infos: LayerInfo[] = JSON.parse(stack.layers_json);
  stack.free();

  const layers: LayeredLayer[] = [];
  let activeIndex: number | null = null;
  let drewAnnotations = false;
  for (let i = 0; i < n; i++) {
    const info = infos[i];
    const live = (info?.textCount ?? 0) + (info?.shapeCount ?? 0) > 0;
    if (live) drewAnnotations = true;
    const png = live ? await tool.get_layer_png_with_annotations(i) : await tool.get_layer_png(i);
    const { rgba, w, h } = await decodePng(png);
    if (w !== width || h !== height) {
      throw new FileError(
        fileMessage("files.save.layerSize", { layer: i + 1, width: w, height: h, canvasWidth: width, canvasHeight: height }),
      );
    }
    let mask: Uint8Array | null = null;
    if (info?.hasMask) {
      const bytes = await tool.get_layer_mask(i);
      if (bytes.length === width * height) mask = bytes;
    }
    if (info?.active) activeIndex = i;
    layers.push({
      name: info?.name || `Layer ${i + 1}`,
      visible: info?.visible ?? true,
      opacity: info?.opacity ?? 1,
      rgba,
      mask,
      overlay: overlayFrom(info?.overlay),
    });
  }

  // Every annotation drawn, the one being edited included: the layers above
  // were read that way, and the merged picture must match them.
  const { rgba: composite } = await decodePng(await tool.export_png_with_annotations());
  if (documentStamp() !== askedOn) throw changedMidExport();

  return {
    doc: { width, height, layers, activeIndex, composite, notes: [] },
    drewAnnotations,
  };
}

/**
 * Rebuild the engine's layer stack from a LayeredDocument. Replaces the whole
 * stack and clears history, as `begin_layer_restore` documents — callers land
 * this on a NEW photo (importAsNewPhoto.ts), never the one that is open.
 * Returns how many layers were pushed.
 */
export async function restoreLayeredDocument(
  tool: ImageHorseTool,
  doc: LayeredDocument,
): Promise<number> {
  if (doc.layers.length === 0) {
    throw new Error("The file has no layers to restore.");
  }
  tool.begin_layer_restore();
  for (const layer of doc.layers) {
    tool.push_restored_layer(
      layer.rgba,
      doc.width,
      doc.height,
      layer.name,
      layer.visible,
      layer.opacity,
    );
  }
  // The file's active layer, else the top — the same fallback .ora import
  // and the session archive use.
  const active = doc.activeIndex ?? doc.layers.length - 1;
  tool.finish_layer_restore(Math.max(0, Math.min(doc.layers.length - 1, active)));

  // Masks, then overlays, by INDEX once the stack is rebuilt: the restore
  // hands out new layer ids, the index is what the file and the engine agree
  // on. Both are restores, not edits (no history step), and every call from
  // `begin_layer_restore` on is SENT IN ONE BURST, with no await between
  // them: the engine runs its calls in the order they were sent, so nothing
  // a click starts (another photo's load) can land between the rebuild and
  // its masks and overlays and receive them instead.
  const plane = doc.width * doc.height;
  doc.layers.forEach((layer, i) => {
    if (layer.mask && layer.mask.length === plane) tool.restore_layer_mask(i, layer.mask);
    const o = layer.overlay;
    if (o) tool.restore_layer_color_overlay(i, o.r, o.g, o.b, o.opacity);
  });
  // One awaited read behind the burst: when it answers, every call above has
  // run, so the caller's next step sees the finished stack.
  await tool.layer_count();
  return doc.layers.length;
}

/** RGBA → PNG bytes through the engine, for the gallery's first flat photo. */
export async function encodePng(rgba: Uint8Array, width: number, height: number): Promise<Uint8Array> {
  const mod = await engine();
  return mod.encode_png_pixels(rgba, width, height);
}
