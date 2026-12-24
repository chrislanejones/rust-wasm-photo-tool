// "Camera info: Keep all · Remove location · Remove all" — the export choice
// (Night 11-21, 231, ADR-108), shown in the Export dialog's Selected and All
// panes. It reads and writes the two preferences Settings › Security already
// had (`exifKeep`, `exifStripMode`), so the choice is remembered, syncs, and
// the two places can never disagree.
//
// A recipe that saved its own choice shows it here, locked, because that is
// what its files will carry.
//
// In the Export dialog it is a "Privacy & Metadata" drop-down (Chris,
// 11-24-2026): shut by default, with the current choice ("Remove All
// Metadata") pushed to its right, so the setting is never hidden while it
// takes no room.
import { Eraser, MapPinOff, Tag } from "lucide-react";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ControlRow } from "@/components/ui/control-row";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { cameraInfoOf, prefsForCameraInfo, type CameraInfo } from "@/lib/exif/cameraInfo";
import { useT, type MessageKey } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences";

const OPTIONS = [
  { id: "keep", label: "camera.keep", icon: Tag, title: "camera.keep.tooltip" },
  { id: "location", label: "camera.location", icon: MapPinOff, title: "camera.location.tooltip" },
  { id: "all", label: "camera.all", icon: Eraser, title: "camera.all.tooltip" },
] as const;

/** The drop-down's summary: the choice said in full, since out of the row its
 *  short label ("Keep all") would not say keep all OF WHAT. */
const SUMMARY = {
  keep: "camera.keep.summary",
  location: "camera.location.summary",
  all: "camera.all.summary",
} as const satisfies Record<CameraInfo, MessageKey>;

const SAYS = {
  keep: "camera.keep.body",
  location: "camera.location.body",
  all: "camera.all.body",
} as const satisfies Record<CameraInfo, MessageKey>;

export function CameraInfoPicker({
  recipeChoice,
  variant = "row",
}: {
  recipeChoice?: CameraInfo;
  /** `row` — a plain labeled row. `dropdown` — the Export dialog's
   *  "Privacy & Metadata" section, shut until opened. */
  variant?: "row" | "dropdown";
}) {
  const t = useT();
  const [prefs, applyPrefs] = usePreferences();
  const value = recipeChoice ?? cameraInfoOf(prefs);
  const row = (
    <ControlRow label={t("camera.label")} variant={variant === "dropdown" ? "section" : "row"}>
      {({ labelId }) => (
        <div className="space-y-1">
          <ToolButtonGroup<CameraInfo>
            aria-labelledby={labelId}
            columns={3}
            value={value}
            disabled={recipeChoice !== undefined}
            onChange={(c) => applyPrefs({ ...prefs, ...prefsForCameraInfo(c, prefs.exifStripMode) })}
            options={OPTIONS.map((o) => ({ ...o, label: t(o.label), title: t(o.title) }))}
          />
          <p data-testid="camera-info-says" className="text-2xs text-theme-muted-foreground">
            {recipeChoice !== undefined ? t("camera.fromRecipe", { body: t(SAYS[value]) }) : t(SAYS[value])}
          </p>
        </div>
      )}
    </ControlRow>
  );
  if (variant === "row") return row;
  return (
    <CollapsibleSection label={t("camera.section")} summary={t(SUMMARY[value])}>
      {row}
    </CollapsibleSection>
  );
}
