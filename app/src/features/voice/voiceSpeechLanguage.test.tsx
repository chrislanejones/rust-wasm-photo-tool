// @vitest-environment jsdom
//
// What the recognizer listens for follows the interface language (ADR-126).
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "@/lib/i18n";
import "@/lib/language";
import { commitPreferences, DEFAULT_PREFERENCES, type Preferences } from "@/lib/preferences";
import { recognitionLang, type RecognitionCtor } from "./speech";
import { VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

describe("recognitionLang", () => {
  it.each([
    // English, exactly as before: the browser's own English, else en-US.
    ["en-US", ["en-US"], "en-US"],
    ["en-US", ["en-GB", "en"], "en-GB"],
    ["en-GB", ["en-AU"], "en-AU"],
    ["en-US", ["es-MX", "en-GB"], "en-US"],
    ["en-US", [], "en-US"],
    ["es", ["en-US"], "es-US"],
    ["es", ["es-MX"], "es-MX"],
    ["es", ["en-US", "es-AR", "es"], "es-AR"],
    ["es", ["es-419", "es"], "es-US"],
    ["fr", ["en-US"], "fr-FR"],
    ["fr", ["fr-CA", "en"], "fr-CA"],
    ["fr", ["fr"], "fr-FR"],
  ] as const)("the editor in %s, the browser in %j: %s", (locale, languages, want) => {
    expect(recognitionLang(locale, languages)).toBe(want);
  });
});

describe("the session", () => {
  let heard: string[] = [];
  class Stub {
    lang = "";
    onend: (() => void) | null = null;
    start() {
      heard.push(this.lang);
    }
    stop() {}
    abort() {
      this.onend?.();
    }
  }
  const speak = async (language: Preferences["language"], sample: string, languages: string[]) => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
    vi.spyOn(navigator, "language", "get").mockReturnValue(languages[0]!);
    commitPreferences({ ...DEFAULT_PREFERENCES, language });
    await vi.waitFor(() => expect(t("commands.voice.button")).toBe(sample));
    render(<VoiceController compact={false} recognition={Stub as unknown as RecognitionCtor} />);
    act(() => toggleVoice());
    return heard;
  };

  beforeEach(() => {
    heard = [];
    useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" } });
  });
  afterEach(() => {
    commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-US" });
    vi.restoreAllMocks();
  });

  it("the editor in Spanish listens for Spanish", async () => {
    expect(await speak("es", "Voz", ["en-US"])).toEqual(["es-US"]);
  });
  it("and for the browser's own Spanish when it has one", async () => {
    expect(await speak("es", "Voz", ["es-MX", "en"])).toEqual(["es-MX"]);
  });
  it("the editor in French listens for French", async () => {
    expect(await speak("fr", "Voix", ["fr-CA"])).toEqual(["fr-CA"]);
  });
  it("the editor in English keeps the browser's own English", async () => {
    expect(await speak("en-US", "Voice", ["en-AU"])).toEqual(["en-AU"]);
  });
});
