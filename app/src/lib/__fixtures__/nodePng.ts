// TEST-ONLY: an exact PNG reader for Node, for the archive bench and budget
// tests, which run the release engine with no browser (and no canvas, whose
// premultiplied round trip would not give the pixels back exactly anyway).
import { inflateSync } from "node:zlib";
import type { PngDecoder } from "../restoreLayerStack";

/** Enough of a PNG reader for what the engine writes: 8-bit RGB, RGBA or
 *  palette (with tRNS), not interlaced. */
export const decodePng: PngDecoder = async (png) => {
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let p = 8, w = 0, h = 0, ct = 0;
  let plte: Uint8Array | null = null, trns: Uint8Array | null = null;
  const idat: Uint8Array[] = [];
  while (p < png.length) {
    const len = v.getUint32(p); const type = String.fromCharCode(...png.subarray(p + 4, p + 8));
    const body = png.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = v.getUint32(p + 8); h = v.getUint32(p + 12); ct = png[p + 17]; }
    else if (type === "PLTE") plte = body;
    else if (type === "tRNS") trns = body;
    else if (type === "IDAT") idat.push(body);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1;
  const stride = w * bpp;
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let x = line[i];
      if (f === 1) x += a; else if (f === 2) x += b; else if (f === 3) x += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); x += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = x & 0xff;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) rgba.set(cur.subarray(x * 4, x * 4 + 4), o);
      else if (ct === 2) { rgba.set(cur.subarray(x * 3, x * 3 + 3), o); rgba[o + 3] = 255; }
      else { const k = cur[x]; rgba[o] = plte![k * 3]; rgba[o + 1] = plte![k * 3 + 1]; rgba[o + 2] = plte![k * 3 + 2]; rgba[o + 3] = trns && k < trns.length ? trns[k] : 255; }
    }
    prev.set(cur);
  }
  return { rgba, w, h };
};
