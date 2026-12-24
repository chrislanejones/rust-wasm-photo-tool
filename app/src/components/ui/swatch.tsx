// One round color swatch — the ColorSwatchGrid tile and the color picker's
// saved-palette tile (which used to carry its own copy, `PaletteSwatch`, of this
// exact button). Its own module because the grid imports the picker, so the
// picker importing the grid back would be a cycle.
import type * as React from "react";
import { X } from "lucide-react";
import type { RadioItemProps } from "@/components/ui/use-radio-group";
import { useT } from "@/lib/i18n";
import { swatchInk } from "@/lib/swatchInk";
import { useSwatchBackdrops } from "@/lib/useSwatchBackdrops";

interface SwatchProps {
  color: string;
  /** What the circle SHOWS when it isn't `color` itself — the lit swatch of a
   *  row that carries an opacity shows the color at that opacity. */
  shows?: string;
  /** A number in the middle (the Alt opacity steps' percents). */
  text?: string;
  /** The color the row started on, while Opacity or Tints & Shades is on:
   *  a dashed border like the "+" swatch's (Chris, 12-01-2026), in an ink
   *  that contrasts with this swatch in either theme. */
  original?: boolean;
  active: boolean;
  onClick: () => void;
  onRemove?: () => void;
  /** The × shows all the time, not only on hover or focus — the color
   *  dialog's palette, which is there to be edited. */
  removeAlwaysVisible?: boolean;
  disabled?: boolean;
  /** Accessible name. Defaults to "Color #hex" (or the checkerboard's name). */
  label?: string;
  /** Accessible name of the remove badge. Defaults to "Remove #hex". */
  removeLabel?: string;
  title?: string;
  /** Radio semantics from the group that owns this swatch (ColorSwatchGrid).
   *  A swatch picks exactly one color, so inside a grid it is a radio: its
   *  lit ring is otherwise a state nothing announces. */
  radio?: RadioItemProps;
}

export function Swatch({
  color,
  shows,
  text,
  original = false,
  active,
  onClick,
  onRemove,
  removeAlwaysVisible = false,
  disabled,
  label,
  removeLabel,
  title,
  radio,
}: SwatchProps) {
  const t = useT();
  // The "transparent" entry is the transparent backing canvas: render the same
  // transparency checkerboard the canvas itself shows (`.checkerboard-canvas`,
  // styles.css — also used by CanvasArea) instead of a flat panel-colored
  // square, so the swatch reads as "no fill / checkerboard". Solid colors keep
  // their flat fill.
  const paint = shows ?? color;
  const isTransparent = paint === "transparent";
  // A translucent pick from the dialog arrives as `#rrggbbaa`. Flat-filled it
  // reads as a darker opaque color (50% blue looks navy on the dark panel),
  // so it sits on the swatch checkerboard the same way the dialog previews it.
  const isTranslucent = /^#[0-9a-f]{8}$/i.test(paint) && !/ff$/i.test(paint);
  // Black or white, whichever reads on what this swatch shows (lib/swatchInk):
  // the number and the original's dashes. Only worked out when drawn.
  const backdrops = useSwatchBackdrops();
  const ink = text || original ? swatchInk(paint, backdrops) : null;
  // The dashes sit on the 2px border RING. On a see-through swatch the color
  // fills only the inside (the span below), so the ring shows the bare
  // checkerboard: score the dashes against THAT, not the blended color
  // (review of #555 — black at 60% drew white dashes on a light checker).
  const dashInk = original
    ? isTranslucent || isTransparent
      ? swatchInk("transparent", backdrops).ink
      : ink?.ink
    : undefined;
  const fill = isTransparent || isTranslucent ? {} : { backgroundColor: paint };
  return (
    <span className="relative inline-flex group/swatch">
      <button
        type="button"
        {...radio}
        onClick={onClick}
        disabled={disabled}
        className={[
          "relative w-6 h-6 rounded-full border-2 transition-all overflow-hidden",
          original ? "border-dashed" : "border-transparent",
          isTransparent && "checkerboard-canvas",
          isTranslucent && "checkerboard",
          disabled && "opacity-40 pointer-events-none",
          active
            ? "scale-110 ring-2 ring-theme-ring ring-offset-1 ring-offset-theme-sidebar"
            : "hover:scale-105",
        ]
          .filter(Boolean)
          .join(" ")}
        style={dashInk ? { ...fill, borderColor: dashInk } : fill}
        aria-label={label ?? (color === "transparent" ? t("commands.ui.swatch.transparent") : t("commands.ui.swatch.color", { color }))}
        title={title}
      >
        {isTranslucent && (
          <span className="block h-full w-full" style={{ backgroundColor: paint }} />
        )}
        {text && (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center font-mono text-2xs font-bold"
            style={ink ? { color: ink.ink, textShadow: `0 0 2px ${ink.halo}, 0 0 1px ${ink.halo}` } : undefined}
          >
            {text}
          </span>
        )}
      </button>
      {onRemove && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className={[
            "absolute -top-1 -right-1 items-center justify-center w-3.5 h-3.5 rounded-full bg-theme-sidebar text-theme-muted-foreground border border-theme-border hover:text-theme-foreground",
            removeAlwaysVisible ? "flex" : "hidden group-hover/swatch:flex group-focus-within/swatch:flex",
          ].join(" ")}
          aria-label={removeLabel ?? t("commands.ui.swatch.remove", { color })}
        >
          <X className="h-2 w-2" />
        </button>
      )}
    </span>
  );
}

/** A round ACTION in a swatch row — the "+" (dashed) and the palette's
 *  Reset: the size and ring of a swatch, but a button, not a color. One
 *  primitive so a swatch row has no hand-rolled buttons of its own. `open`
 *  lights it while the dialog it opened is up. */
export function SwatchAction({
  open = false,
  dashed = false,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { open?: boolean; dashed?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={[
        "flex items-center justify-center w-6 h-6 rounded-full border-2 transition-all",
        open
          ? "border-theme-primary bg-theme-primary/15 text-theme-primary"
          : `${dashed ? "border-dashed " : ""}border-theme-border bg-theme-muted/20 text-theme-muted-foreground hover:text-theme-foreground hover:border-theme-foreground/50`,
        props.disabled && "opacity-40 pointer-events-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </button>
  );
}
