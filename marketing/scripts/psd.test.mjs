// pnpm -C marketing test:scripts  (or: node --test marketing/scripts/psd.test.mjs)
//
// The PSD reader (src/lib/psd.ts) against the PSD writer (src/lib/ora.ts,
// `encodePsd`, the bytes behind the site's .ora → PSD export), plus files
// built here by hand for what the writer never produces: raw channels, layer
// groups, adjustment layers, a file with no layers, and the files the reader
// must refuse in plain words. Node strips the TypeScript types on import.
import { test } from "node:test";
import assert from "node:assert/strict";
import { encodePsd } from "../src/lib/ora.ts";
import { readPsd } from "../src/lib/psd.ts";

/** w × h RGBA where every pixel is `fn(x, y)`. */
function pixels(w, h, fn) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(fn(x, y), (y * w + x) * 4);
  return px;
}

const buf = (bytes) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

test("round trip: what encodePsd writes, readPsd reads back", async () => {
  const W = 40;
  const H = 24;
  // Bottom first, as encodePsd takes them.
  const bottom = { name: "Background", x: 0, y: 0, w: W, h: H, opacity: 1, visible: true, blend: "norm",
    rgba: pixels(W, H, (x, y) => [x * 6, y * 10, 128, 255]) };
  const middle = { name: "Glow ★ über", x: 7, y: 5, w: 13, h: 9, opacity: 0.6, visible: true, blend: "scrn",
    // Runs and literals both, and a soft alpha edge.
    rgba: pixels(13, 9, (x, y) => [255, x < 6 ? 200 : x * 19, 40, y * 28]) };
  const top = { name: "Hidden note", x: 30, y: 2, w: 5, h: 5, opacity: 1, visible: false, blend: "mul ",
    rgba: pixels(5, 5, () => [10, 20, 30, 255]) };
  const flat = pixels(W, H, (x, y) => [(x * 7) & 255, y, 200, 255]);

  const f = readPsd(buf(await encodePsd(W, H, [bottom, middle, top], flat)));

  assert.equal(f.width, W);
  assert.equal(f.height, H);
  assert.deepEqual(f.notes, []);
  // Top first on the way out.
  assert.deepEqual(f.layers.map((l) => l.name), ["Hidden note", "Glow ★ über", "Background"]);
  const [t, m, b] = f.layers;
  assert.deepEqual([m.left, m.top, m.width, m.height], [7, 5, 13, 9]);
  assert.deepEqual([t.left, t.top, t.width, t.height], [30, 2, 5, 5]);
  assert.equal(t.visible, false);
  assert.equal(m.visible, true);
  assert.equal(m.opacity, Math.round(0.6 * 255) / 255);
  assert.deepEqual([b.blend, m.blend, t.blend], ["norm", "scrn", "mul "]);
  assert.deepEqual(b.rgba, bottom.rgba);
  assert.deepEqual(m.rgba, middle.rgba);
  assert.deepEqual(t.rgba, top.rgba);
  assert.deepEqual(f.merged, flat);
});

/* ── a hand-built PSD, for what the writer never writes ─────────────────── */

class Out {
  b = [];
  u8(v) { this.b.push(v & 255); return this; }
  u16(v) { return this.u8(v >> 8).u8(v); }
  u32(v) { return this.u16(v >>> 16).u16(v); }
  str(s) { for (const c of s) this.u8(c.charCodeAt(0)); return this; }
  bytes(a) { for (const v of a) this.u8(v); return this; }
  get n() { return this.b.length; }
}

/** One raw (uncompressed) layer record and its channel bytes. `blocks` are
 *  extra tagged blocks: [key, Uint8Array]. */
