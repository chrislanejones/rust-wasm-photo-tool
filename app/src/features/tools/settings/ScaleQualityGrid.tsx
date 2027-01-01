// Resize & Compress's quick values as ONE matrix: Scale down, Quality across,
// a cell sets both drafts. It stands in for the two preset rows; the tracks and
// number boxes under it stay for exact values.
//
// A DRAFT, NOT AN ACTION. A cell writes what the two sliders write and nothing
// else: Apply still commits. Hover and focus only change the readout line; they
// never encode, and never touch the drafts.
//
// A GRID, not a radio group. In a radio group an arrow selects, which here
// would start a measurement for every cell passed over. So: one Tab stop,
// arrows move, Enter or Space (the button's own click) picks.
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Check, Grid3x3, SlidersHorizontal } from "lucide-react";
import { ToolButton } from "@/components/ui/tool-button";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { useT } from "@/lib/i18n";
import { GRID_SCALES, QUALITY_PRESETS, scaledSize } from "@/lib/resizePresets";
import { cn } from "@/lib/utils";
import type { ResizeView } from "./resizeView";

const COLS = QUALITY_PRESETS.length;
const CELLS = GRID_SCALES.flatMap((scale) => QUALITY_PRESETS.map((quality) => ({ scale, quality })));
const ROW = "grid grid-cols-[2.25rem_repeat(4,minmax(0,1fr))] gap-1";

/** What the panel grows by, in px, for the fit check (`data-fit-extra`,
 *  panel-density.tsx): the switch with its gap, and the grid with its gap less
 *  the two preset rows it replaces. e2e/resize-grid.spec.ts holds the real
 *  growth to these. */
const SWITCH_PX = 46;
const GRID_PX = 104;

interface Props {
  view: ResizeView;
  onViewChange: (view: ResizeView) => void;
  /** The photo's size: Scale's baseline. */
  imageWidth: number;
  imageHeight: number;
  /** The drafts. */
  width: number;
  height: number;
  quality: number;
  onPick: (scale: number, quality: number) => void;
  /** What Apply would save: its format, and the measured size, "…" while it
   *  is measured, or "—". Never an estimate. */
  weightFormat: string;
  weight: string;
  disabled?: boolean;
  /** Set when this leaves the page with focus inside it. */
  focusLost: RefObject<boolean>;
}

/** The room the fit check must find before the switch is offered, and, once
 *  it is, before the grid could be opened without a scroll. */
export function gridRoomNeeded(offered: boolean, view: ResizeView): number {
  if (!offered) return SWITCH_PX + GRID_PX;
  return view === "grid" ? 0 : GRID_PX;
}

export function ScaleQualityPicker({ view, onViewChange, focusLost, ...grid }: Props) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  // Runs before the nodes go, so the focused element is still inside.
  useLayoutEffect(() => {
    const el = root.current;
    return () => {
      focusLost.current = !!el?.contains(document.activeElement);
    };
  }, [focusLost]);
  return (
    <div ref={root} className="mb-3 space-y-2" data-testid="resize-view">
      <ToolButtonGroup<ResizeView>
        aria-label={t("resize.view")}
        value={view}
        onChange={onViewChange}
        disabled={grid.disabled}
        options={[
          { id: "sliders", label: t("resize.view.sliders"), icon: SlidersHorizontal },
          { id: "grid", label: t("resize.view.grid"), icon: Grid3x3 },
        ]}
      />
      {view === "grid" && <ScaleQualityGrid {...grid} />}
    </div>
  );
}

