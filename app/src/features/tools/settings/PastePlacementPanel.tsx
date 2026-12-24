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
import { useT } from "@/lib/i18n";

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
  const t = useT();
  return (
    // A pointerdown outside `[data-paste-overlay]` commits the paste. These
    // buttons act ON the paste, so they count as part of it.
    <div data-paste-overlay="true" data-testid="paste-actions-panel" className={PANEL_SECTION}>
      <SectionHeader
        title={sourceSize ? t("tools.paste.titleSize", { width: sourceSize.w, height: sourceSize.h }) : t("tools.paste.title")}
        info={t("tools.paste.info")}
      />
      <div className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]">
        {/* Lit, as on the bar: the lead action for a fresh paste. */}
        <ToolButton
          stacked
          active
          className="flex-1"
          disabled={!canCompress}
          onClick={onCompress}
          title={t("tools.paste.compress.title")}
        >
          <Minimize2 /> <span>{t("tools.paste.compress")}</span>
        </ToolButton>
        <ActionTile
          icon={filled ? Shrink : Expand}
          label={filled ? t("tools.paste.fit") : t("tools.paste.fill")}
          onClick={onFitFill}
          title={filled ? t("tools.paste.fit.title") : t("tools.paste.fill.title")}
        />
        {/* Enter on these does what they say, not Place (`PASTE_OWN_ENTER`). */}
        {onNewImage && (
          <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
            <ActionTile
              icon={ImagePlus}
              label={t("tools.paste.newImage")}
              onClick={onNewImage}
              title={t("tools.paste.newImage.title")}
            />
          </span>
        )}
        <span {...{ [PASTE_OWN_ENTER]: "" }} className="contents">
          <ActionTile icon={Trash2} label={t("tools.paste.delete")} onClick={onDelete} title={t("tools.paste.delete.title")} />
        </span>
        <ActionTile icon={Check} label={t("tools.paste.place")} onClick={onPlace} title={t("tools.paste.place.title")} />
      </div>
    </div>
  );
}
