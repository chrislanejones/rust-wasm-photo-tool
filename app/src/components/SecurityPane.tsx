import { useId } from "react";
import { Tag, MapPinOff, Eraser, Laptop, Cloud, Mic, MicOff } from "lucide-react";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import type { MetadataStripMode } from "@/lib/exif";
import { LIVE_SUB_TOOLS } from "@/features/tools/toolGroups";
import { SWITCHED_PATHS, UNSWITCHED_PATHS } from "@/lib/networkPaths";
import { setVoiceEnabled, setVoiceLocalOnly, useVoiceStore } from "@/features/voice";
import { BetaBadge } from "@/components/ui/beta-badge";
import { RichText } from "@/components/ui/rich-text";
import { useT, type MessageKey } from "@/lib/i18n";

/** The sub-tools behind the registry's `ai_processing` entry — each carries
 *  `requiresNetwork` in toolGroups.ts. Not a second list: it is how that one
 *  registry entry is spelled out by name, and networkPaths.test.ts pins that
 *  every `requiresNetwork` tool is covered by it. */
const NETWORK_SUB_TOOLS = LIVE_SUB_TOOLS.filter((r) => r.subTool.requiresNetwork);

/** Each path's row: the registry's `label`, `sends` and `gate` as one sentence.
 *  The registry is English data the website reads too, so it carries no key;
 *  SecurityPane.registry.test.ts holds every row to it. `ai_processing` has no
 *  row of its own (NETWORK_SUB_TOOLS). */
const PATH_TEXT = {
  ai_generation: "files.network.aiGeneration",
  photo_backup: "files.network.backup",
  settings_sync: "files.network.settings",
  user_colors: "files.network.colors",
  share_links: "files.network.share",
  transfer: "files.network.transfer",
  pair: "files.network.pair",
  voice_commands: "files.network.voice",
  account: "files.network.account",
  analytics: "files.network.analytics",
} as const satisfies Record<string, MessageKey>;
const pathText = (id: string) => PATH_TEXT[id as keyof typeof PATH_TEXT];
const BOLD = { b: (s: string) => <strong>{s}</strong> };

interface SecurityPaneProps {
  /** Keep EXIF metadata on export (true) or strip it (false). */
  value: boolean;
  onChange: (keep: boolean) => void;
  /** When `value` is false (stripping), how aggressively: 'all' (default —
   *  the original full scrub) or 'location' (GPS only, camera/lens kept). */
  stripMode: MetadataStripMode;
  onStripModeChange: (mode: MetadataStripMode) => void;
  /** `useUIStore.onlineFeaturesEnabled` — the SAME switch the New dialog
   *  shows, not a copy of its value. */
  onlineFeatures: boolean;
  onOnlineFeaturesChange: (on: boolean) => void;
  /** `useUIStore.aiComposerOpen` — the New dialog is inside the Create AI
   *  Image step, so this control is locked exactly as that dialog's is. */
  onlineFeaturesLocked: boolean;
}

/**
 * Settings → Security. Two independent controls:
 *
 * 1. **Everything in your browser** — the New dialog's online-features switch,
 *    shown again with room to explain itself.
 * 2. **Voice commands** — the mic in both bars and Alt+M (ADR-115). Per
 *    device, writes immediately, like the online switch.
 * 3. **Export metadata (EXIF)** — whether camera metadata (GPS, capture time,
 *    lens) survives an export.
 *
 * ⚠️ THE TWO CONTROLS COMMIT DIFFERENTLY, and that asymmetry is deliberate.
 * EXIF is a `Preferences` field: it edits the Settings draft and lands on the
 * footer's Apply, like every other pane. Online features is
 * `useUIStore.onlineFeaturesEnabled` and writes IMMEDIATELY, because the
 * requirement is that this control and the New dialog's switch mirror each
 * other. Routing it through the draft would break that twice over — the two
 * would disagree until Apply, and an Apply would clobber a change the New
 * dialog made in the meantime. One switch, one piece of state, read and
 * written in two places.
 */
