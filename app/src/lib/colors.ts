/** Shared color palettes for tool settings panels. */

/** The one palette every panel's swatches are drawn from. */
export const PALETTE = {
  white:  "#ffffff",
  black:  "#000000",
  red:    "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  green:  "#22c55e",
  teal:   "#14b8a6",
  cyan:   "#22d3ee",
  blue:   "#3b82f6",
  violet: "#8b5cf6",
  purple: "#a855f7",
  pink:   "#ec4899",
  brown:  "#8b5a2b",
  gray:   "#737373",
} as const;

const p = PALETTE;

/** EVERY SWATCH ROW IS 7 ACROSS AND TWO ROWS DEEP BY DEFAULT (Chris,
 *  12-01-2026): the default colors, the checkerboard and the "+" fill 14
 *  slots exactly, the "+" last. The user's own saved colors are what make a
 *  third row. Each list below is sized for the grids that use it;
 *  `fitSwatchRows` pads or trims any other list to the same 14. */
export const SWATCH_COLUMNS = 7;
export const SWATCH_ROWS = 2;

/** The INK list — text, strokes, brushes: no checkerboard, so 13 colors + the
 *  "+". White first and red second: the default text color and the default
 *  shape fill (`TEXT_COLORS[1]`). */
export const TEXT_COLORS = [
  p.white, p.red, p.orange, p.yellow, p.green, p.teal, p.cyan,
  p.blue, p.violet, p.pink, p.brown, p.gray, p.black,
] as const;

/** Cyan first — the Photoshop guide convention and the pre-picker default. */
export const GUIDE_COLORS = [
  p.cyan, p.red, p.orange, p.yellow, p.green, p.teal, p.blue,
  p.violet, p.pink, p.brown, p.white, p.gray, p.black,
] as const;

export const DEFAULT_GUIDE_COLOR = p.cyan;

/** Layer Color Overlay tints. Hues first — white and black last, because a
 *  full-strength monochrome overlay flattens the layer to a silhouette: a real
 *  use (and what the opacity slider is for), just rarely the first reach. */
export const OVERLAY_COLORS = [
  p.red, p.orange, p.yellow, p.green, p.teal, p.cyan, p.blue,
  p.violet, p.pink, p.brown, p.gray, p.white, p.black,
] as const;

/** Photoshop opens Color Overlay at full strength; the slider dials it back. */
export const DEFAULT_OVERLAY_OPACITY = 1;

/** The checkerboard swatch every ColorSwatchGrid shows just before its "+":
 *  the CSS keyword, which both Rust color parsers read as alpha 0
 *  (`drawing::parse_hex_color`, `parse_color`), so a transparent fill draws
 *  nothing. Offered on fills and backgrounds; a grid whose color is INK (a
 *  stroke, text, a brush, a guide, a redaction) turns it off. */
export const TRANSPARENT = "transparent";

/** The keyword, or any color with alpha 0: the picker hands back
 *  `#00000000` when it is confirmed on the checkerboard swatch, and that
 *  must stay "transparent", not become an opaque black background. */
export function isTransparent(color: string | null | undefined): boolean {
  const c = color?.trim().toLowerCase();
  if (!c) return false;
  if (c === TRANSPARENT) return true;
  const hex = /^#([0-9a-f]{4}|[0-9a-f]{8})$/.exec(c)?.[1];
  return hex !== undefined && (hex.length === 4 ? hex[3] === "0" : hex.slice(6) === "00");
}

/** The editable palette both Fill Color rows share (the Shapes and Arrows
 *  tabs, and the right-click menu's Fill) — one key, one palette. */
export const FILL_PALETTE_KEY = "fill";

/** What the Fill Color palette starts as, in hue order: 12 colors + the
 *  checkerboard + the "+" = two full rows of 7. The user can replace, remove
 *  and add to it (`useEditablePalette`); Reset brings this back. Starts like
 *  TEXT_COLORS (white, red), so the default shape fill (`TEXT_COLORS[1]`,
 *  red) is the second swatch. TEXT_COLORS less teal: a fill row has the
 *  checkerboard in that slot. */
