// Where the opened file sits in the document (ADR-127): a file that was OPENED
// keeps its own size, clear margins and all, while a picture pasted onto a
// canvas is still trimmed. The engine owns it (src/frame.rs); this is its saved
// and wire form, shared by the local record, the online archive and .ihorse.
import type { ImageHorseTool } from "stamp_tool";

/** 1: an opened file, 2: a New Canvas's page. Saved; never renumber. */
export const FRAME_FILE = 1;
export const FRAME_PAGE = 2;

/** The box, in document pixels. Absent = none: export trims to what is drawn. */
export interface DocFrame {
  kind: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Read a list of frames: the capture's tail and the archive's FRAM section
 *  share the layout, `count { kind [x y w h if kind != 0] }`. */
export function readFrames(u32: () => number): Array<DocFrame | undefined> {
  const out: Array<DocFrame | undefined> = [];
  for (let i = 0, n = u32(); i < n; i++) {
    const kind = u32();
    out.push(kind === 0 ? undefined : { kind, x: u32(), y: u32(), w: u32(), h: u32() });
  }
  return out;
}

/** The same list, written. */
export function writeFrames(u32: (v: number) => void, frames: ReadonlyArray<DocFrame | undefined>): void {
  u32(frames.length);
  for (const f of frames) {
    u32(f?.kind ?? 0);
    if (f) for (const v of [f.x, f.y, f.w, f.h]) u32(v);
  }
}

/** Hand each document its frame, in the list's order. A list of another length
 *  belongs to other documents: none of it is used. */
export function giveFrames(
  docs: ReadonlyArray<{ frame?: DocFrame }>,
  frames: ReadonlyArray<DocFrame | undefined>,
): void {
  if (frames.length !== docs.length) throw new Error(`${frames.length} frames for ${docs.length} documents`);
  docs.forEach((d, i) => {
    if (frames[i]) d.frame = frames[i];
  });
}

/** A frame out of a file someone may have edited by hand, or undefined. The
 *  engine drops a box that lies outside the document. */
export function parseFrame(v: unknown): DocFrame | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const { kind, x, y, w, h } = v as Record<string, unknown>;
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
  if ((kind !== FRAME_FILE && kind !== FRAME_PAGE) || !ok(x) || !ok(y) || !ok(w) || !ok(h)) return undefined;
  return { kind, x, y, w, h };
}

/** Tell the engine. Call it with the document whole: a rebuild clears it. */
export function applyFrame(tool: Pick<ImageHorseTool, "set_frame">, f: DocFrame | undefined): void {
  tool.set_frame(f?.kind ?? 0, f?.x ?? 0, f?.y ?? 0, f?.w ?? 0, f?.h ?? 0);
}

/** The whole of a `w`×`h` picture: what opening a file or a New Canvas says. */
export const wholeFrame = (kind: number, w: number, h: number): DocFrame => ({ kind, x: 0, y: 0, w, h });

/** The file's box for an AI result. The model was sent the whole document,
 *  border and all, so a result of the same size has the file where it was;
 *  calling all of it the file would add a border on every run. Any other size
 *  has none, which trims as before. */
export async function keptFrame(
  tool: Pick<ImageHorseTool, "get_frame" | "width" | "height"> | null,
  w: number,
  h: number,
): Promise<DocFrame | undefined> {
  if (!tool || (await tool.width()) !== w || (await tool.height()) !== h) return undefined;
  const [kind, x, y, fw, fh] = await tool.get_frame();
  return kind === FRAME_FILE ? { kind, x: x!, y: y!, w: fw!, h: fh! } : undefined;
}

/** Load a photo's own picture over itself, as Batch does before it applies a
 *  logo or text again. A load forgets the file's box, so it is put back; with
 *  none to put back, nothing is said, since a load of another size is refused
 *  and the document keeps the box it has. */
export async function reloadKeepingFrame(
  tool: Pick<ImageHorseTool, "get_frame" | "set_frame" | "load_image" | "width" | "height">,
  photo: { pixels: Uint8ClampedArray; width: number; height: number },
): Promise<void> {
  const frame = await keptFrame(tool, photo.width, photo.height);
  tool.load_image(new Uint8Array(photo.pixels.buffer as ArrayBuffer, photo.pixels.byteOffset, photo.pixels.byteLength));
  if (frame) applyFrame(tool, frame);
}