function ScaleQualityGrid({
  imageWidth,
  imageHeight,
  width,
  height,
  quality,
  onPick,
  weightFormat,
  weight,
  disabled,
}: Omit<Props, "view" | "onViewChange" | "focusLost">) {
  const t = useT();
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  // Where the arrows are; forgotten when focus leaves, so Tab comes back in
  // on the checked cell.
  const [rove, setRove] = useState<number | null>(null);

  // Lit only on an exact match, both sides: 1001 px of 4000 reads "25%" on the
  // slider and is not the 25% cell. The LAST match, so a photo so small that
  // two scales round to one size still shows its own size as 100%.
  const isScale = (scale: number) => {
    const s = scaledSize(imageWidth, imageHeight, scale);
    return s.w === width && s.h === height;
  };
  const activeScale = [...GRID_SCALES].reverse().find(isScale);
  const activeQuality = QUALITY_PRESETS.find((q) => q === quality);
  const checked = CELLS.findIndex((c) => c.scale === activeScale && c.quality === activeQuality);
  const tabStop = rove ?? (checked >= 0 ? checked : 0);

  const shown = hovered ?? focused;
  const preview = shown !== null && shown !== checked ? CELLS[shown] : null;
  const size = preview ? scaledSize(imageWidth, imageHeight, preview.scale) : { w: width, h: height };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const from = cells.current.indexOf(e.target as HTMLButtonElement);
    if (from < 0 || e.altKey || e.metaKey) return;
    const col = from % COLS;
    let to: number;
    switch (e.key) {
      case "ArrowRight":
        to = col < COLS - 1 ? from + 1 : from;
        break;
      case "ArrowLeft":
        to = col > 0 ? from - 1 : from;
        break;
      case "ArrowDown":
        to = from + COLS < CELLS.length ? from + COLS : from;
        break;
      case "ArrowUp":
        to = from >= COLS ? from - COLS : from;
        break;
      case "Home":
        to = e.ctrlKey ? 0 : from - col;
        break;
      case "End":
        to = e.ctrlKey ? CELLS.length - 1 : from - col + COLS - 1;
        break;
      default:
        return;
    }
    // At an edge too: the arrow would scroll the settings instead.
    e.preventDefault();
    cells.current[to]?.focus();
  };

  return (
    <div className="space-y-1">
      <div
        role="grid"
        aria-label={t("resize.grid")}
        aria-disabled={disabled || undefined}
        className="space-y-1"
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHovered(null)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setFocused(null);
          setRove(null);
        }}
      >
        <div role="row" className={cn(ROW, "h-4 items-center text-center text-2xs tabular-nums")}>
          <span role="columnheader" className="whitespace-nowrap text-left text-theme-muted-foreground">
            {t("resize.scale")}
          </span>
          {QUALITY_PRESETS.map((q, i) => (
            <span
              key={q}
              role="columnheader"
              aria-label={`${t("resize.quality")} ${q}%`}
              className={cn(
                i === 0 && "col-start-2",
                q === activeQuality ? "font-semibold text-theme-foreground" : "text-theme-muted-foreground",
              )}
            >
              {q}%
            </span>
          ))}
        </div>
        {GRID_SCALES.map((scale, r) => {
          const s = scaledSize(imageWidth, imageHeight, scale);
          return (
            <div key={scale} role="row" className={ROW}>
              <span
                role="rowheader"
                aria-label={`${t("resize.scale")} ${scale}%`}
                className={cn(
                  "flex items-center text-2xs tabular-nums",
                  scale === activeScale ? "font-semibold text-theme-foreground" : "text-theme-muted-foreground",
                )}
              >
                {scale}%
              </span>
              {QUALITY_PRESETS.map((q, c) => {
                const i = r * COLS + c;
                const lit = i === checked;
                return (
                  <ToolButton
                    key={q}
                    ref={(el) => {
                      cells.current[i] = el;
                    }}
                    role="gridcell"
                    aria-selected={lit}
                    aria-label={t("resize.grid.cell", { scale, quality: q, width: s.w, height: s.h })}
                    tabIndex={i === tabStop ? 0 : -1}
                    active={lit}
                    disabled={disabled}
                    onClick={() => {
                      onPick(scale, q);
                      // The readout goes back to the draft, now this cell.
                      setFocused(null);
                    }}
                    onFocus={() => {
                      setFocused(i);
                      setRove(i);
                      // The latest of the two speaks: a mouse left resting on
                      // a cell must not hold the line while arrows move.
                      setHovered(null);
                    }}
                    // A tap is a pick, not a hover that would never leave.
                    onPointerEnter={(e) => setHovered(e.pointerType === "touch" ? null : i)}
                    className={cn(
                      "h-7 px-0 py-0",
                      !lit && (scale === activeScale || q === activeQuality) && "bg-theme-primary/10",
                    )}
                  >
                    {lit ? <Check aria-hidden /> : <span aria-hidden>·</span>}
                  </ToolButton>
                );
              })}
            </div>
          );
        })}
      </div>
      {/* One reserved line. The size belongs to the DRAFT, so it steps aside
          while the line describes another cell. */}
      <p
        className="flex h-4 items-center justify-between gap-2 whitespace-nowrap text-2xs tabular-nums text-theme-muted-foreground"
        data-testid="resize-grid-readout"
        data-preview={preview ? "" : undefined}
      >
        <span className={preview ? undefined : "text-theme-foreground"}>
          {t("resize.grid.readout", {
            dimensions: `${size.w}×${size.h}`,
            quality: preview?.quality ?? quality,
          })}
        </span>
        {!preview && (
          <span title={t("resize.grid.weight.title", { format: weightFormat })} data-testid="resize-grid-weight">
            {weightFormat} {weight}
          </span>
        )}
      </p>
    </div>
  );
}
