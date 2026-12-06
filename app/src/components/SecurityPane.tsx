import { useEffect, useId } from "react";
import { Tag, MapPinOff, Eraser, Laptop, Cloud, Globe, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReasonNote } from "@/components/ui/status-note";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import type { MetadataStripMode } from "@/lib/exif";
import { LIVE_SUB_TOOLS } from "@/features/tools/toolGroups";
import { SWITCHED_PATHS, UNSWITCHED_PATHS, type NetworkPath } from "@/lib/networkPaths";
import {
  VoicePhrases,
  downloadLocalPack,
  getRecognitionCtor,
  hasLocalSpeechApi,
  refreshLocalPack,
  setVoicePreference,
  useVoiceCapability,
  useVoiceStore,
  voiceReasonMessage,
} from "@/features/voice";

/** The sub-tools behind the registry's `ai_processing` entry — each carries
 *  `requiresNetwork` in toolGroups.ts. Not a second list: it is how that one
 *  registry entry is spelled out by name, and networkPaths.test.ts pins that
 *  every `requiresNetwork` tool is covered by it. */
const NETWORK_SUB_TOOLS = LIVE_SUB_TOOLS.filter((r) => r.subTool.requiresNetwork);

/** "(when signed in)" and friends: why an unswitched path runs at all. */
function unswitchedWhy(p: NetworkPath): string {
  if (p.gate === "own-toggle") return ` Own switch: ${p.toggle}.`;
  if (p.gate === "signed-in") return " Signed in only.";
  return "";
}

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
 * 2. **Voice commands** — the mic in both bars and Alt+M (ADR-115): Off,
 *    On-device only, or Browser recognition. Per device, writes immediately,
 *    like the online switch. Nothing listens until one is chosen.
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
  const onlineId = useId();
  const exifId = useId();
  const scopeId = useId();
  const voiceId = useId();
  const packWhyId = useId();
  const voicePreference = useVoiceStore((s) => s.preference);
  const localPack = useVoiceStore((s) => s.localPack);
  const voice = useVoiceCapability();
  const localApi = hasLocalSpeechApi(getRecognitionCtor());
  // On-device mode: ask the browser where its language pack stands. No
  // recognizer is constructed and the microphone is not touched.
  useEffect(() => {
    if (voicePreference === "local") void refreshLocalPack();
  }, [voicePreference]);
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h3 id={onlineId} className="text-sm font-semibold text-text-primary">
            Everything in your browser
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Off (the default): your photos stay in this tab. Editing and
            exporting run on your machine, and your photos and edits save in
            this browser. On adds the features that need a server. Settings
            sync and saved colors have their own rules, listed below. The New
            dialog has the same switch.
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
              label: "In your browser",
              active: !onlineFeatures,
              disabled: onlineFeaturesLocked,
              onToggle: () => onOnlineFeaturesChange(false),
            },
            {
              key: "online",
              icon: Cloud,
              label: "Online features",
              active: onlineFeatures,
              disabled: onlineFeaturesLocked,
              onToggle: () => onOnlineFeaturesChange(true),
            },
          ]}
        />
        {onlineFeaturesLocked && (
          <p className="pl-1 text-2xs leading-relaxed text-text-muted">
            Locked while the New dialog is writing an AI prompt — switching now
            would close that step and lose the prompt. Hit Back there first.
          </p>
        )}
        <div className="pl-1">
          <h4 className="text-xs font-semibold text-text-secondary">
            What "on" turns on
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
                      <strong>
                        {group.label} › {subTool.label}
                      </strong>{" "}
                      — {p.sends}.
                    </li>
                  ))
                : [
                    <li key={p.id} data-path={p.id}>
                      <strong>{p.label}</strong> — {p.sends}.
                    </li>,
                  ],
            )}
          </ul>
          <p className="mt-1 text-2xs leading-relaxed text-text-muted">
            Off, those are grayed out and nothing uploads. On-device tools like
            Magic Eraser work either way, and deleting something you already
            uploaded still works.
          </p>
          <h4 className="mt-2 text-xs font-semibold text-text-secondary">
            What it does not cover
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
                <strong>{p.label}</strong> — {p.sends}.{unswitchedWhy(p)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-3" data-testid="security-voice">
        <div>
          <h3 id={voiceId} className="text-sm font-semibold text-text-primary">
            Voice commands
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Press the mic, or Alt+M, and say a command. Voice is its own
            choice: it does not need the AI tools, and it matches your words
            against the editor's list of commands, with no AI of ours. Your
            photos never leave the tab for it, nothing goes to our server, and
            no audio or transcript is stored. Turning speech into text is
            itself done by a speech model, in your browser or at its maker;
            the two choices below are where.
          </p>
        </div>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={voiceId}
          items={[
            {
              key: "voice-off",
              icon: MicOff,
              label: "Off",
              active: voicePreference === "off",
              onToggle: () => setVoicePreference("off"),
            },
            {
              key: "voice-local",
              icon: Mic,
              label: "On-device only",
              active: voicePreference === "local",
              onToggle: () => setVoicePreference("local"),
            },
            {
              key: "voice-browser",
              icon: Globe,
              label: "Browser recognition",
              active: voicePreference === "browser",
              onToggle: () => setVoicePreference("browser"),
            },
          ]}
        />
        <ul className="list-disc space-y-0.5 pl-5 text-2xs leading-relaxed text-text-muted">
          <li>
            <strong>Off</strong> hides the mic and turns Alt+M off, on this
            device. The microphone is never asked for.
          </li>
          <li>
            <strong>On-device only</strong>: your browser recognizes speech on
            this device, and the audio is never sent anywhere. It needs a
            browser that can do that and a one-time language pack, which your
            browser downloads from its maker. It works with online features
            off. If it can't run here, voice stays off: it never switches to
            the other choice by itself.
          </li>
          <li>
            <strong>Browser recognition</strong>: your browser may send the
            audio of what you say to its maker (Google, Microsoft or Apple)
            to turn it into text, from the press of the mic to the end of the
            phrase. Because audio leaves this device, it also needs Online
            features on.
          </li>
        </ul>
        <p
          role="status"
          data-testid="voice-status"
          data-reason={voice.reason}
          className="pl-1 text-xs leading-relaxed text-text-secondary"
        >
          {voicePreference === "unset"
            ? "Not chosen yet: voice is off and nothing listens."
            : voice.canListen
              ? voice.mode === "local"
                ? "Ready. Speech is recognized on this device."
                : "Ready. Speech goes through your browser's recognizer."
              : `${voiceReasonMessage(voice.reason)}.`}
        </p>
        {!localApi && voicePreference !== "local" && (
          <ReasonNote>This browser can't recognize speech on the device, so On-device only won't work here.</ReasonNote>
        )}
        {voicePreference === "local" && (localPack === "downloadable" || localPack === "failed" || localPack === "downloading") && (
          <div className="space-y-1 pl-1">
            <Button
              disabled={!voice.canDownloadPack}
              aria-describedby={voice.canDownloadPack ? undefined : packWhyId}
              onClick={() => void downloadLocalPack()}
            >
              {localPack === "downloading"
                ? "Downloading the language pack…"
                : localPack === "failed"
                  ? "Try the language pack again"
                  : "Download the language pack"}
            </Button>
            {localPack !== "downloading" && !voice.canDownloadPack && (
              <ReasonNote id={packWhyId}>
                The download needs Online features on. You can turn them off again afterwards; on-device voice
                keeps working.
              </ReasonNote>
            )}
            <p className="text-2xs leading-relaxed text-text-muted">
              Your browser fetches the pack from its maker and keeps it. It does not tell this page how big it is.
            </p>
          </div>
        )}
        {voicePreference !== "off" && voicePreference !== "unset" && <VoicePhrases />}
      </section>
      <section className="space-y-3">
        <div>
          <h3 id={exifId} className="text-sm font-semibold text-text-primary">
            Export metadata (EXIF)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">
            Keep your camera metadata — GPS, capture time, lens — embedded in
            exported JPEG / WebP files, or strip it for privacy before an image
            ever leaves the tab. Applies to Export, Export All, and Export
            Selected.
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
              label: "Keep EXIF",
              active: value,
              onToggle: () => onChange(true),
            },
            {
              key: "strip",
              icon: Eraser,
              label: "Strip EXIF",
              active: !value,
              onToggle: () => onChange(false),
            },
          ]}
        />
        {!value && (
          <div className="pl-1">
            <h4 id={scopeId} className="text-xs font-semibold text-text-secondary">
              Strip scope
            </h4>
            <p className="mt-0.5 text-2xs leading-relaxed text-text-muted">
              "All" removes EXIF, GPS, maker notes, and XMP/IPTC. "Location only"
              removes just GPS — camera, lens, and timestamp survive.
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
                    label: "Location only",
                    active: stripMode === "location",
                    onToggle: () => onStripModeChange("location"),
                  },
                  {
                    key: "all",
                    icon: Eraser,
                    label: "All metadata",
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
