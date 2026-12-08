// The voice bubble: the floating capsule above the status bar (docs/19). It
// shows the live meter and words while listening, what ran, and — on a miss,
// an error or the pencil — a text field to fix or type the command. Split out
// of VoiceHost.tsx, which keeps the listening and the running.
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { FocusEvent } from "react";
import { Check, CornerDownLeft, Pencil, Square, X } from "lucide-react";
import { BetaBadge } from "@/components/ui/beta-badge";
import { Kbd } from "@/components/ui/kbd";
import { Button } from "@/components/ui/button";
import { FIELD_BASE_GROUP } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { SILENCE_MS } from "./speech";
import { useVoiceStore, voiceIsOnDevice } from "./voiceStore";

/** The first-use tip (once per browser, VoiceHost decides when). */
const VOICE_TIP = "Try “zoom in”, “brush”, “undo”. Say “what can I say” for more.";

/** The meter's five bars, tallest in the middle. */
export const BAR_SHAPE = [0.55, 0.8, 1, 0.8, 0.55];

/** The line for a recognizer that stopped with an error. Every one of these
 *  comes with the text field, so typing the command still works. */
export function voiceErrorMessage(kind: string, offline: boolean): string {
  switch (kind) {
    case "no-speech":
      return "Didn't hear anything — try again, or type it";
    case "no-mic":
      return "No microphone found — check it's connected and not in use";
    case "blocked":
      return "Microphone blocked — allow it from the lock icon in the address bar, or type it";
    case "no-start":
      return "The microphone didn't start — check the mic permission in the address bar, or type it";
    case "network":
      return offline
        ? "You're offline — the browser's speech service needs a connection. Type it instead"
        : "Couldn't reach the speech service — try again, or type it";
    default:
      return "Voice stopped — try again, or type it";
  }
}

export interface FieldActions {
  edit: (text: string, note?: string, suggestions?: string[]) => void;
  submit: (text: string) => void;
  /** Finish listening and run what was heard (the Stop button). */
  stop: () => void;
  /** Drop everything, run nothing (Esc, the ✕). */
  close: () => void;
  hold: () => void;
  release: () => void;
}

/** The floating capsule above the status bar. With a field (a miss, an
 *  error, the pencil) it grows into a small card: the line, then the words in
 *  a text field with Enter to run, then any suggestions. */
