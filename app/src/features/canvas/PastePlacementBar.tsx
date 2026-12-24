// The pasted image's action bar, parked under its bounding box.
//
// Same CanvasActionBar as the Perspective quad and the shape bar: the look,
// clamping and pointer rules live in components/ui/canvas-action-bar.tsx. This
// file only decides where the bar hangs (under the box's lowest corner, rotated
// with it, projected from the live canvas rect so it tracks pan and zoom) and
// what it carries.
//
// What it carries — the things people do when one image lands on another:
//   • Resize & Compress (lit, the lead action): a pasted screenshot is often
//     4K, laid on a photo to explain something. Those pixels are dead weight
//     and make every drag frame slow; one click resamples the paste to the
//     size it is shown at, or to half that when it already fits 1:1.
//   • Fill / Fit: cover the canvas (the paste becomes the new background) or
//     fit it whole inside, centered.
//   • New image: "oops, I meant a new photo" — drop the layer and add the
//     pasted file to the gallery instead.
//   • Delete: Esc, as a button.
//   • Place: Enter, as a button.
//
// Room: the bar shows only where it fits under the box, inside the part of the
// window no panel covers (the gallery strip sits OVER canvas bars, so a bar
// clamped to the window's bottom edge hid under it). A paste too big for that
// opens Tools › Layers instead, which carries the same actions
// (PastePlacementPanel); the bar then stays out of the way.
import { Check, Expand, ImagePlus, Minimize2, Shrink, Trash2 } from "lucide-react";
import {
  CanvasActionBar,
  CanvasActionBarButton,
  CanvasActionBarText,
} from "@/components/ui/canvas-action-bar";
import { PASTE_OWN_ENTER, type PastePlacementRect } from "@/hooks/usePastePlacementTool";
import { pasteBarPlacement, type PastePlacementActions } from "./pastePlacementActions";
import { useT } from "@/lib/i18n";

interface Props extends PastePlacementActions {
  rect: PastePlacementRect | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Tools › Layers is open and shows these actions, so a bar with no room of
   *  its own can step aside rather than sit on the image. */
  shownInPanel: boolean;
}

export function PastePlacementBar({ rect, canvasRef, shownInPanel, ...actions }: Props) {
  const t = useT();
  const canvas = canvasRef.current;
  if (!rect || !actions.sourceSize || !canvas) return null;
  const { x, y, fits, maxY } = pasteBarPlacement(rect, canvas);
  if (!fits && shownInPanel) return null;

  return (
    // A pointerdown outside `[data-paste-overlay]` commits the paste; the bar
    // is part of the placement, so it must not count as "outside".
    <div data-paste-overlay="true">
      <CanvasActionBar
        x={x}
        // No room under the box and no panel showing the actions: keep the
        // bar where it can be seen, over the box's lower edge.
        y={fits ? y : Math.max(0, maxY)}
        label={t("canvas.paste.bar")}
        data-testid="paste-actions"
      >
        <PasteBarButtons {...actions} sourceSize={actions.sourceSize} />
      </CanvasActionBar>
    </div>
  );
}

function PasteBarButtons({
  sourceSize,
  canCompress,
  onCompress,
  filled,
  onFitFill,
  onNewImage,
  onDelete,
  onPlace,
}: PastePlacementActions & { sourceSize: { w: number; h: number } }) {
  const t = useT();
  return (
    <>
      <CanvasActionBarButton
        onClick={onCompress}
        disabled={!canCompress}
        // Lit: the lead action, the one a freshly pasted image most often needs.
        className="bg-theme-muted"
        title={t("canvas.paste.compress.title")}
      >
        <Minimize2 aria-hidden className="size-4" /> {t("canvas.paste.compress")}
      </CanvasActionBarButton>
      <CanvasActionBarText>
        {sourceSize.w} × {sourceSize.h}
      </CanvasActionBarText>
      <span aria-hidden className="mx-0.5 h-4 w-px bg-theme-sidebar-border" />
      <CanvasActionBarButton
        onClick={onFitFill}
        title={t(filled ? "canvas.paste.fit.title" : "canvas.paste.fill.title")}
      >
        {filled ? <Shrink aria-hidden className="size-4" /> : <Expand aria-hidden className="size-4" />}
        {t(filled ? "canvas.paste.fit" : "canvas.paste.fill")}
      </CanvasActionBarButton>
      {/* Enter on these does what they say, not Place (`PASTE_OWN_ENTER`). */}
      {onNewImage && (
        <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
          <CanvasActionBarButton onClick={onNewImage} title={t("canvas.paste.newImage.title")}>
            <ImagePlus aria-hidden className="size-4" /> {t("canvas.paste.newImage")}
          </CanvasActionBarButton>
        </span>
      )}
      <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
        <CanvasActionBarButton onClick={onDelete} title={t("canvas.paste.delete.title")}>
          <Trash2 aria-hidden className="size-4" /> {t("canvas.paste.delete")}
        </CanvasActionBarButton>
      </span>
      <span aria-hidden className="mx-0.5 h-4 w-px bg-theme-sidebar-border" />
      <CanvasActionBarButton onClick={onPlace} title={t("canvas.paste.place.title")}>
        <Check aria-hidden className="size-4" /> {t("canvas.paste.place")}
      </CanvasActionBarButton>
    </>
  );
}
