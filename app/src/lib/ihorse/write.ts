// Build a .ihorse project from the live engine. See ./format.ts for the layout
// and ADR-117 for why it is this way.
import type { ImageHorseTool } from "stamp_tool";
import { decodeCapture } from "@/lib/editPersistence";
import { fileMessage } from "@/lib/fileMessage";
import {
  IHORSE_FORMAT,
  IHORSE_MANIFEST_PATH,
  IHORSE_MERGED_PATH,
  IHORSE_MIMETYPE,
  IHORSE_THUMBNAIL_PATH,
  IHORSE_VERSION,
  IhorseError,
  type IhorseLayer,
  type IhorseManifest,
} from "./format";

const THUMBNAIL_MAX_PX = 256;

interface LayerMeta {
  id: number;
  kind?: "canvas" | "content";
  hasMask?: boolean;
  overlay?: { color: string; opacity: number } | null;
}

/** A mask's grayscale bytes as an RGBA buffer the engine's PNG encoder takes:
 *  the mask value in R, G and B, opaque. Readers take R. */
export function maskToRgba(mask: Uint8Array): Uint8Array {
  const out = new Uint8Array(mask.length * 4);
  for (let i = 0; i < mask.length; i++) {
    const m = mask[i];
    const o = i * 4;
    out[o] = m;
    out[o + 1] = m;
    out[o + 2] = m;
    out[o + 3] = 255;
  }
  return out;
}

export interface WriteIhorseResult {
  blob: Blob;
  manifest: IhorseManifest;
}

/**
 * Save the open document as a project. Reads; never changes the document
 * (.ora and .psd export read it too, and draw text and shapes into a copy).
 *
 * The layers, their pixels, texts and shapes come from ONE `capture_state()`
 * call — the read the autosave makes, so the project holds exactly what the
 * autosave would. Mask bytes, overlays and the merged image are separate
 * reads after it. Behind the worker an edit could land between them, so the
 * layer ids are read twice and compared: a document that changed mid-save
 * fails the save ("try again") rather than writing a file whose masks belong
 * to a different stack (ADR-024's detect-don't-prevent).
 */
export async function writeIhorse(
  tool: ImageHorseTool,
  opts: { name: string; now?: Date },
): Promise<WriteIhorseResult> {
  const cap = decodeCapture(await tool.capture_state());
  const stack = await tool.capture_layer_stack();
  const metas: LayerMeta[] = JSON.parse(stack.layers_json);
  stack.free();

  const sameStack =
    metas.length === cap.layers.length && metas.every((m, i) => m.id === cap.layers[i].id);
  if (!sameStack) {
    throw new IhorseError(fileMessage("files.project.changed"));
  }

  const { default: JSZip } = await import("jszip");
  const mod = await import("stamp_tool");
  await mod.default(); // idempotent
  const zip = new JSZip();
  // First and uncompressed, as OpenRaster does it: a reader can sniff the
  // type from the first bytes of the file.
  zip.file("mimetype", IHORSE_MIMETYPE, { compression: "STORE" });

  const pixelCount = cap.canvasW * cap.canvasH;
  const layers: IhorseLayer[] = [];
  for (let i = 0; i < cap.layers.length; i++) {
    const l = cap.layers[i];
    const meta = metas[i];
    const pixels = `layers/${i}.png`;
    zip.file(pixels, l.png);
    let mask: string | undefined;
    if (meta.hasMask) {
      const bytes = await tool.get_layer_mask(i);
      if (bytes.length === pixelCount) {
        mask = `masks/${i}.png`;
        zip.file(mask, mod.encode_png_pixels(maskToRgba(bytes), cap.canvasW, cap.canvasH));
      }
    }
    layers.push({
      name: l.name,
      kind: meta.kind === "canvas" ? "canvas" : "content",
      visible: l.visible,
      opacity: l.opacity,
      pixels,
      ...(mask ? { mask } : {}),
      ...(meta.overlay ? { overlay: { color: meta.overlay.color, opacity: meta.overlay.opacity } } : {}),
      texts: l.annotations,
      shapes: l.shapes,
    });
  }

  const after = await tool.capture_layer_stack();
  const afterIds = (JSON.parse(after.layers_json) as LayerMeta[]).map((m) => m.id);
  after.free();
  if (afterIds.join() !== metas.map((m) => m.id).join()) {
    throw new IhorseError(fileMessage("files.project.changed"));
  }

  const active = cap.layers.findIndex((l) => l.id === cap.activeLayerId);
  const manifest: IhorseManifest = {
    format: IHORSE_FORMAT,
    version: IHORSE_VERSION,
    minReaderVersion: IHORSE_VERSION,
    generator: "Image Horse",
    savedAt: (opts.now ?? new Date()).toISOString(),
    name: opts.name,
    width: cap.canvasW,
    height: cap.canvasH,
    ...(cap.frame ? { frame: cap.frame } : {}),
    activeLayer: active >= 0 ? active : layers.length - 1,
    ...(cap.exportQuality !== undefined ? { exportQuality: cap.exportQuality } : {}),
    layers,
  };
  zip.file(IHORSE_MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  zip.file(IHORSE_MERGED_PATH, await tool.export_png());
  const thumb = await tool.capture_thumbnail(THUMBNAIL_MAX_PX);
  const { rgba, width, height } = thumb;
  thumb.free();
  zip.file(IHORSE_THUMBNAIL_PATH, mod.encode_png_pixels(rgba, width, height));

  const blob = await zip.generateAsync({
    type: "blob",
    mimeType: IHORSE_MIMETYPE,
    compression: "DEFLATE",
  });
  return { blob, manifest };
}