function layer({ name, x = 0, y = 0, w = 0, h = 0, rgb = [0, 0, 0], hidden = false, opacity = 255, blend = "norm", blocks = [] }) {
  const chans = [-1, 0, 1, 2].map((id) => {
    const v = id === -1 ? 255 : rgb[id];
    return { id, data: [0, 0, ...new Array(w * h).fill(v)] };
  });
  const rec = new Out().u32(y).u32(x).u32(y + h).u32(x + w).u16(4);
  for (const c of chans) rec.u16(c.id & 0xffff).u32(c.data.length);
  rec.str("8BIM").str(blend).u8(opacity).u8(0).u8(hidden ? 2 : 0).u8(0);
  const extra = new Out().u32(0).u32(0).u8(name.length).str(name);
  while ((extra.n - 8) % 4) extra.u8(0); // the Pascal name, padded to 4
  for (const [key, data] of blocks) extra.str("8BIM").str(key).u32(data.length).bytes(data);
  rec.u32(extra.n).bytes(extra.b);
  return { rec: rec.b, data: chans.flatMap((c) => c.data) };
}

const lsct = (type) => ["lsct", new Out().u32(type).b];

/** A whole 8-bit RGB PSD. `layers` bottom first; `merged` a raw RGB fill. */
function psd({ w = 4, h = 2, depth = 8, mode = 3, version = 1, layers = [], merged = [9, 9, 9] }) {
  const o = new Out().str("8BPS").u16(version).u32(0).u16(0).u16(3).u32(h).u32(w).u16(depth).u16(mode).u32(0).u32(0);
  if (layers.length) {
    const info = new Out().u16(layers.length);
    for (const l of layers) info.bytes(l.rec);
    for (const l of layers) info.bytes(l.data);
    if (info.n % 2) info.u8(0);
    o.u32(info.n + 8).u32(info.n).bytes(info.b).u32(0);
  } else {
    o.u32(0);
  }
  o.u16(0);
  for (const v of merged) o.bytes(new Array(w * h).fill(v));
  return new Uint8Array(o.b).buffer;
}

test("raw channels, groups flattened, adjustment layers skipped with a note", () => {
  const f = readPsd(
    psd({
      layers: [
        layer({ name: "Paper", w: 4, h: 2, rgb: [250, 240, 230] }),
        layer({ name: "</Layer group>", blocks: [lsct(3)] }),
        layer({ name: "Ink", x: 1, y: 1, w: 2, h: 1, rgb: [5, 6, 7], opacity: 255 }),
        layer({ name: "Curves 1", blocks: [["curv", [0, 0, 0, 0]]] }),
        layer({ name: "Drawing", hidden: true, opacity: 128, blocks: [lsct(1)] }),
      ],
    }),
  );
  assert.deepEqual(f.layers.map((l) => [l.name, l.depth, l.visible]), [["Ink", 1, false], ["Paper", 0, true]]);
  assert.equal(f.layers[0].group, 128 / 255);
  assert.deepEqual([...f.layers[0].rgba], [5, 6, 7, 255, 5, 6, 7, 255]);
  assert.deepEqual([...f.layers[1].rgba.slice(0, 4)], [250, 240, 230, 255]);
  assert.match(f.notes.join(" "), /1 layer group\./);
  assert.match(f.notes.join(" "), /Curves 1 is an adjustment or fill layer/);
});

test("a file with no layer section opens as its flattened picture", () => {
  const f = readPsd(psd({ merged: [1, 2, 3] }));
  assert.equal(f.layers.length, 1);
  assert.equal(f.layers[0].name, "Background");
  assert.deepEqual([...f.layers[0].rgba.slice(0, 8)], [1, 2, 3, 255, 1, 2, 3, 255]);
  assert.match(f.notes[0], /no layers, only its flattened picture/);
});

test("what it can't read is refused in words, not a crash", () => {
  assert.throws(() => readPsd(psd({ depth: 16 })), /16 bits per channel.*8-bit files only/);
  assert.throws(() => readPsd(psd({ mode: 4 })), /CMYK color.*RGB files only/);
  assert.throws(() => readPsd(psd({ version: 2 })), /\.psb/);
  assert.throws(() => readPsd(new TextEncoder().encode("PK\x03\x04 not a psd at all").buffer), /isn't a Photoshop file/);
  const whole = new Uint8Array(psd({ layers: [layer({ name: "Paper", w: 4, h: 2 })] }));
  assert.throws(() => readPsd(whole.slice(0, 60).buffer), /ends too early/);
});
