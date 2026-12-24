import { useId } from "react";
import { Monitor, Moon, Sun, Sparkles, Accessibility } from "lucide-react";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import type { ThemeChoice } from "@/lib/preferences";
import { PaneHeading } from "@/components/ui/pane-heading";
import { useT } from "@/lib/i18n";

const THEMES: { value: ThemeChoice; icon: typeof Monitor }[] = [
  { value: "system", icon: Monitor },
  { value: "dark", icon: Moon },
  { value: "light", icon: Sun },
];

interface AppearancePaneProps {
  /** Theme draft (owned by the Settings modal); committed by the footer Apply. */
  value: ThemeChoice;
  onChange: (theme: ThemeChoice) => void;
  /** Reduce-motion draft (same Apply/Save flow as the theme). */
  reduceMotion: boolean;
  onReduceMotionChange: (reduceMotion: boolean) => void;
}

/**
 * Settings → Appearance pane. Real, persisted preferences (saved via the footer
 * Apply, synced to Convex). Theme drives the live `.dark` class on <html>
 * (`usePreferences` → `useTheme`); Reduce motion toggles a `.reduce-motion`
 * class + a framer-motion MotionConfig so animations are minimized.
 */
export function AppearancePane({
  value,
  onChange,
  reduceMotion,
  onReduceMotionChange,
}: AppearancePaneProps) {
  const t = useT();
  const themeId = useId();
  const motionId = useId();
  return (
    <div className="space-y-4">
      <PaneHeading id={themeId} title={t("settings.appearance.theme.title")}>
        {t("settings.appearance.theme.body")}
      </PaneHeading>
      <ToggleButtonGroup
        fill
        mode="select"
        aria-labelledby={themeId}
        items={THEMES.map(({ value: v, icon }) => ({
          key: v,
          icon,
          label: t(`settings.appearance.theme.${v}`),
          active: value === v,
          onToggle: () => onChange(v),
        }))}
      />

      {/* ── Reduce motion — below Theme, same toggle style ─────────────────── */}
      <PaneHeading id={motionId} title={t("settings.appearance.motion.title")} className="pt-2">
        {t("settings.appearance.motion.body")}
      </PaneHeading>
      <ToggleButtonGroup
        fill
        mode="select"
        aria-labelledby={motionId}
        items={[
          {
            key: "full",
            icon: Sparkles,
            label: t("settings.appearance.motion.full"),
            active: !reduceMotion,
            onToggle: () => onReduceMotionChange(false),
          },
          {
            key: "reduced",
            icon: Accessibility,
            label: t("settings.appearance.motion.reduced"),
            active: reduceMotion,
            onToggle: () => onReduceMotionChange(true),
          },
        ]}
      />
    </div>
  );
}
