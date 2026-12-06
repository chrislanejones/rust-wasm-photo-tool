// Your own phrases for voice commands: "big brush" → Brush size 45.
//
// WHAT IS STORED. A phrase, a command's stable id and, where the command
// takes one, a number. Never code, never audio, never what was heard: a
// phrase is typed into Settings, not recorded. Per device, in localStorage
// like the voice switch beside it: no account, no sync, no IndexedDB schema
// change, and nothing here is part of a photo, its history or an export.
//
// EVERYTHING IS CHECKED TWICE. Once when a phrase is added (so Settings can
// say why not), and again every time the list is read or matched, because
// the commands and their bounds can change between versions: a saved phrase
// whose command or value no longer holds is dropped, not run.
import { create } from "zustand";
import {
  isReservedVoicePhrase,
  isVoiceValueValid,
  matchVoiceCommand,
  normalizeTranscript,
  voiceFeature,
  type VoiceCustomAlias,
  type VoicePaletteEntry,
} from "./matchVoiceCommand";

export const VOICE_ALIASES_KEY = "image-horse-voice-phrases";
export const MAX_VOICE_ALIASES = 30;
const MAX_PHRASE_LENGTH = 60;

/** The words that answer a confirmation: never a command's name. */
const ANSWERS = new Set(["yes", "yeah", "yep", "yup", "no", "nope", "cancel", "confirm", "do it", "go ahead", "sure", "stop"]);

export type AliasError = "empty" | "too-long" | "reserved" | "duplicate" | "unknown-command" | "bad-value" | "full";

export const ALIAS_ERROR_MESSAGE: Record<AliasError, string> = {
  empty: "Type the words you want to say",
  "too-long": "Keep it under 60 characters",
  reserved: "That already means a command",
  duplicate: "You already have that phrase",
  "unknown-command": "Pick a command",
  "bad-value": "That number is outside the command's range",
  full: "That's the most phrases this device keeps: remove one first",
};

/** Is this entry sound on its own (a known command, a value in its bounds, a
 *  phrase that is not a built-in)? Used on every read. */
function isSound(a: unknown): a is VoiceCustomAlias {
  if (typeof a !== "object" || a === null) return false;
  const { phrase, commandId, value } = a as Record<string, unknown>;
  if (typeof phrase !== "string" || typeof commandId !== "string") return false;
  if (value !== undefined && typeof value !== "number") return false;
  if (!phrase || phrase.length > MAX_PHRASE_LENGTH || normalizeTranscript(phrase) !== phrase) return false;
  if (ANSWERS.has(phrase) || isReservedVoicePhrase(phrase)) return false;
  return !!voiceFeature(commandId) && isVoiceValueValid(commandId, value as number | undefined);
}

/** Whatever storage holds, cut down to what is still valid. */
export function sanitizeAliases(raw: unknown): VoiceCustomAlias[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: VoiceCustomAlias[] = [];
  for (const a of raw) {
    if (!isSound(a) || seen.has(a.phrase)) continue;
    seen.add(a.phrase);
    // Only the three known fields survive; anything else in storage is dropped.
    out.push(a.value === undefined ? { phrase: a.phrase, commandId: a.commandId } : { phrase: a.phrase, commandId: a.commandId, value: a.value });
    if (out.length === MAX_VOICE_ALIASES) break;
  }
  return out;
}

function read(): VoiceCustomAlias[] {
  try {
    const raw = localStorage.getItem(VOICE_ALIASES_KEY);
    return raw ? sanitizeAliases(JSON.parse(raw)) : [];
  } catch {
    // Unreadable or blocked storage: no saved phrases, and voice still works.
    return [];
  }
}

interface AliasState {
  aliases: VoiceCustomAlias[];
  /** The last write did not reach storage: the list holds for this tab only. */
  unsaved: boolean;
}

export const useVoiceAliasStore = create<AliasState>(() => ({ aliases: read(), unsaved: false }));

function commit(aliases: VoiceCustomAlias[]): void {
  let unsaved = false;
  try {
    if (aliases.length) localStorage.setItem(VOICE_ALIASES_KEY, JSON.stringify(aliases));
    else localStorage.removeItem(VOICE_ALIASES_KEY);
  } catch {
    unsaved = true;
  }
  useVoiceAliasStore.setState({ aliases, unsaved });
}

/** Why this phrase cannot be added, or null. `palette` is the command
 *  palette's entries, so a phrase cannot shadow a tool's name either. */
export function validateVoiceAlias(
  phrase: string,
  commandId: string,
  value: number | undefined,
  existing: readonly VoiceCustomAlias[],
  palette: readonly VoicePaletteEntry[] = [],
): AliasError | null {
  const p = normalizeTranscript(phrase);
  if (!p) return "empty";
  if (phrase.trim().length > MAX_PHRASE_LENGTH) return "too-long";
  if (!voiceFeature(commandId)) return "unknown-command";
  if (!isVoiceValueValid(commandId, value)) return "bad-value";
  if (ANSWERS.has(p) || isReservedVoicePhrase(p) || matchVoiceCommand(p, palette) !== null) return "reserved";
  if (existing.some((a) => a.phrase === p)) return "duplicate";
  if (existing.length >= MAX_VOICE_ALIASES) return "full";
  return null;
}

export function addVoiceAlias(
  phrase: string,
  commandId: string,
  value: number | undefined,
  palette: readonly VoicePaletteEntry[] = [],
): AliasError | null {
  const existing = useVoiceAliasStore.getState().aliases;
  const error = validateVoiceAlias(phrase, commandId, value, existing, palette);
  if (error) return error;
  const p = normalizeTranscript(phrase);
  commit([...existing, value === undefined ? { phrase: p, commandId } : { phrase: p, commandId, value }]);
  return null;
}

export function removeVoiceAlias(phrase: string): void {
  commit(useVoiceAliasStore.getState().aliases.filter((a) => a.phrase !== phrase));
}

/** Remove every saved phrase. */
export function resetVoiceAliases(): void {
  commit([]);
}
