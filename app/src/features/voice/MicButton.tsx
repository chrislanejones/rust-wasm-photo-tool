// ===== FILE: app/src/features/voice/MicButton.tsx =====
// The mic in both bars: the compact master bar's first slot and the desktop
// top bar's own pill beside Tools / Gallery / Review. It only reads the voice
// store and calls toggle; VoiceHost does the listening.
import { Mic, MicOff } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { toast } from "sonner";
import { toggleVoice, useVoiceStore } from "./voiceStore";

interface Props {
  /** No group pill behind it (the master bar). */
  standalone?: boolean;
}

export function MicButton({ standalone = false }: Props) {
  const status = useVoiceStore((s) => s.status);

  // NOT the `disabled` attribute for "unsupported": a disabled button gets no
  // pointer events, so its tooltip — the only place that says WHY — would
  // never show. aria-disabled keeps it focusable and hoverable, muted, and a
  // click explains instead of doing nothing.
  if (status === "unsupported") {
    return (
      <IconButton
        icon={MicOff}
        label="Microphone"
        aria-disabled="true"
        className="!text-text-muted cursor-not-allowed"
        onClick={() =>
          toast.info("Voice commands aren't supported in this browser", {
            description: "Try Chrome, Edge or Safari.",
          })
        }
        standalone={standalone}
        tooltip={{ label: "Voice commands aren't supported in this browser" }}
      />
    );
  }

  const listening = status === "listening";
  return (
    <IconButton
      icon={status === "blocked" ? MicOff : Mic}
      label="Microphone"
      onClick={() => toggleVoice()}
      active={listening}
      aria-pressed={listening}
      standalone={standalone}
      tooltip={{
        label:
          status === "blocked"
            ? "Microphone blocked — allow it from the lock icon in the address bar"
            : listening
              ? "Listening… click to stop"
              : "Voice command — click and say it",
        shortcut: status === "blocked" ? undefined : "Alt + M",
      }}
    />
  );
}
