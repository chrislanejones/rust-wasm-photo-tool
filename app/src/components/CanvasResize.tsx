import { useCallback, useEffect, useState } from "react";
import {
  PanelAction,
  PanelActionBar,
} from "@/components/ui/panel-action-bar";
import { DimensionFields } from "@/components/DimensionFields";
import { useScaleBaseline } from "@/hooks/useScaleBaseline";
import { useT } from "@/lib/i18n";

interface Props {
  /** Current canvas (image) dimensions. */
  width: number;
  height: number;
  disabled?: boolean;
  /** Apply the canvas-size change — runs in Rust (`resize_canvas`), which
   *  re-lays the photo at its native resolution (NO resample). */
  onApply: (w: number, h: number) => void;
  /** Deletes the artboard's Background layer outright (not a resize-to-zero —
   *  a real layer removal). Only meaningful on an artboard doc. */
  onRemove: () => void;
  canRemove: boolean;
}

/**
 * Canvas-size control for Layer Settings — reuses the Resize tool's shared
 * {@link DimensionFields} (Scale %, W×H, aspect lock) so it matches that panel
 * exactly, plus an Apply button. This is a Photoshop-style **Canvas Size**
 * change (the backing document grows/shrinks, the photo stays at its native
 * resolution, centered, and the new area fills with the backing color) — it does
 * NOT resample the image. The work runs in Rust (`resize_canvas`); this only
 * collects the target dimensions.
 */
export function CanvasResize({
  width,
  height,
  disabled,
  onApply,
  onRemove,
  canRemove,
}: Props) {
  const t = useT();
  const [w, setW] = useState(String(width));
  const [h, setH] = useState(String(height));
  const [lockAspect, setLockAspect] = useState(true);

  // Reset the fields whenever the source dims change (new image / after apply).
  useEffect(() => {
    setW(String(width));
    setH(String(height));
  }, [width, height]);

  const widthPercent =
    width > 0 && parseInt(w, 10) > 0
      ? Math.round((parseInt(w, 10) / width) * 100)
      : 100;

  const onWidthChange = useCallback(
    (val: string) => {
      setW(val);
      const nw = parseInt(val, 10);
      if (!isNaN(nw) && nw > 0 && lockAspect && width > 0) {
        setH(String(Math.round((nw / width) * height)));
      }
    },
    [lockAspect, width, height],
  );
  const onHeightChange = useCallback(
    (val: string) => {
      setH(val);
      const nh = parseInt(val, 10);
      if (!isNaN(nh) && nh > 0 && lockAspect && height > 0) {
        setW(String(Math.round((nh / height) * width)));
      }
    },
    [lockAspect, width, height],
  );
  // Escape in the Scale box puts back both sides, not the percent.
  const { setBoth, restoreBaseline } = useScaleBaseline(w, h, setW, setH);
  const onPercentChange = useCallback(
    (pct: number) => {
      setBoth(
        String(Math.max(1, Math.round((width * pct) / 100))),
        String(Math.max(1, Math.round((height * pct) / 100))),
      );
    },
    [width, height, setBoth],
  );

  const targetW = parseInt(w, 10);
  const targetH = parseInt(h, 10);
  const changed =
    targetW > 0 &&
    targetH > 0 &&
    (targetW !== width || targetH !== height);

  return (
    <div className="space-y-3">
      {/* Compact, the Resize panel's line: "W [ ] H [ ] [lock]", then Scale
          with its preset circles (10–100% of the current canvas). Canvas Size
          never resamples, so it has no Quality, Method or format. */}
      <DimensionFields
        compact
        scaleLast
        width={w}
        height={h}
        widthPercent={widthPercent}
        lockAspect={lockAspect}
        disabled={disabled}
        onWidthChange={onWidthChange}
        onHeightChange={onHeightChange}
        onPercentChange={onPercentChange}
        scaleBaseline={restoreBaseline}
        onToggleLock={() => setLockAspect((v) => !v)}
        // Per-photo (UI_CONSISTENCY §9). Default: the canvas as it is now.
        edited={{
          isEdited: targetW !== width || targetH !== height,
          onReset: () => {
            setW(String(width));
            setH(String(height));
          },
          disabled,
        }}
      />

      {/* Side by side, on ONE line. The two-up bar pushes the pair apart at
          their own widths, and "Remove canvas" + "Resize canvas → 1168×784"
          never fit the 226px column: 246px idle, 325px with a target, so the
          bar wrapped into a staircase (ADR-056's open question; Chris,
          09-22-2026: side by side). The panel's heading already says what
          these act on, and the width/height fields right above show the
          target, so the visible labels are the verbs; the accessible names
          keep the object ("Remove canvas" contains "Remove", WCAG 2.5.3).
          Destructive first, primary on the right edge — source order is the
          layout. Equal halves since 09-24-2026 (Chris: "50% and 50% width"):
          the verb-only labels are short and fixed, so the old reason against
          `flex-1` halves — a dynamic label wrapping to three lines — is gone. */}
      <PanelActionBar layout="halves" foot>
        <PanelAction
          tone="destructive"
          disabled={disabled || !canRemove}
          onClick={onRemove}
          aria-label={t("tools.canvas.remove.name")}
        >
          {t("tools.canvas.remove")}
        </PanelAction>
        <PanelAction
          disabled={disabled || !changed}
          onClick={() => onApply(targetW, targetH)}
          aria-label={changed ? t("tools.canvas.resize.nameTo", { width: targetW, height: targetH }) : t("tools.canvas.resize.name")}
        >
          {t("tools.canvas.resize")}
        </PanelAction>
      </PanelActionBar>
    </div>
  );
}
