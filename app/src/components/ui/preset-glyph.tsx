// The picture on a preset — ONE component, one `variant` per property, shared
// by every preset row in the app (PresetRow draws it; SizeSlider passes the
// variant through). Chris, 12-01-2026: "Hardness 25 50 75 100 — what is this
// again? … maybe come up with an iconography set", then "share the same
// component UIs and please use variants".
//
// A row of bare numbers says nothing the value beside the label doesn't
// already say, and not WHAT the number is. Each glyph draws the property
// itself, and only that property changes along the row:
//
//   dots        size       • ● ⬤ grow           Brush Size, Pixel Size
//   soft-dots   size       the same, soft        the blur brush's footprint
//   erase       size       growing holes onto the checkerboard (erasing
//                          reveals transparency)               Eraser Size
//   hardness    edge       one dot, feathered → crisp           Hardness
//   opacity     fill       one dot, faint → solid               Opacity
//   sloppiness  outline    a ring, true → hand-drawn, its loop left open at
//                          the top                              Sloppiness
//   blur        picture    a framed photo blurring, the frame staying sharp
//                          — the PICTURE is blurred, not the edge Blur Intensity
//   stroke      line       a corner as thick as the preset, bent by the
//                          shape's Corner Radius (`corner`); 0 is "none"
//                                                               Stroke Width
//   type-size   size       the value printed, small → large: the number is
//                          set at the size it stands for   Font Size, stamp Size
//   numbers     (none)     the value printed, for a count       Points
//
// Every glyph is decorative (`aria-hidden`): the preset button's name,
// "<label> <preset><unit>", is what a screen reader hears.
import * as React from "react";
import { Ban } from "lucide-react";

export type PresetGlyphVariant =
  | "dots"
  | "soft-dots"
  | "erase"
  | "hardness"
  | "opacity"
  | "sloppiness"
  | "blur"
  | "stroke"
  | "type-size"
  | "numbers";

export interface PresetGlyphProps {
  variant: PresetGlyphVariant;
  /** The preset's value, in the slider's own unit. */
  preset: number;
  /** Its place in the row — the size variants grow by place, not value. */
  index: number;
  /** `stroke` only: the corner's radius in px (Corner Radius). `Infinity` is
   *  fully round (a circle); 0 or omitted is square. */
  corner?: number;
}

/** The one box every same-size glyph fills: one brush, varying only in what
 *  the row is about. */
const BOX = 16;

export function PresetGlyph({ variant, preset, index, corner = 0 }: PresetGlyphProps) {
  switch (variant) {
    case "numbers":
      return <span className="font-mono text-xs text-theme-foreground">{preset}</span>;
    case "type-size":
      // By place, like the size dots: 9 → 15 px, so "96" still fits the
      // 28 px button. Tabular figures and a fixed line box, so the numbers
      // share a baseline and the row does not jump.
      return (
        <span
          aria-hidden
          className="font-semibold leading-none tabular-nums text-theme-foreground"
          style={{ fontSize: 9 + index * 2 }}
        >
          {preset}
        </span>
      );
    case "dots":
    case "soft-dots":
      return (
        <span
          aria-hidden
          className="rounded-full bg-theme-foreground"
          // Computed per index (4, 6, 8, 10px), so a style and not a class:
          // four arbitrary-value utilities would be the drift.
          style={{
            width: 4 + index * 2,
            height: 4 + index * 2,
            ...(variant === "soft-dots" ? { opacity: 0.5, filter: "blur(1.5px)" } : {}),
          }}
        />
      );
    case "erase":
      // The app's own transparency pattern (`.checkerboard`, styles.css —
      // the swatches' and the canvas's), at half its tile so even the
      // smallest hole shows a few. Bigger steps than `dots` (6 → 15 px): a
      // checkerboard needs room to read as one.
      return (
        <span
          aria-hidden
          className="checkerboard rounded-full border border-theme-foreground/70"
          style={{
            width: 6 + index * 3,
            height: 6 + index * 3,
            // The class's dark tiles on its dark backing vanished on the
            // panel: a light backing makes them a checkerboard again.
            backgroundColor: "color-mix(in srgb, var(--color-theme-foreground) 60%, transparent)",
            backgroundSize: "6px 6px",
            backgroundPosition: "0 0, 0 3px, 3px -3px, -3px 0",
          }}
        />
      );
    case "hardness": {
      // Solid out to `preset`% of the radius, then a feather to nothing at the
      // edge. Never less than a 10% core, or 0 draws a smudge too faint to see.
      const core = Math.max(10, Math.min(100, preset));
      return (
        <span
          aria-hidden
          className="rounded-full"
          style={{
            width: BOX,
            height: BOX,
            background:
              core >= 100
                ? "var(--color-theme-foreground)"
                : `radial-gradient(circle closest-side, var(--color-theme-foreground) ${core}%, transparent 100%)`,
          }}
        />
      );
    }
    case "opacity":
      // A faint outline keeps the low end findable: a 25% fill alone sits
      // close to the panel colour.
      return (
        <span aria-hidden className="rounded-full border border-theme-foreground/40" style={{ width: BOX, height: BOX }}>
          <span
            className="block size-full rounded-full bg-theme-foreground"
            style={{ opacity: Math.max(0, Math.min(100, preset)) / 100 }}
          />
        </span>
      );
    case "sloppiness":
      return (
        <Svg>
          <path
            d={sloppyRingPath(preset / 100)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    case "blur":
      return <BlurPicture px={preset} />;
    case "stroke":
      return preset > 0 ? (
        <Svg>
          <path
            d={cornerPath(corner)}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeInBox(preset)}
            strokeLinejoin={corner > 0 ? "round" : "miter"}
          />
        </Svg>
      ) : (
        // "No stroke" — the Ban the Shapes row always showed at 0.
        <Ban aria-hidden className="size-3.5 text-theme-muted-foreground" />
      );
  }
}

/** The 16 px SVG box the line-drawn glyphs share. */
function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg aria-hidden width={BOX} height={BOX} viewBox="0 0 16 16" className="overflow-visible text-theme-foreground">
      {children}
    </svg>
  );
}

