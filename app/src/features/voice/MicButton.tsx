// The voice-command button in both bars, first before Tools / Gallery / Review
// in each: the compact master bar's first grid cell (`MicButton`), and the
// desktop top bar's group, labeled "Voice" (`useVoiceToggleItem`).
// Both read the same `useVoiceControl` below, so the two bars cannot disagree
// about the icon, the name or the hint. It only reads the voice store and calls
// toggle; VoiceHost does the listening.
import { Mic, MicOff, type LucideIcon } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import type { PressHandlers, ToggleGroupItem } from "@/components/ui/toggle-button-group";
import type { ButtonHint } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { t, useT } from "@/lib/i18n";
import { betaName } from "@/components/ui/beta-badge";
import { pressVoice, releaseVoice, toggleVoice, useVoiceStore } from "./voiceStore";

// The button speaks the person's language. The bubble and the help sheet stay
// English, like the commands they are about.

/** The button's accessible name, in both bars. The tooltip says what it does
 *  right now; the name stays put. */
const voiceLabel = () => t("commands.voice.button");
/** …and, while Voice is Beta, the name it is known by: "Voice (Beta)". The
 *  visible label stays "Voice" with the Beta pill beside it (or on the
 *  icon-only button's corner); the pill itself is hidden from screen readers
 *  so the name says Beta once. */
export const voiceName = () => betaName(voiceLabel());

/** After the tool closes, focus goes back to the Voice button: whichever of
 *  the bars' buttons is on screen (the master bar's or the top bar's). */
export function focusVoiceButton() {
  const named = document.querySelectorAll<HTMLButtonElement>(`button[aria-label="${voiceName()}"]`);
  const shown = Array.from(named).find((b) => b.getClientRects().length > 0) ?? named[0];
  shown?.focus();
}

/** The tooltip, by state: what it is when idle, and why not otherwise. */
export function voiceTooltipLabel(status: "idle" | "listening" | "blocked"): string {
  if (status === "blocked") return t("commands.voice.blocked");
  if (status === "listening") return t("commands.voice.listening");
  return t("commands.voice.idle");
}

interface VoiceControl {
  icon: LucideIcon;
  active: boolean;
  /** The browser has no speech recognition: muted and `aria-disabled`, NOT
   *  `disabled` — a disabled button gets no pointer events, so its tooltip
   *  (the only place that says WHY) would never show, and a click explains
   *  instead of doing nothing. */
  unavailable: boolean;
  onClick: (e?: { detail: number }) => void;
  /** Hold to talk (docs/19 2b): pointer or Space down starts, up ends. Absent
   *  when there is nothing to listen with. */
  press?: PressHandlers;
  tooltip: ButtonHint;
}

/** Down/up on the button itself. The pointer is captured, so letting go
 *  outside the button still ends a hold. Space is handled here (and its
 *  keyup click cancelled) so a held Space is a hold too; Enter keeps the
 *  ordinary click. */
const PRESS: PressHandlers = {
  onPointerDown: (e) => {
    if (e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // No capture (an old browser, a synthetic event): the release still comes.
    }
    pressVoice();
  },
  onPointerUp: () => releaseVoice(),
  onPointerCancel: () => releaseVoice(),
  onLostPointerCapture: () => releaseVoice(),
  onKeyDown: (e) => {
    if (e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) pressVoice();
  },
  onKeyUp: (e) => {
    if (e.key !== " ") return;
    e.preventDefault();
    releaseVoice();
  },
};

/** Null when voice is switched off in Settings › Security (ADR-115): no
 *  button at all, in either bar. */
function useVoiceControl(): VoiceControl | null {
  const t = useT();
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
          toast.info(t("toast.voice.unsupported"), {
            description: t("toast.voice.unsupported.body"),
          });
      },
      tooltip: { label: t("commands.voice.unsupported") },
    };
  }

  const listening = status === "listening";
  return {
    icon: status === "blocked" ? MicOff : Mic,
    active: listening,
    unavailable: false,
    // The pointer and Space already did it through PRESS. A click with no
    // pointer behind it (Enter, a screen reader, `el.click()`) still toggles.
    onClick: (e) => {
      if (e && e.detail > 0) return;
      toggleVoice();
    },
    press: PRESS,
    tooltip: {
      label: voiceTooltipLabel(status),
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
    label: voiceLabel(),
    beta: true,
    active: v.active,
    unavailable: v.unavailable,
    onToggle: v.onClick,
    press: v.press,
    tooltip: v.tooltip,
  };
}

interface Props {
  /** No group pill behind it (the master bar). */
  standalone?: boolean;
}

/** The master bar's mic: the first cell of its top row. */
export function MicButton({ standalone = false }: Props) {
  const v = useVoiceControl();
  // Off: the master bar is a 4-column grid whose source order is its layout,
  // so the slot stays as an empty cell and the other seven keep their places.
  if (!v) return standalone ? <span aria-hidden="true" data-testid="mic-slot-off" /> : null;
  return (
    <IconButton
      icon={v.icon}
      label={voiceLabel()}
      beta
      onClick={v.onClick}
      {...v.press}
      active={v.active}
      {...(v.unavailable
        ? { "aria-disabled": "true", className: "!text-text-muted cursor-not-allowed" }
        : { "aria-pressed": v.active })}
      standalone={standalone}
      tooltip={v.tooltip}
    />
  );
}
