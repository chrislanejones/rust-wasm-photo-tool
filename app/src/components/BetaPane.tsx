// Settings → Beta. The experiments a person can turn on for this device, and
// the link that turns one on for somebody else.
//
// Everything real is in lib/beta.ts, including why this is per device and why
// nothing here reaches a server. This file is the surface: a row per feature,
// the same On / Off pair the Security and Sync panes use, and a Copy invite
// link button so a beta tester is one message away instead of a paragraph of
// DevTools instructions.
//
// Changes commit as pressed, like Sync's switch on desktop — this pane has no
// Apply, and a beta switch is not a Settings preference.
import { useState, useSyncExternalStore, useId } from "react";
import { Beaker, Link2, Mic, RotateCw } from "lucide-react";
import { BetaBadge } from "@/components/ui/beta-badge";
import { useUIStore } from "@/stores/useUIStore";
import { Button } from "@/components/ui/button";
import { PaneHeading } from "@/components/ui/pane-heading";
import { RichText } from "@/components/ui/rich-text";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { toast } from "@/components/ui/sonner";
import { useT } from "@/lib/i18n";
import {
  BETA_FEATURES,
  betaInviteUrl,
  isBetaOn,
  setBetaOn,
  subscribeBeta,
  type BetaFeature,
} from "@/lib/beta";

/** One row's live state. Subscribes per feature so flipping one does not
 *  re-render the others, and so another tab's change lands here too. */
function useBetaState(id: string): boolean {
  return useSyncExternalStore(
    subscribeBeta,
    () => isBetaOn(id),
    () => false, // server render: off, like every other fallback
  );
}

function BetaRow({ feature }: { feature: BetaFeature }) {
  const t = useT();
  const on = useBetaState(feature.id);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = betaInviteUrl(feature.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(t("account.beta.invite.toast", { feature: feature.label }));
    } catch {
      toast.info(url);
    }
  };

  const headingId = useId();
  return (
    <section className="space-y-2 rounded-lg border border-border bg-bg-elevated p-3">
      <PaneHeading id={headingId} title={feature.label}>{feature.blurb}</PaneHeading>

      <ToggleButtonGroup
        fill
        mode="select"
        aria-labelledby={headingId}
        items={[
          {
            key: "on",
            icon: Beaker,
            label: t("account.switch.on"),
            active: on,
            onToggle: () => setBetaOn(feature.id, true),
          },
          {
            key: "off",
            icon: Beaker,
            label: t("account.switch.off"),
            active: !on,
            onToggle: () => setBetaOn(feature.id, false),
          },
        ]}
      />

      {/* Unconditional, because `featureFlags.ts` says it of every flag it
          carries: the reads happen at module init or on paths that have
          already run. Smart Brush is read at boot; GPU blur is read per blur
          but its self-test harness is attached at boot. */}
      <p className="flex items-center gap-1.5 pl-1 text-2xs text-text-muted">
        <RotateCw aria-hidden className="size-3 shrink-0" />
        {t("account.beta.reload")}
      </p>

      <Button onClick={() => void copy()}>
        <Link2 aria-hidden />
        {t(copied ? "account.beta.invite.copied" : "account.beta.invite.copy")}
      </Button>
    </section>
  );
}

/** Voice commands are Beta too, but not one of the switches above: Voice is
 *  on by default (ADR-115) and has its own switch in Security, so this row
 *  says so and takes you there instead of copying the switch. */
function VoiceBetaRow() {
  const t = useT();
  const headingId = useId();
  return (
    <section data-testid="beta-voice" className="space-y-2 rounded-lg border border-border bg-bg-elevated p-3">
      <h3 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        {t("account.beta.voice.title")}
        <BetaBadge />
      </h3>
      <p className="text-xs leading-relaxed text-text-muted">
        {t("account.beta.voice.body")}
      </p>
      <Button onClick={() => useUIStore.getState().setSettingsTab("security")}>
        <Mic aria-hidden />
        {t("account.beta.voice.open")}
      </Button>
    </section>
  );
}

export function BetaPane() {
  const t = useT();
  return (
    <div className="space-y-4">
      <PaneHeading title={t("account.beta.title")}>{t("account.beta.body")}</PaneHeading>

      {BETA_FEATURES.length === 0 ? (
        <p className="text-xs text-text-muted">
          {t("account.beta.empty")}
        </p>
      ) : (
        BETA_FEATURES.map((f) => <BetaRow key={f.id} feature={f} />)
      )}

      <VoiceBetaRow />

      <p className="text-2xs leading-relaxed text-text-muted">
        <RichText
          text={t("account.beta.note")}
          tags={{ code: (code) => <code className="font-mono">{code}</code> }}
        />
      </p>
    </div>
  );
}
