import { useId, useSyncExternalStore } from "react";
import { Clock, Download, History } from "lucide-react";
import { SizeSlider } from "@/components/ui/size-slider";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import {
  MAX_HISTORY_MIN,
  MAX_HISTORY_MAX,
  type Preferences,
} from "@/lib/preferences";
import { PaneHeading } from "@/components/ui/pane-heading";
import { Button } from "@/components/ui/button";
import { canInstall, install, subscribeInstall } from "@/lib/pwa/installPrompt";
import { BadgeField } from "@/components/ui/badge-field";
import { MAX_SECTIONS, SECTION_ORDER } from "@/lib/reviewSections";
import { SECTION_NAMES } from "@/features/canvas/reviewLayout";
import { SECTION_ICONS } from "@/features/canvas/reviewSectionIcons";

/**
 * Settings → General pane. App-wide preferences, persisted via
 * `lib/preferences.ts` (`usePreferences`, localStorage key `image-horse-prefs`):
 * - Undo history depth (50–1000), applied to the WASM engine via Apply & Save.
 * - Review: the sections the panel opens with, in order.
 * - Idle screen timeout (drives the "Continue with Image Horse" overlay).
 *
 * ── Roadmap (each = add a field on `Preferences` + a control below) ───────────
 * The prefs store + this pane are the foundation; future settings just plug in.
 *
 * • Export defaults ⭐ (highest value — Image Horse is a compression tool first):
 *     default format / quality / EXIF keep-strip. Seed `defaultToolSettings`
 *     + the EXIF policy from prefs on load; the Compress panel owns the live
 *     controls.
 * • Appearance:
 *     - Accent color — the warm #fcdfc2 (`--theme-primary` / `--accent` /
 *       `--ring` in styles.css). Reuse `ColorSwatchGrid` + `useUserColors`; set
 *       the CSS var on `:root`. (First themed var — no theme infra yet.)
 *     - Reduce motion — swap `panelSpacingTransition` / modal+zoom springs for
 *       `{ duration: 0 }`; also honor `matchMedia('prefers-reduced-motion')`.
 *       a11y + slow-machine win; nothing handles it today.
 * • Behavior:
 *     - Confirm before "Delete All" (gate the existing Delete-All dialog).
 *     - Restore last session on launch (edits persist to `image-horse-edits`;
 *       today a reload drops logged-out users back to the upload screen).
 * • Data & privacy (bottom danger-zone, destructive `Button size="large"`):
 *     - Clear local data — wipe LS keys `image-horse-user-colors` /
 *       `-recent-texts` and IndexedDB `image-horse-originals` / `-edits`
 *       (`indexedDB.deleteDatabase`).
 *
 * Other tabs (not General): Super User ✓, Plan & Billing ✓; maybe a Shortcuts
 * tab later (mirror `ShortcutModal`). All client-side prefs — not a security
 * boundary. Keep the visual language consistent with `SuperUserPane` (section
 * heading + `space-y-4`, `ToggleButtonGroup` for choices, `Button size="large"` actions).
 */
/** AppShell → Settings modal contract: the live prefs + a commit callback. */
export interface GeneralControls {
  /** Currently-applied (and persisted) preferences. */
  current: Preferences;
  /** Commit a full preferences object → WASM engine + localStorage + Convex. */
  onApply: (next: Preferences) => void;
}

interface GeneralPaneProps {
  /** The draft being edited (owned by the Settings modal). */
  value: Preferences;
  /** Patch the draft; the Settings footer's Apply commits it. */
  onChange: (patch: Partial<Preferences>) => void;
}

const IDLE_OPTIONS: { min: number; label: string }[] = [
  { min: 15, label: "15 min" },
  { min: 30, label: "30 min" },
  { min: 60, label: "60 min" },
  { min: 0, label: "Never" },
];

const REVIEW_OPTIONS = SECTION_ORDER.map((key) => ({
  key,
  label: SECTION_NAMES[key],
  icon: SECTION_ICONS[key],
}));

export function GeneralPane({ value, onChange }: GeneralPaneProps) {
  const idleId = useId();
  const returnId = useId();
  const installable = useSyncExternalStore(subscribeInstall, canInstall);
  const reviewId = useId();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <PaneHeading title="Undo history">
          How many undo steps the editor keeps. Higher = more undo, but more
          memory. Applied to the WASM engine on Apply (trims immediately if
          lowered).
        </PaneHeading>
        <SizeSlider
          label="History depth"
          value={value.maxHistory}
          onChange={(n) => onChange({ maxHistory: n })}
          min={MAX_HISTORY_MIN}
          max={MAX_HISTORY_MAX}
          step={50}
          unit=" steps"
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={reviewId} title="Review">
          The sections the Review panel opens with, up to three. You can still
          add and close sections in the panel; this is only where it starts.
        </PaneHeading>
        <BadgeField
          aria-labelledby={reviewId}
          options={REVIEW_OPTIONS}
          value={value.reviewSections}
          onChange={(reviewSections) => onChange({ reviewSections })}
          max={MAX_SECTIONS}
          emptyHint="Drag a section here. Empty, Review opens with nothing."
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={idleId} title="Idle screen">
          After this long with no activity, Image Horse dims to a “Continue”
          screen and pauses background work to save CPU. Your edits are kept.
        </PaneHeading>
        <ToggleButtonGroup
          fill
          noIcons
          mode="select"
          aria-labelledby={idleId}
          items={IDLE_OPTIONS.map(({ min, label }) => ({
            key: String(min),
            icon: Clock,
            label,
            active: value.idleTimeoutMin === min,
            onToggle: () => onChange({ idleTimeoutMin: min }),
          }))}
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={returnId} title="When you return">
          After you close the tab and come back, reopen your last gallery right
          where you left off — or start with a clean upload. Either way your
          edits stay saved.
        </PaneHeading>
        <ToggleButtonGroup
          fill
          noIcons
          mode="select"
          aria-labelledby={returnId}
          items={[
            {
              key: "reopen",
              icon: History,
              label: "Reopen last session",
              active: value.reopenLastSession,
              onToggle: () => onChange({ reopenLastSession: true }),
            },
            {
              key: "fresh",
              icon: History,
              label: "Start fresh",
              active: !value.reopenLastSession,
              onToggle: () => onChange({ reopenLastSession: false }),
            },
          ]}
        />
      </section>

      {installable && (
        <section className="space-y-3">
          <PaneHeading title="Install">
            Put Image Horse on this computer as an app, with its own window and
            icon. It still needs a connection to start.
          </PaneHeading>
          <Button size="large" onClick={install}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Install Image Horse
          </Button>
        </section>
      )}
    </div>
  );
}
