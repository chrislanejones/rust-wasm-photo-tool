// The ONLY code that moves a LayeredDocument in and out of the engine. Shared
// by the built-in PSD format (lib/psd) and format plugins (lib/plugins).
//
// A format plugin is bytes ⇄ LayeredDocument and nothing more (document.ts).
// Everything that touches `ImageHorseTool` for a plugin format — reading the
// live stack out, rebuilding it from a file — is here, once, so a second
// format adds a codec and not a second copy of the restore dance that
// `openraster/import.ts` already had to get right (canvas size from the first
// pushed layer, bottom-first order, the active-layer fallback).
//
// ATOMIC CAPTURE (ADR-024). `capture_layer_stack` is one call for count,
// size and the layer list, so the document described here is one document.
// The per-layer `get_layer_png` reads that follow are separate awaits and are
// NOT covered by that — the same open window `openraster/export.ts` documents
// at length. A format plugin inherits it and does not widen it.
//
// A PHOTO SWITCH IN THAT WINDOW IS DETECTED. The engine proxy names no
// document, so a switch mid-capture made the later reads return the NEXT
// photo's layers, and a photo of the same size passed the size check: one
// file, two photos (CodeRabbit on #639). The capture now reads the gallery's
// document stamp (the active photo and the load count) before and after, and
// fails rather than return a mixed document. It refuses to START mid-switch,
// where a landing load can precede the load count it bumps (CodeRabbit's
// second look). An edit to the SAME photo in the
// window is still not detected: that needs the engine's own document
// generation (ADR-024 "b2").
import type { ImageHorseTool } from "stamp_tool";
import type { LayerInfo } from "@/hooks/useEngineCore";
import { flattenAllLayersInPlace } from "@/lib/openraster/export";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { LayeredDocument, LayeredLayer } from "./document";

// Engine-call audit (ADR-076): this file's three awaited sites, `capture_layer_stack`
// for the stack, `get_layer_png` per layer and `export_png` for the merged image,
// are the "+3: plugins bridge" in engineAsyncMigration.contract.test.ts (175 -> 178).
// A codec never calls the engine (a plugin's, or the built-in PSD's in lib/psd),
// so a second format adds none. The file moved from lib/plugins; the count did not.
async function engine() {
  const mod = await import("stamp_tool");
  await mod.default(); // idempotent: returns the already-initialized wasm
  return mod;
}

/** PNG → RGBA through the engine's own decoder, so a plugin's pixels take
 *  the same codec path the engine's `get_layer_png` wrote them with. */
async function decodePng(png: Uint8Array): Promise<{ rgba: Uint8Array; w: number; h: number }> {
  const mod = await engine();
  const decoded = mod.decode_png_to_rgba(png);
  const out = { rgba: decoded.rgba, w: decoded.width, h: decoded.height };
  decoded.free();
  return out;
}

/** Which photo the engine is on, and how many loads it has had. A switch
 *  moves the first when it is asked for and the second when it lands, so a
 *  switch anywhere in a capture changes this string. */
function documentStamp(): string {
  const g = useGalleryStore.getState();
  return `${g.activePhotoId}:${g.documentPhotoId}:${g.documentRevision}`;
}

export interface CapturedDocument {
  doc: LayeredDocument;
  /** True when live text/shape annotations were baked into pixels to export
   *  them — which also clears the redo history. Worth a sentence in the toast. */
  flattenedAnnotations: boolean;
}

/**
 * Read the live document out as a LayeredDocument: every layer as full-canvas
 * RGBA, plus the engine's own composite. Flattens live annotations first, the
 * way .ora export does, so text and shapes reach the file as pixels.
 */
export async function captureLayeredDocument(tool: ImageHorseTool): Promise<CapturedDocument> {
  // Start only from a settled document. Mid-switch (the active id has moved,
  // the engine's has not), the load can land inside the capture while the
  // load count is still the old one, so the stamp below could not see it.
  const g = useGalleryStore.getState();
  if (g.activePhotoId !== g.documentPhotoId) {
    throw new Error("A photo is still opening. Export again once it has.");
  }
  const startedOn = documentStamp();
  const flattenedAnnotations = await flattenAllLayersInPlace(tool);

  const stack = await tool.capture_layer_stack();
  const n = stack.layer_count;
  const width = stack.width;
  const height = stack.height;
  const infos: LayerInfo[] = JSON.parse(stack.layers_json);
  stack.free();

  const layers: LayeredLayer[] = [];
  let activeIndex: number | null = null;
  for (let i = 0; i < n; i++) {
    const info = infos[i];
    const png = await tool.get_layer_png(i);
    const { rgba, w, h } = await decodePng(png);
    if (w !== width || h !== height) {
      throw new Error(`Layer ${i + 1} is ${w}×${h} but the canvas is ${width}×${height}.`);
    }
    if (info?.active) activeIndex = i;
    layers.push({
      name: info?.name || `Layer ${i + 1}`,
      visible: info?.visible ?? true,
      opacity: info?.opacity ?? 1,
      rgba,
    });
  }

  const { rgba: composite } = await decodePng(await tool.export_png());
  if (documentStamp() !== startedOn) {
    throw new Error("The photo changed while it was being exported, so nothing was saved. Export it again.");
  }

  return {
    doc: { width, height, layers, activeIndex, composite, notes: [] },
    flattenedAnnotations,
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
  return doc.layers.length;
}

/** RGBA → PNG bytes through the engine, for the gallery's first flat photo. */
export async function encodePng(rgba: Uint8Array, width: number, height: number): Promise<Uint8Array> {
  const mod = await engine();
  return mod.encode_png_pixels(rgba, width, height);
}
