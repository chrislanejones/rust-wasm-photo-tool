// "brush color blue" (voice recovery, Day 2, docs/19). The Brush's paint
// color only: not Text, not a shape's fill or stroke, not the Pen.
//
// MATCHED BY PATTERN, NEVER FUZZILY, like the numbers (voiceNumbers.ts): a
// "brush color" lead, then exactly one of
//   • a name from PALETTE (lib/colors.ts) — the swatches the Brush panel
//     itself offers — plus "grey", or
//   • six hex digits, for a typed "brush color #3b82f6" (the normalizer has
//     already dropped the "#").
// Anything else ("brush color sky", "brush color light blue") is no match,
// never the nearest color.
import type { HelpId } from "@/lib/i18n";
import { PALETTE } from "@/lib/colors";
import { normalizeTranscript } from "./normalizeTranscript";

export interface VoiceColorMatch {
  kind: "color";
  /** The only color voice sets today. A field so a second one can't be
   *  mistaken for it. */
  tool: "brush";
  /** "#rrggbb", lowercase. */
  hex: string;
  /** "Brush color blue", "Brush color #3b82f6". */
  label: string;
}

/** The names voice knows: PALETTE's, and "grey". */
export const VOICE_COLOR_NAMES: Record<string, string> = { ...PALETTE, grey: PALETTE.gray };

/** "brush color blue", and "make the brush blue". */
const LEAD = /^(?:(?:(?:set|change|make|turn) )?brush (?:color|colour)(?: to)?|make brush) (.+)$/;

export function matchVoiceColor(raw: string): VoiceColorMatch | null {
  const m = LEAD.exec(normalizeTranscript(raw));
  if (!m) return null;
  const said = m[1]!;
  const named = VOICE_COLOR_NAMES[said];
  if (named) return { kind: "color", tool: "brush", hex: named, label: `Brush color ${said}` };
  if (/^[0-9a-f]{6}$/.test(said)) return { kind: "color", tool: "brush", hex: `#${said}`, label: `Brush color #${said}` };
  return null;
}

/** The help sheet's example (VoiceHelpSheet). voiceDay2.test.ts says it to
 *  the matcher, so the sheet can't promise a phrase that fails. */
export const COLOR_EXAMPLE: { id: HelpId; say: string } = { id: "brushColor", say: "brush color blue" };