export const FILL_COLORS = [
  p.white, p.red, p.orange, p.yellow, p.green, p.cyan, p.blue,
  p.violet, p.pink, p.brown, p.gray, p.black,
] as const;

/** Every site color in hue order — what a short list is padded from. */
const SITE_COLORS = [
  p.white, p.red, p.orange, p.yellow, p.green, p.teal, p.cyan,
  p.blue, p.violet, p.purple, p.pink, p.brown, p.gray, p.black,
] as const;
/** What a long list gives up first, so it still fits two rows. */
const DROP_FIRST = [p.purple, p.teal, p.cyan, p.brown] as const;

/** `colors` padded (from SITE_COLORS, skipping ones it has) or trimmed (from
 *  DROP_FIRST, never its first color) to exactly `slots` — two rows of 7
 *  less the checkerboard and "+" slots. A list that still runs long keeps
 *  every color: whoever wrote it wanted them. */
export function fitSwatchRows(colors: readonly string[], slots: number): string[] {
  const out = [...colors];
  const has = (c: string) => out.some((o) => o.toLowerCase() === c.toLowerCase());
  for (const c of SITE_COLORS) {
    if (out.length >= slots) break;
    if (!has(c)) out.push(c);
  }
  for (const c of DROP_FIRST) {
    if (out.length <= slots) break;
    const i = out.findIndex((o, k) => k > 0 && o.toLowerCase() === c);
    if (i > 0) out.splice(i, 1);
  }
  return out;
}

const HEX6 = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;

/** A color's opacity, 0–100: `transparent` is 0, `#rrggbbaa` its alpha, any
 *  other color 100. */
export function alphaOf(color: string | null | undefined): number {
  if (isTransparent(color)) return 0;
  const m = HEX6.exec(color?.trim() ?? "");
  if (!m || !m[2]) return 100;
  return Math.round((parseInt(m[2], 16) / 255) * 100);
}

/** The opaque `#rrggbb` part of a hex color (lowercased), or the color as it
 *  is when it isn't one. */
export function rgbOf(color: string): string {
  const m = HEX6.exec(color.trim());
  return m ? `#${m[1].toLowerCase()}` : color;
}

/** `color` at `pct`% opacity: `#rrggbb` at 100, `transparent` at 0, else
 *  `#rrggbbaa` — the form both Rust color parsers read alpha from. */
export function withAlpha(color: string, pct: number): string {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  if (p === 0) return TRANSPARENT;
  const rgb = rgbOf(color);
  if (p === 100 || !HEX6.test(rgb)) return rgb;
  return rgb + Math.round((p / 100) * 255).toString(16).padStart(2, "0");
}

/** `color` with `from`'s own alpha byte, so a swatch picked keeps the row's
 *  exact opacity. Rounding it to a percent first turned `#3b82f601` into 0%,
 *  and the next pick came out opaque. `from` with no alpha byte (or `ff`)
 *  gives `color` as it is. */
export function keepAlpha(color: string, from: string): string {
  const a = HEX6.exec(from.trim())?.[2]?.toLowerCase();
  if (!a || a === "ff") return color;
  const rgb = rgbOf(color);
  return HEX6.test(rgb) ? rgb + a : color;
}

/** The steps the Fill Color row turns into while Alt is held over it. */
export const OPACITY_STEPS = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0] as const;

/** `a` mixed `t` (0–1) of the way toward `b`, both `#rrggbb`. */
function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/** The steps a swatch row turns into while Tints & Shades is on (Ctrl, or a
 *  click on the words under the row): two rows of 7 — the top row lightens
 *  toward white and ends on the color itself, the bottom darkens toward
 *  black. Opaque `#rrggbb`; a row with an opacity keeps its own on pick.
 *  Empty for a color that isn't hex (nothing to mix). */
export function tintsAndShades(color: string): string[] {
  const base = rgbOf(color);
  if (!/^#[0-9a-f]{6}$/.test(base)) return [];
  const n = SWATCH_COLUMNS;
  const tints = Array.from({ length: n }, (_, i) => mix(base, "#ffffff", (n - 1 - i) / n));
  const shades = Array.from({ length: n }, (_, i) => mix(base, "#000000", (i + 1) / (n + 1)));
  return [...tints, ...shades];
}