/**
 * The sloppiness ring, `amount` 0–1. Two fixed out-of-phase waves (every
 * preset the same hand, just shakier); past halfway the pen runs on past its
 * start, drifting outward, so the loop does not close. 0 is a true circle.
 * a^0.6, not a: at 16 px a linear wobble left 25 and 50 looking alike.
 */
function sloppyRingPath(amount: number): string {
  const a = Math.max(0, Math.min(1, amount));
  const R = 6;
  const C = 8;
  const overshoot = a > 0.5 ? (a - 0.5) * 2 * 0.9 : 0; // radians past the start
  const end = Math.PI * 2 + overshoot;
  const steps = 56;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end;
    const wobble = a ** 0.6 * 0.22 * (0.6 * Math.sin(3 * t + 0.7) + 0.4 * Math.sin(5 * t + 2.1));
    const drift = t > Math.PI * 2 ? ((t - Math.PI * 2) / 0.9) * 0.12 : 0;
    const r = R * (1 + wobble + drift);
    const x = C + r * Math.cos(t - Math.PI / 2);
    const y = C + r * Math.sin(t - Math.PI / 2);
    pts.push(`${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return pts.join("") + (a === 0 ? "Z" : "");
}

/**
 * Blur Intensity: the photo inside blurs by `px`, the frame does not. A square
 * root, so 1 px still reads nearly sharp and 20 px as a smear (stdDeviation
 * 0.1 → 1.8 in the 16 px box; a gentler curve left 1 and 4 looking alike). Its own ids per glyph — a shared filter id
 * would blur all four alike.
 */
function BlurPicture({ px }: { px: number }) {
  const id = React.useId();
  const sd = Math.max(0, 0.5 * Math.sqrt(Math.max(0, px)) - 0.4);
  return (
    <Svg>
      <defs>
        <clipPath id={`${id}c`}>
          <rect x="2" y="2" width="12" height="12" rx="2" />
        </clipPath>
        <filter id={`${id}f`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={sd} />
        </filter>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <g filter={`url(#${id}f)`} fill="currentColor">
          <circle cx="10.6" cy="5.6" r="1.9" />
          <path d="M1 15 L6.2 7.6 L9 11 L10.8 9.4 L15 15 Z" />
        </g>
      </g>
      <rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" strokeOpacity={0.55} />
    </Svg>
  );
}

/** The stroke corner's inside point; the arms run on to the box edge, so it
 *  reads as part of a larger shape, cropped. */
const AT = 4;
/** The largest bend the box can draw: a quarter circle to the edge. */
const MAX_BEND = BOX - AT - 1;

/**
 * A top-left corner, bent by `radiusPx`. A square root, not a straight scale:
 * Corner Radius's presets are 0 / 8 / 24 / 64 px, and a linear map drew 8 px
 * as a half-pixel nick. 64 px and up (or a circle) is the full quarter circle.
 */
function cornerPath(radiusPx: number): string {
  const r = radiusPx > 0 ? Math.min(MAX_BEND, MAX_BEND * Math.sqrt(radiusPx / 64)) : 0;
  return r > 0
    ? `M${AT} ${BOX} V${AT + r} A${r} ${r} 0 0 1 ${AT + r} ${AT} H${BOX}`
    : `M${AT} ${BOX} V${AT} H${BOX}`;
}

/** A stroke preset (px) as a line width in the box. A square root, so every
 *  row's widest presets still differ: 2 → 1.7, 4 → 2.2, 8 → 2.9, 16 → 4,
 *  20 → 4.4. A straight scale had to be capped, and 8 and 16 drew the same. */
function strokeInBox(px: number): number {
  return Math.min(4.5, 0.4 + 0.9 * Math.sqrt(Math.max(0, px)));
}
