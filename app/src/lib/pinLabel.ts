// A pin's drawn label, mirroring the Rust `pin_label` (src/utils.rs): the
// sequence index as digits (label kind 0), a spreadsheet-style letter
// sequence (kind 1: 1→A … 26→Z, 27→AA, 28→AB…), or upper-case Roman numerals
// (kind 2, Chris 12-01-2026: I, II, III … MMMCMXCIX; digits outside 1–3999).

export type PinLabelStyle = "numbers" | "letters" | "roman";

/** The engine's stored `label_kind` byte for a style. */
export function pinLabelKind(style: PinLabelStyle | undefined): number {
  return style === "letters" ? 1 : style === "roman" ? 2 : 0;
}

const ROMAN: readonly (readonly [number, string])[] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  let s = "";
  for (const [v, g] of ROMAN) {
    while (n >= v) {
      s += g;
      n -= v;
    }
  }
  return s;
}

/** A Roman numeral typed back (any case) → its number; null if it isn't
 *  one written the standard way ("IIII" and "VX" are not). */
export function fromRoman(text: string): number | null {
  const t = text.trim().toUpperCase();
  if (!/^[MDCLXVI]+$/.test(t)) return null;
  const val: Record<string, number> = { M: 1000, D: 500, C: 100, L: 50, X: 10, V: 5, I: 1 };
  let n = 0;
  for (let i = 0; i < t.length; i++) {
    const v = val[t[i]];
    const next = val[t[i + 1]] ?? 0;
    n += v < next ? -v : v;
  }
  return n >= 1 && n <= 3999 && toRoman(n) === t ? n : null;
}

export function pinLabelText(n: number, labelKind?: number): string {
  if (labelKind === 2) return toRoman(n);
  if (labelKind !== 1) return String(n);
  if (n <= 0) return "?";
  let s = "";
  while (n > 0) {
    n -= 1;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

/** The font size (image px) a pin of `radius` draws `label` at — Rust
 *  `render_pin`'s rule: by character count (9 px floor), then shrunk until
 *  the label's box fits inside the disc (review of #555). The engine measures
 *  real ink; this estimates it (a bold glyph ≈ 0.62 em wide, 0.72 em tall),
 *  which is all a live preview needs to stay on its disc. */
export function pinLabelFontPx(label: string, radius: number): number {
  const chars = Math.max(1, [...label].length);
  const bySize = Math.max(9, radius * (chars <= 1 ? 1.2 : 1.9 / chars));
  const reachPerPx = Math.hypot((chars * 0.62) / 2, 0.72 / 2);
  return Math.min(bySize, (radius * 0.92) / reachPerPx);
}