export function VoiceBubbleView({
  barRef,
  reduceMotion,
  field: act,
}: {
  barRef: (i: number, el: HTMLSpanElement | null) => void;
  reduceMotion: boolean;
  field: FieldActions;
}) {
  const bubble = useVoiceStore((s) => s.bubble);
  const onDevice = useVoiceStore((s) => voiceIsOnDevice(s));
  const input = useRef<HTMLInputElement>(null);
  // The field opened on purpose (the pencil, or no recognizer): type at once.
  // A miss or an error never takes focus — the shortcuts keep working.
  useEffect(() => {
    if (bubble.kind === "edit" && input.current && document.activeElement !== input.current) {
      input.current.focus();
    }
  }, [bubble.kind]);
  if (bubble.kind === "hidden") return null;
  const listening = bubble.kind === "listening";
  const hasField = bubble.kind === "nomatch" || bubble.kind === "error" || bubble.kind === "edit";
  const value = bubble.kind === "edit" ? bubble.text : bubble.kind === "nomatch" ? bubble.heard : "";
  // Why the field is up, kept as the line above it while you type.
  const note =
    bubble.kind === "edit"
      ? bubble.note
      : bubble.kind === "nomatch"
        ? (bubble.note ?? "Didn't match a command")
        : bubble.kind === "error"
          ? bubble.message
          : undefined;
  const suggestions =
    bubble.kind === "nomatch" || bubble.kind === "edit" ? (bubble.suggestions ?? []) : [];
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) act.release();
  };
  return (
    <div
      data-testid="voice-bubble"
      onPointerEnter={hasField ? act.hold : undefined}
      onPointerLeave={
        hasField
          ? () => {
              // Still typing in it: stay until the field loses focus.
              if (document.activeElement !== input.current) act.release();
            }
          : undefined
      }
      onFocus={hasField ? act.hold : undefined}
      onBlur={hasField ? onBlur : undefined}
      className={cn(
        "fixed left-1/2 bottom-[calc(var(--panel-bottom)+16px)] z-[var(--z-dialog)] -translate-x-1/2 border border-theme-primary/40 bg-bg-elevated px-4 py-2 shadow-panel",
        "flex flex-col gap-1.5 rounded-lg",
        // Every state can be closed with its ✕, so every state takes clicks.
        "pointer-events-auto",
        hasField ? "w-[min(520px,calc(100vw-32px))] py-3" : "min-w-[240px] max-w-[min(520px,calc(100vw-32px))]",
      )}
    >
      {/* Whose bubble this is, and that it is Beta (12-07-2026). */}
      <div data-testid="voice-bubble-header" className="flex items-center gap-1.5 text-2xs text-text-secondary">
        <span className="font-mono font-semibold text-text-primary">Voice</span>
        <span aria-hidden>·</span>
        <BetaBadge />
        {/* Day 1: what listens, apart from the AI switch. Voice never uses
            AI, but "no AI" is not "on this device": the browser's own
            service may still hear the audio. */}
        <span data-testid="voice-where" className="min-w-0 truncate">
          Commands, no AI · {onDevice ? "On this device" : "Browser's speech service"}
        </span>
        {/* Esc and ✕ in every state (Chris, 12-07-2026). The keycap is the
            hint; the button's name already says what it does, so the keycap
            is hidden from screen readers. */}
        <span aria-hidden="true" className="ml-auto">
          <Kbd data-testid="voice-esc-cap">Esc</Kbd>
        </span>
        <Button
          type="button"
          size="tiny"
          variant="ghost"
          onClick={act.close}
          aria-label="Close voice"
          title="Close (Esc)"
          className="-my-1 -mr-2 shrink-0"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        {listening ? (
          <span aria-hidden className="flex h-5 items-center gap-0.5">
            {BAR_SHAPE.map((h, i) => (
              <span
                key={i}
                ref={(el) => barRef(i, el)}
                className={cn(
                  "block h-5 w-[3px] origin-center rounded-full bg-theme-primary transition-transform duration-75",
                  !reduceMotion && "animate-pulse",
                )}
                style={{ transform: `scaleY(${0.25 + h * 0.2})` }}
              />
            ))}
          </span>
        ) : bubble.kind === "done" ? (
          <Check aria-hidden className="h-4 w-4 shrink-0 text-theme-primary" />
        ) : null}
        <span role="status" aria-live="polite" className="min-w-0 flex-1 truncate text-sm">
          {bubble.kind === "listening" &&
            (bubble.interim ? (
              <span className="text-text-primary">{bubble.interim}</span>
            ) : (
              <span className="text-text-secondary">
                {bubble.note ?? (bubble.starting ? "Starting the microphone…" : "Listening… say a command")}
              </span>
            ))}
          {bubble.kind === "done" && (
            <>
              <span className="font-semibold text-text-primary">{bubble.label}</span>
              <span className="text-text-secondary"> · “{bubble.heard}”</span>
            </>
          )}
          {hasField && (
            <span className={note ? "text-text-primary" : "text-text-secondary"}>
              {note ?? "Type a command, then press Enter"}
            </span>
          )}
          {bubble.kind === "confirm" && (
            <>
              <span className="font-semibold text-text-primary">{bubble.label}?</span>
              <span className="text-text-secondary">
                {bubble.typed ? " · Press Enter to run it, Escape to cancel" : " · Say yes or press Enter"}
              </span>
            </>
          )}
          {bubble.kind === "cancelled" && (
            <>
              <span className="text-text-primary">Cancelled</span>
              <span className="text-text-secondary"> · {bubble.label}</span>
            </>
          )}
        </span>
        {listening && (
          // Misheard? Stop here and fix the words (nothing runs until Enter).
          <Button
            type="button"
            size="tiny"
            variant="ghost"
            onClick={() => act.edit(bubble.interim)}
            aria-label="Edit the words"
            title="Stop listening and edit the words"
            className="shrink-0"
          >
            <Pencil aria-hidden className="h-3.5 w-3.5" />
          </Button>
        )}
        {listening && (
          // Day 1: Stop FINISHES the phrase — what was heard so far runs,
          // through the same matcher — where the ✕ and Esc drop it.
          <Button
            type="button"
            variant="secondary"
            onClick={act.stop}
            title="Stop listening and run what was heard"
            className="shrink-0 py-1.5"
          >
            <Square aria-hidden />
            Stop
          </Button>
        )}
      </div>
      {listening && bubble.countdown ? (
        // The 1.2 s end-of-phrase silence, as a bar running out. Starts over
        // (a new key) whenever more words arrive.
        <motion.span
          key={bubble.countdown}
          data-testid="voice-countdown"
          aria-hidden
          className="block h-0.5 origin-left rounded-full bg-theme-primary/60"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: reduceMotion ? 1 : 0 }}
          transition={{ duration: SILENCE_MS / 1000, ease: "linear" }}
        />
      ) : null}
      {listening && bubble.tip && <p className="text-xs text-text-secondary">{VOICE_TIP}</p>}
      {hasField && (
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            act.submit(value);
          }}
        >
          <div className={cn(FIELD_BASE_GROUP, "flex min-w-0 flex-1 items-center")}>
            <input
              ref={input}
              type="text"
              value={value}
              placeholder="Type a command, e.g. zoom in"
              aria-label="Voice command words"
              data-testid="voice-field"
              onChange={(e) => act.edit(e.target.value, note, suggestions)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                act.close();
              }}
              spellCheck={false}
              autoComplete="off"
              enterKeyHint="go"
              className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={!value.trim()} className="shrink-0 py-1.5">
            Run
            <CornerDownLeft aria-hidden />
          </Button>
        </form>
      )}
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
          <span>Try:</span>
          {suggestions.map((s) => (
            <Button key={s} type="button" variant="secondary" onClick={() => act.submit(s)} className="px-2 py-1">
              {s}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
