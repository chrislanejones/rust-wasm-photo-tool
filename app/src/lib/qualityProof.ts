// Export › Compare qualities: the pure parts of the proof sheet
// (components/QualityProof.tsx). One capture, encoded at each of Resize &
// Compress's quick qualities, each looked at through the SAME detail region.
import { formatFromMime, type ExportFormat } from "@/lib/exportImage";
import { QUALITY_PRESETS } from "@/lib/resizePresets";

export const PROOF_QUALITIES: readonly number[] = QUALITY_PRESETS;

/** A lossy format whose quality the sheet can compare. PNG has none. */
export function canProof(format: ExportFormat): boolean {
  return format !== "png";
}

export interface ProofRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The image px a `boxW`×`boxH` tile shows at 100%, around `center` (0..1 of
 * each side). Held inside the image, so at an edge the region stops and keeps
 * its size; an image smaller than the tile is shown whole.
 */
export function proofRegion(
  center: { x: number; y: number },
  boxW: number,
  boxH: number,
  imgW: number,
  imgH: number,
): ProofRegion | null {
  const w = Math.min(Math.floor(boxW), imgW);
  const h = Math.min(Math.floor(boxH), imgH);
  if (w <= 0 || h <= 0) return null;
  const at = (c: number, size: number, img: number) =>
    Math.max(0, Math.min(img - size, Math.round(c * img - size / 2)));
  return { x: at(center.x, w, imgW), y: at(center.y, h, imgH), w, h };
}

/** Arrow keys move the region a quarter of itself (Shift: all of it). The new
 *  center starts from where the region IS, so a key never spends itself on
 *  the part of a click that fell outside the edge. Null: not a move key. */
export function stepRegion(
  r: ProofRegion,
  key: string,
  shift: boolean,
  imgW: number,
  imgH: number,
): { x: number; y: number } | null {
  const k = shift ? 1 : 0.25;
  const dx = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0;
  const dy = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0;
  if (!dx && !dy) return null;
  const x = Math.max(0, Math.min(imgW - r.w, r.x + dx * r.w * k));
  const y = Math.max(0, Math.min(imgH - r.h, r.y + dy * r.h * k));
  return { x: (x + r.w / 2) / imgW, y: (y + r.h / 2) / imgH };
}

/** The encoder answered in another format (an AVIF it wrote as PNG). */
export class WrongFormatError extends Error {}

/** One finished file: encoded, then the camera info written in, exactly what
 *  Download would save. Throws rather than pass off another format's bytes. */
export async function encodeCandidate(
  p: {
    encode: (quality: number) => Promise<Blob>;
    finalize: (blob: Blob, actual: ExportFormat) => Promise<Blob>;
  },
  format: ExportFormat,
  quality: number,
): Promise<Blob> {
  const raw = await p.encode(quality);
  if (formatFromMime(raw.type) !== format) throw new WrongFormatError(raw.type);
  return p.finalize(raw, format);
}
