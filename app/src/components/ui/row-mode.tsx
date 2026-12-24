// THE SMALL PRINT UNDER A ROW THAT HAS A SECOND FORM (Chris, 12-01-2026).
//
//   Fill Color
//   ( ) ( ) ( ) ( ) ( ) ( ) ( )
//   ( ) ( ) ( ) ( ) ( ) ( ) (+)
//   Opacity 100%  Alt              Tints & Shades  Ctrl
//
// A modifier key on its own is invisible: nobody finds "hold Alt over the
// swatches" by looking. So every row with a modifier form says so in small
// print under it, and the words are a BUTTON — the same mode for a mouse
// without the key, for touch, and for the keyboard (a screen reader hears
// "Tints and shades, toggle button, not pressed"). The key is the shortcut,
// never the only way in. Lit (primary) while its mode is on; the row's
// ModeRing says the same thing round the whole row.
//
// One component for the swatch rows (Opacity · Alt, Tints & Shades · Ctrl)
// and Corner Radius (One corner · Alt), so a new modifier row reads the same.
import type * as React from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { isMac as MAC, shortcutLabel } from "@/lib/platform";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The key as this platform's keyboard prints it. The Ctrl tap
 *  (useAltOverRow's `onCtrlTap`) reads `e.key === "Control"` and nothing
 *  else, so on a Mac it is ⌃ Control, not ⌘ — hence "Control", not "Ctrl". */
function keyName(key: "Alt" | "Ctrl"): string {
  if (!MAC) return key;
  return shortcutLabel(key === "Alt" ? "Alt" : "Control", true);
}

/** The bar under the row: one mode on the left, one on the right. */
export function RowModes({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      data-slot="row-modes"
      className={cn("flex min-h-4 items-center justify-between gap-2 text-2xs", className)}
    >
      {children}
    </div>
  );
}

interface RowModeButtonProps {
  /** The mode's words — what the button says. */
  children: React.ReactNode;
  /** The modifier that reaches the same mode, printed after the words. */
  keyHint: "Alt" | "Ctrl";
  /** HOLD (Alt: while held) or TAP (Ctrl: on until tapped again) — for the
   *  hover text. */
  how: "hold" | "tap";
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  /** Accessible name, when the words alone don't say it (a readout's value). */
  "aria-label"?: string;
  className?: string;
}

export function RowModeButton({
  children,
  keyHint,
  how,
  active,
  onClick,
  disabled,
  "aria-label": ariaLabel,
  className,
}: RowModeButtonProps) {
  const t = useT();
  const key = keyName(keyHint);
  const hover =
    how === "hold"
      ? t("commands.ui.rowMode.hold", { key: keyHint === "Alt" && MAC ? "⌥ Option" : keyHint })
      : t("commands.ui.rowMode.tap", { key: keyHint === "Ctrl" && MAC ? "⌃ Control" : keyHint });
  // Its own provider: a swatch row renders in panels, dialogs and popovers,
  // and a row must never crash for want of one up the tree.
  return (
    <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-slot="row-mode"
          onClick={onClick}
          disabled={disabled}
          aria-pressed={active}
          aria-label={ariaLabel}
          className={cn(
            "inline-flex items-center gap-1 rounded-sm px-0.5 tabular-nums transition hover:text-theme-primary disabled:opacity-40",
            active ? "text-theme-primary" : "text-theme-muted-foreground",
            className,
          )}
        >
          <span>{children}</span>
          {/* The key is drawn from `data-key` by CSS (styles.css), not
              written as text: axe reads even aria-hidden text as the
              button's visible words, and they must be in its name
              (label-content-name-mismatch, 12-21-2026). */}
          <kbd
            aria-hidden
            data-key={key}
            className={cn(
              "rounded-sm border px-1 py-px font-sans leading-none",
              active ? "border-theme-primary/60" : "border-theme-border",
            )}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-56 text-2xs leading-relaxed">
        {hover}
      </TooltipContent>
    </Tooltip>
    </TooltipProvider>
  );
}
