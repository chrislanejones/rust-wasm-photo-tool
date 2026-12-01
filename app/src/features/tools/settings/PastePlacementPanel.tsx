// Tools › Layers' block for a pending paste: the same actions as the bar under
// the pasted box (features/canvas/PastePlacementBar.tsx). A paste too big to
// leave room for that bar opens this tile instead, so the actions are never out
// of reach.
import { Check, Expand, ImagePlus, Minimize2, Shrink, Trash2 } from "lucide-react";
import { ActionTile } from "@/components/ui/action-tile";
import { ToolButton } from "@/components/ui/tool-button";
import { SectionHeader } from "@/components/ui/section-header";
import { PANEL_SECTION } from "@/lib/styles";
import type { PastePlacementActions } from "@/features/canvas/pastePlacementActions";
import { PASTE_OWN_ENTER } from "@/hooks/usePastePlacementTool";

export function PastePlacementPanel({
  sourceSize,
  canCompress,
  onCompress,
  filled,
  onFitFill,
  onNewImage,
  onDelete,
  onPlace,
}: PastePlacementActions) {
  return (
    // A pointerdown outside `[data-paste-overlay]` commits the paste. These
    // buttons act ON the paste, so they count as part of it.
    <div data-paste-overlay="true" data-testid="paste-actions-panel" className={PANEL_SECTION}>
      <SectionHeader
        title={sourceSize ? `Pasted image · ${sourceSize.w} × ${sourceSize.h}` : "Pasted image"}
        info="Drag the box to move it, its handles to resize, the knob to rotate. Place bakes it into the layer (Enter); Delete removes it (Esc)."
      />
      <div className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]">
        {/* Lit, as on the bar: the lead action for a fresh paste. */}
        <ToolButton
          stacked
          active
          className="flex-1"
          disabled={!canCompress}
          onClick={onCompress}
          title="Resize & Compress — keep only the pixels you need"
        >
          <Minimize2 /> <span>Resize &amp; Compress</span>
        </ToolButton>
        <ActionTile
          icon={filled ? Shrink : Expand}
          label={filled ? "Fit" : "Fill"}
          onClick={onFitFill}
          title={filled ? "Fit — show the whole image inside the canvas" : "Fill — cover the canvas edge to edge"}
        />
        {/* Enter on these does what they say, not Place (`PASTE_OWN_ENTER`). */}
        {onNewImage && (
          <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
            <ActionTile
              icon={ImagePlus}
              label="New image"
              onClick={onNewImage}
              title="New image — add it to the gallery as its own photo instead"
            />
          </span>
        )}
        <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
          <ActionTile icon={Trash2} label="Delete" onClick={onDelete} title="Delete — remove the pasted image (Esc)" />
        </span>
        <ActionTile icon={Check} label="Place" onClick={onPlace} title="Place — bake it into the layer (Enter)" />
      </div>
    </div>
  );
}
