// ===== FILE: app/src/features/voice/MicButton.tsx =====
// The mic in both bars: the compact master bar's slot after New and the
// desktop top bar's own pill, each just before Tools / Gallery / Review. It only reads the voice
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
  const enabled = useVoiceStore((s) => s.enabled);

  // Switched off in Settings › Security (ADR-115): no mic. Both bars also
  // skip rendering this when off, the top bar to drop the pill around it and
  // the master bar so its row closes up (TopBar.tsx, MasterBar.tsx).
  if (!enabled) return null;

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