export function SecurityPane({
  value,
  onChange,
  stripMode,
  onStripModeChange,
  onlineFeatures,
  onOnlineFeaturesChange,
  onlineFeaturesLocked,
}: SecurityPaneProps) {
  const t = useT();
  const onlineId = useId();
  const exifId = useId();
  const scopeId = useId();
  const voiceId = useId();
  const voiceOn = useVoiceStore((s) => s.enabled);
  const whereId = useId();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h3 id={onlineId} className="text-sm font-semibold text-text-primary">
            {t("settings.security.online.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            {t("settings.security.online.body")}
          </p>
        </div>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={onlineId}
          items={[
            {
              key: "local",
              icon: Laptop,
              label: t("settings.security.online.local"),
              active: !onlineFeatures,
              disabled: onlineFeaturesLocked,
              onToggle: () => onOnlineFeaturesChange(false),
            },
            {
              key: "online",
              icon: Cloud,
              label: t("settings.security.online.online"),
              active: onlineFeatures,
              disabled: onlineFeaturesLocked,
              onToggle: () => onOnlineFeaturesChange(true),
            },
          ]}
        />
        {onlineFeaturesLocked && (
          <p className="pl-1 text-2xs leading-relaxed text-text-muted">
            {t("settings.security.online.locked")}
          </p>
        )}
        <div className="pl-1">
          <h4 className="text-xs font-semibold text-text-secondary">
            {t("settings.security.covers.title")}
          </h4>
          {/* Rendered from shared/networkPaths.ts — the one list of what
              reaches a server, which the switch itself asks. There is no
              hand-written bullet here any more: the #223 bug was a switch that
              gated a list this page did not show. The AI tools entry is spelled
              out as the sub-tools it covers, by name. */}
          <ul
            data-testid="security-switched"
            className="mt-0.5 list-disc space-y-0.5 pl-4 text-2xs leading-relaxed text-text-muted"
          >
            {SWITCHED_PATHS.flatMap((p) =>
              p.id === "ai_processing"
                ? NETWORK_SUB_TOOLS.map(({ group, subTool, key }) => (
                    <li key={key} data-path={p.id}>
                      <RichText text={t("files.network.aiTools", { group: group.label, tool: subTool.label })} tags={BOLD} />
                    </li>
                  ))
                : [
                    <li key={p.id} data-path={p.id}>
                      <RichText text={t(pathText(p.id))} tags={BOLD} />
                    </li>,
                  ],
            )}
          </ul>
          <p className="mt-1 text-2xs leading-relaxed text-text-muted">
            {t("settings.security.covers.note")}
          </p>
          <h4 className="mt-2 text-xs font-semibold text-text-secondary">
            {t("settings.security.notCovered.title")}
          </h4>
          {/* Everything in the registry that runs whatever this switch says.
              Listed rather than summarized, so "off" can never be read as
              "nothing reaches a server" — it is exactly what the registry
              says, including the ones that are not flattering. */}
          <ul
            data-testid="security-unswitched"
            className="mt-0.5 list-disc space-y-0.5 pl-4 text-2xs leading-relaxed text-text-muted"
          >
            {UNSWITCHED_PATHS.map((p) => (
              <li key={p.id} data-path={p.id}>
                <RichText text={t(pathText(p.id))} tags={BOLD} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-3" data-testid="security-voice">
        <div>
          <h3 id={voiceId} className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            {t("settings.security.voice.title")}
            <BetaBadge />
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            {t("settings.security.voice.body")}
          </p>
        </div>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={voiceId}
          items={[
            {
              key: "voice-on",
              icon: Mic,
              label: t("settings.security.voice.on"),
              active: voiceOn,
              onToggle: () => setVoiceEnabled(true),
            },
            {
              key: "voice-off",
              icon: MicOff,
              label: t("settings.security.voice.off"),
              active: !voiceOn,
              onToggle: () => setVoiceEnabled(false),
            },
          ]}
        />
        {voiceOn && <VoiceWhere labelId={whereId} />}
      </section>
      <section className="space-y-3">
        <div>
          <h3 id={exifId} className="text-sm font-semibold text-text-primary">
            {t("settings.security.exif.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            {t("settings.security.exif.body")}
          </p>
        </div>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={exifId}
          items={[
            {
              key: "keep",
              icon: Tag,
              label: t("settings.security.exif.keep"),
              active: value,
              onToggle: () => onChange(true),
            },
            {
              key: "strip",
              icon: Eraser,
              label: t("settings.security.exif.strip"),
              active: !value,
              onToggle: () => onChange(false),
            },
          ]}
        />
        {!value && (
          <div className="pl-1">
            <h4 id={scopeId} className="text-xs font-semibold text-text-secondary">
              {t("settings.security.exif.scope.title")}
            </h4>
            <p className="mt-0.5 text-2xs leading-relaxed text-text-muted">
              {t("settings.security.exif.scope.body")}
            </p>
            <div className="mt-2">
              <ToggleButtonGroup
                fill
                mode="select"
                aria-labelledby={scopeId}
                items={[
                  {
                    key: "location",
                    icon: MapPinOff,
                    label: t("settings.security.exif.scope.location"),
                    active: stripMode === "location",
                    onToggle: () => onStripModeChange("location"),
                  },
                  {
                    key: "all",
                    icon: Eraser,
                    label: t("settings.security.exif.scope.all"),
                    active: stripMode === "all",
                    onToggle: () => onStripModeChange("all"),
                  },
                ]}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/** Voice commands › where speech is turned into text (docs/19 phase 3).
 *  "This device only" asks the browser on this click, downloads the language
 *  pack if it needs one, and from then on voice never uses the browser's
 *  service. Nothing about it runs before the click. */
function VoiceWhere({ labelId }: { labelId: string }) {
  const t = useT();
  const onDevice = useVoiceStore((s) => s.onDevice);
  const localOnly = useVoiceStore((s) => s.localOnly);
  const install = useVoiceStore((s) => s.install.state);
  const enableOnDevice = useVoiceStore((s) => s.enableOnDevice);
  // The browser can't do it here: no on-device API at all, or it said so.
  const cannot = !enableOnDevice || onDevice === null || onDevice === "unavailable";
  const busy = install === "checking" || install === "downloading";
  const chooseDevice = () => {
    if (!cannot && !busy && !localOnly) void enableOnDevice?.();
  };
  const status = (() => {
    if (install === "checking") return t("settings.security.voice.status.checking");
    if (install === "downloading") return t("settings.security.voice.status.downloading");
    if (install === "failed") return t("settings.security.voice.status.failed");
    if (localOnly) return t("settings.security.voice.status.local");
    if (cannot) return t("settings.security.voice.status.cannot");
    return t("settings.security.voice.status.cloud");
  })();
  return (
    <div className="space-y-2">
      <p id={labelId} className="text-xs font-semibold text-text-primary">
        {t("settings.security.voice.where.title")}
      </p>
      <ToggleButtonGroup
        fill
        mode="select"
        aria-labelledby={labelId}
        items={[
          {
            key: "voice-cloud",
            icon: Cloud,
            label: t("settings.security.voice.where.browser"),
            active: !localOnly,
            onToggle: () => setVoiceLocalOnly(false),
          },
          {
            key: "voice-device",
            icon: Laptop,
            label: t("settings.security.voice.where.device"),
            active: localOnly,
            unavailable: cannot && !localOnly,
            onToggle: chooseDevice,
          },
        ]}
      />
      <p role="status" className="text-xs leading-relaxed text-text-muted" data-testid="voice-where-status">
        {status}
      </p>
    </div>
  );
}
