// TEST-ONLY. A fixed document for the Time Machine archive tests (ADR-113):
// step layers, a shared mask, an overlay. Its archive WITHOUT branches is
// pinned against master 4112c7ae (`editArchive.test.ts`), so do not change it.
import type { PersistedAnnotation, PersistedLayer, PersistedShape, SnapEntry } from "../../editPersistence";
export const png = (tag: number, n = 20) => {
  const out = new Uint8Array(n);
  out.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (let i = 8; i < n; i++) out[i] = (tag * 13 + i) & 0xff;
  return out;
};
const text = (id: number, t: string): PersistedAnnotation => ({ id, text: t, x: 10 + id, y: 20, font_size: 30, r: 1, g: 2, b: 3, bold: false, rotation_deg: 0 });
const rect: PersistedShape = { id: 4, kind: 0, x0: 7, y0: 15, x1: 80, y1: 22, r: 255, g: 0, b: 0, stroke_width: 4, arrow_style: 0 };
const L = (id: number, p: Uint8Array, extra: Partial<PersistedLayer> = {}): PersistedLayer => ({ id, name: `L${id}`, visible: true, opacity: 1, png: p, annotations: id === 2 ? [text(1, "Hi")] : [], shapes: id === 1 ? [rect] : [], ...extra });
export function tmDoc() {
  const mask = png(50, 40);
  const bg = png(10, 400);
  const s1 = png(11, 400), s2 = png(12, 400), s3 = png(13, 400), r1 = png(14, 400);
  const undo: SnapEntry[] = [
    { label: "Open", png: png(1, 300), layers: [L(1, bg)], activeLayerId: 1, exportQuality: 80 },
    { label: "Paint", png: png(2, 300), layers: [L(1, s1), L(2, s2, { mask })], activeLayerId: 2 },
    { label: "Text", png: png(3, 300), annotations: [text(1, "Hi")], layers: [L(1, s1), L(2, s3, { mask, overlay: { r: 9, g: 8, b: 7, opacity: 0.5 } })], activeLayerId: 2 },
  ];
  const redo: SnapEntry[] = [{ label: "Blur", png: png(4, 300), layers: [L(1, r1), L(2, s3, { mask })], activeLayerId: 2 }];
  const live = [L(1, s1), L(2, png(15, 400), { mask })];
  return { canvas: png(0, 300), undo, redo, live, mask, pngs: { bg, s1, s2, s3, r1 } };
}
