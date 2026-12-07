// The voice-command button in both bars, first before Tools / Gallery / Review
// in each: the compact master bar's first grid cell (`MicButton`), and the
// desktop top bar's group, labeled "Voice" (`useVoiceToggleItem`).
// Both read the same `useVoiceControl` below, so the two bars cannot disagree
// about the icon, the name or the hint. It only reads the voice store and calls
// toggle; VoiceHost does the listening.
import { Mic, MicOff, type LucideIcon } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import type { ToggleGroupItem } from "@/components/ui/toggle-button-group";
import type { ButtonHint } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { toggleVoice, useVoiceStore } from "./voiceStore";

/** The button's accessible name, in both bars. The tooltip says what it does
 *  right now; the name stays put. */
export const VOICE_LABEL = "Voice";

interface VoiceControl {
  icon: LucideIcon;
  active: boolean;
  /** The browser has no speech recognition: muted and `aria-disabled`, NOT
   *  `disabled` — a disabled button gets no pointer events, so its tooltip
   *  (the only place that says WHY) would never show, and a click explains
   *  instead of doing nothing. */
  unavailable: boolean;
  onClick: () => void;
  tooltip: ButtonHint;
}

/** Null when voice is switched off in Settings › Security (ADR-115): no
 *  button at all, in either bar. */
function useVoiceControl(): VoiceControl | null {
  const status = useVoiceStore((s) => s.status);
  const enabled = useVoiceStore((s) => s.enabled);
  if (!enabled) return null;

  if (status === "unsupported") {
    return {
      icon: MicOff,
      active: false,
      unavailable: true,
      // The controller (when mounted) says so AND opens the field, so the
      // command can still be typed; without one, just say so.
      onClick: () => {
        const toggle = useVoiceStore.getState().toggle;
        if (toggle) toggle();
        else
          toast.info("Voice commands aren't supported in this browser", {
            description: "Try Chrome, Edge or Safari.",
          });
      },
      tooltip: { label: "Voice commands aren't supported in this browser — click to type one" },
    };
  }

  const listening = status === "listening";
  return {
    icon: status === "blocked" ? MicOff : Mic,
    active: listening,
    unavailable: false,
    onClick: () => toggleVoice(),
    tooltip: {
      label:
        status === "blocked"
          ? "Microphone blocked — allow it from the lock icon in the address bar"
          : listening
            ? "Listening… click to stop"
            : "Voice command — click and say it",
      shortcut: status === "blocked" ? undefined : "Alt + M",
    },
  };
}

/** The top bar's Voice item, for its Tools / Gallery / Review group. */
export function useVoiceToggleItem(): ToggleGroupItem | null {
  const v = useVoiceControl();
  if (!v) return null;
  return {
    key: "V",
    icon: v.icon,
    label: VOICE_LABEL,
    active: v.active,
    unavailable: v.unavailable,
    onToggle: v.onClick,
    tooltip: v.tooltip,
  };
}

interface Props {
  /** No group pill behind it (the master bar). */
  standalone?: boolean;
}

/** The master bar's mic: the first cell of its two rows of four. */
export function MicButton({ standalone = false }: Props) {
  const v = useVoiceControl();
  // Off: the master bar is a 4-column grid whose source order is its layout,
  // so the slot stays as an empty cell and the other seven keep their places.
  if (!v) return standalone ? <span aria-hidden="true" data-testid="mic-slot-off" /> : null;
  return (
    <IconButton
      icon={v.icon}
      label={VOICE_LABEL}
      onClick={v.onClick}
      active={v.active}
      {...(v.unavailable
        ? { "aria-disabled": "true", className: "!text-text-muted cursor-not-allowed" }
        : { "aria-pressed": v.active })}
      standalone={standalone}
      tooltip={v.tooltip}
    />
  );
}
