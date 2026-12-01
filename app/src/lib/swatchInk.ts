// What to draw ON a swatch — its opacity number, and the dashed border that
// marks the original color in Opacity / Tints & Shades mode — so it reads in
// BOTH themes. A swatch's fill is anything from white to black, and a
// see-through step shows the panel's checkerboard through it, so no single
// theme color works: light mode put white numbers on pale tints (Chris,
// 12-01-2026, "text on light mode not good"). Each swatch picks black or
// white ink, whichever contrasts more with what it actually shows, and the
// other one is its halo.
//
// WCAG 2.1: text needs 4.5:1 (1.4.3), a border that carries meaning 3:1
// (1.4.11). The better of black and white is ≥ 4.58:1 against any one solid
// color; a see-through swatch is scored against both checker squares and
// keeps the ink whose WORSE square is better.

export interface Rgba {
  r: number;
  g: number;
  b: number;
  /** 0–1. */
  a: number;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** `#rgb`, `#rrggbb`, `#rrggbbaa` or `transparent` → channels; null otherwise. */
export function parseRgba(color: string): Rgba | null {
  const c = color.trim();
  if (c.toLowerCase() === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const m = HEX.exec(c);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (x) => x + x);
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}

/** `fg` laid over an opaque `bg`, straight alpha. */
export function over(fg: Rgba, bg: Rgba): Rgba {
  const mix = (f: number, b: number) => f * fg.a + b * (1 - fg.a);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

/** WCAG relative luminance of an opaque color. */
export function luminance({ r, g, b }: Rgba): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio of two opaque colors, 1–21. */
export function contrast(a: Rgba, b: Rgba): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const INK_DARK = "#000000";
const INK_LIGHT = "#ffffff";
const DARK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
const LIGHT: Rgba = { r: 255, g: 255, b: 255, a: 1 };

export interface SwatchInk {
  /** The ink for the number and the dashed border. */
  ink: typeof INK_DARK | typeof INK_LIGHT;
  /** The other one: a thin halo round the number. */
  halo: typeof INK_DARK | typeof INK_LIGHT;
  /** The ink's contrast against the WORSE of what the swatch shows. */
  ratio: number;
}

/** The ink for a swatch painted `paint`, seen over `backdrops` (opaque hex:
 *  the panel and its checker squares). An unreadable `paint` scores as the
 *  first backdrop. */
export function swatchInk(paint: string, backdrops: readonly string[]): SwatchInk {
  const fg = parseRgba(paint);
  const behind = backdrops.map(parseRgba).filter((b): b is Rgba => b !== null);
  if (behind.length === 0) behind.push(LIGHT);
  const shows = behind.map((bg) => (fg ? over(fg, bg) : bg));
  const worst = (ink: Rgba) => Math.min(...shows.map((s) => contrast(ink, s)));
  const dark = worst(DARK);
  const light = worst(LIGHT);
  return dark >= light
    ? { ink: INK_DARK, halo: INK_LIGHT, ratio: dark }
    : { ink: INK_LIGHT, halo: INK_DARK, ratio: light };
}
