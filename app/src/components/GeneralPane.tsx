import { useId, useSyncExternalStore } from "react";
import { Clock, Download, History, Languages } from "lucide-react";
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
import { FlagUK, FlagUS } from "@/components/icons/flags";
import { useT } from "@/lib/i18n";
import { FINISHED_LOCALES, LOCALE_NAMES } from "../../../shared/i18n/locales";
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

/** 0 = never. */
const IDLE_MINUTES = [15, 30, 60, 0];

/** Decoration beside the language's own name. es and fr get theirs on Night 2. */
const FLAGS = { "en-US": FlagUS, "en-GB": FlagUK, es: Languages, fr: Languages };

const REVIEW_OPTIONS = SECTION_ORDER.map((key) => ({
  key,
  label: SECTION_NAMES[key],
  icon: SECTION_ICONS[key],
}));

export function GeneralPane({ value, onChange }: GeneralPaneProps) {
  const t = useT();
  const idleId = useId();
  const returnId = useId();
  const installable = useSyncExternalStore(subscribeInstall, canInstall);
  const languageId = useId();
  const reviewId = useId();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <PaneHeading id={languageId} title={t("settings.general.language.title")}>
          {t("settings.general.language.body")}
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={languageId}
          items={[
            {
              key: "auto",
              icon: Languages,
              label: t("settings.general.language.auto"),
              active: value.language === "auto",
              onToggle: () => onChange({ language: "auto" }),
            },
            ...FINISHED_LOCALES.map((locale) => ({
              key: locale,
              icon: FLAGS[locale],
              label: LOCALE_NAMES[locale],
              active: value.language === locale,
              onToggle: () => onChange({ language: locale }),
            })),
          ]}
        />
      </section>

      <section className="space-y-3">
        <PaneHeading title={t("settings.general.history.title")}>{t("settings.general.history.body")}</PaneHeading>
        <SizeSlider
          label={t("settings.general.history.depth")}
          value={value.maxHistory}
          onChange={(n) => onChange({ maxHistory: n })}
          min={MAX_HISTORY_MIN}
          max={MAX_HISTORY_MAX}
          step={50}
          unit={t("settings.general.history.steps")}
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={reviewId} title={t("settings.general.review.title")}>
          {t("settings.general.review.body")}
        </PaneHeading>
        <BadgeField
          aria-labelledby={reviewId}
          options={REVIEW_OPTIONS}
          value={value.reviewSections}
          onChange={(reviewSections) => onChange({ reviewSections })}
          max={MAX_SECTIONS}
          emptyHint={t("settings.general.review.empty")}
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={idleId} title={t("settings.general.idle.title")}>
          {t("settings.general.idle.body")}
        </PaneHeading>
        <ToggleButtonGroup
          fill
          noIcons
          mode="select"
          aria-labelledby={idleId}
          items={IDLE_MINUTES.map((minutes) => ({
            key: String(minutes),
            icon: Clock,
            label: minutes === 0 ? t("settings.general.idle.never") : t("settings.general.idle.minutes", { minutes }),
            active: value.idleTimeoutMin === minutes,
            onToggle: () => onChange({ idleTimeoutMin: minutes }),
          }))}
        />
      </section>

      <section className="space-y-3">
        <PaneHeading id={returnId} title={t("settings.general.return.title")}>
          {t("settings.general.return.body")}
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
              label: t("settings.general.return.reopen"),
              active: value.reopenLastSession,
              onToggle: () => onChange({ reopenLastSession: true }),
            },
            {
              key: "fresh",
              icon: History,
              label: t("settings.general.return.fresh"),
              active: !value.reopenLastSession,
              onToggle: () => onChange({ reopenLastSession: false }),
            },
          ]}
        />
      </section>

      {installable && (
        <section className="space-y-3">
          <PaneHeading title={t("settings.general.install.title")}>{t("settings.general.install.body")}</PaneHeading>
          <Button size="large" onClick={install}>
            <Download className="h-4 w-4" aria-hidden="true" />
            {t("settings.general.install.button")}
          </Button>
        </section>
      )}
    </div>
  );
}
