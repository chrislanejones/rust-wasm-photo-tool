// Settings › Security › Voice commands › Your phrases. A phrase you type here
// ("big brush") runs one command with one saved number. Typed, not recorded:
// nothing about what you SAY is kept (voiceAliases.ts).
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { NumberField, TextField } from "@/components/ui/number-field";
import { SelectField } from "@/components/ui/select-field";
import { ErrorNote, ReasonNote } from "@/components/ui/status-note";
import { buildPaletteCommands } from "@/features/commandPalette";
import { formatVoiceValue, voiceFeature } from "./matchVoiceCommand";
import { VOICE_FEATURES } from "./voiceCommands.feature";
import {
  ALIAS_ERROR_MESSAGE,
  addVoiceAlias,
  removeVoiceAlias,
  resetVoiceAliases,
  useVoiceAliasStore,
  type AliasError,
} from "./voiceAliases";

/** Help is always "what can I say"; a second name for it adds nothing. */
const CHOICES = VOICE_FEATURES.filter((f) => f.voice && f.id !== "voice.help");

export function VoicePhrases() {
  const aliases = useVoiceAliasStore((s) => s.aliases);
  const unsaved = useVoiceAliasStore((s) => s.unsaved);
  const [phrase, setPhrase] = useState("");
  const [commandId, setCommandId] = useState(CHOICES[0]!.id);
  const [value, setValue] = useState("");
  const [error, setError] = useState<AliasError | null>(null);
  const param = voiceFeature(commandId)?.voice?.param;
  // Every name the palette answers to, whatever is disabled right now: a
  // phrase must not shadow a tool that only happens to be unavailable today.
  const palette = useMemo(() => buildPaletteCommands({ photoCount: 2, onlineFeatures: true }), []);

  const add = () => {
    const n = param ? Number(value) : undefined;
    const failed = addVoiceAlias(phrase, commandId, param && value.trim() === "" ? Number.NaN : n, palette);
    setError(failed);
    if (!failed) {
      setPhrase("");
      setValue("");
    }
  };

  return (
    <div className="space-y-2 pl-1" data-testid="voice-phrases">
      <h4 className="text-xs font-semibold text-text-secondary">Your phrases</h4>
      <p className="text-2xs leading-relaxed text-text-muted">
        Your own words for a command, kept on this device only. You type them here; nothing you
        say is recorded or saved.
      </p>
      {aliases.length > 0 && (
        <ul className="space-y-1">
          {aliases.map((a) => {
            const f = voiceFeature(a.commandId);
            return (
              <li key={a.phrase} className="flex items-center gap-2 text-xs text-text-primary">
                <span className="min-w-0 flex-1 truncate">
                  “{a.phrase}” → {f?.label}
                  {a.value !== undefined ? ` ${formatVoiceValue(a.commandId, a.value)}` : ""}
                </span>
                <Button variant="ghost" aria-label={`Remove “${a.phrase}”`} onClick={() => removeVoiceAlias(a.phrase)}>
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label="When I say"
          value={phrase}
          placeholder="big brush"
          maxLength={60}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => {
            setPhrase(e.target.value);
            setError(null);
          }}
        />
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-xs text-text-secondary" id="voice-phrase-command">
            Do this
          </span>
          <SelectField
            aria-labelledby="voice-phrase-command"
            value={commandId}
            onChange={(e) => {
              setCommandId(e.target.value);
              setValue("");
              setError(null);
            }}
          >
            {CHOICES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </SelectField>
        </div>
        {param && (
          <NumberField
            label={`${param.min}–${param.max}`}
            className="max-w-20"
            value={value}
            min={param.min}
            max={param.max}
            step={1}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
          />
        )}
        <Button onClick={add}>Add</Button>
      </div>
      {error && <ErrorNote polite>{ALIAS_ERROR_MESSAGE[error]}</ErrorNote>}
      {unsaved && <ReasonNote>This browser wouldn't save that, so it lasts until you close the tab.</ReasonNote>}
      {aliases.length > 0 && (
        <Button variant="ghost" onClick={resetVoiceAliases}>
          Remove all phrases
        </Button>
      )}
    </div>
  );
}
