// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { matchLocale, resolveLocale } from "../../../shared/i18n/locales";
import { createTranslate, splitTags } from "../../../shared/i18n/t";
import { formatNumber, inEnglish, t } from "./i18n";
import "./language";
import { commitPreferences, DEFAULT_PREFERENCES, parsePreferences, serializePreferences } from "./preferences";

describe("which language a person gets", () => {
  it("reads British-style English as en-GB and the rest as en-US", () => {
    for (const tag of ["en-GB", "en-AU", "en-IE", "en-NZ", "EN-gb"]) expect(matchLocale(tag)).toBe("en-GB");
    for (const tag of ["en", "en-US", "en-CA"]) expect(matchLocale(tag)).toBe("en-US");
    expect(matchLocale("es-MX")).toBe("es");
    expect(matchLocale("fr-CA")).toBe("fr");
    expect(matchLocale("de")).toBeNull();
  });

  it("auto takes the first browser language that is finished", () => {
    expect(resolveLocale("auto", ["de", "en-AU", "en-US"])).toBe("en-GB");
    expect(resolveLocale("auto", ["de"])).toBe("en-US");
    expect(resolveLocale("auto", [])).toBe("en-US");
    expect(resolveLocale("auto", ["fr-FR", "en-GB"], ["en-US", "en-GB"])).toBe("en-GB");
    expect(resolveLocale("auto", ["fr-FR", "en-GB"], ["en-US", "en-GB", "fr"])).toBe("fr");
  });

  it("a choice beats the browser, unless this build cannot show it", () => {
    expect(resolveLocale("en-US", ["en-GB"])).toBe("en-US");
    expect(resolveLocale("es", ["en-GB"], ["en-US", "en-GB"])).toBe("en-US");
  });
});

describe("the saved choice (ADR-125)", () => {
  it("defaults to auto, for a new user and for a blob from before it existed", () => {
    expect(DEFAULT_PREFERENCES.language).toBe("auto");
    expect(parsePreferences('{"theme":"light"}')?.language).toBe("auto");
  });

  it("every preference survives the stored blob (one left out of serialize is lost)", () => {
    expect(Object.keys(JSON.parse(serializePreferences(DEFAULT_PREFERENCES))).sort()).toEqual(
      Object.keys(DEFAULT_PREFERENCES).sort(),
    );
    const blob = serializePreferences({ ...DEFAULT_PREFERENCES, language: "en-GB" });
    expect(parsePreferences(blob)?.language).toBe("en-GB");
  });

  it("keeps a language this build cannot show yet, and drops one it has never heard of", () => {
    expect(parsePreferences('{"language":"es"}')?.language).toBe("es");
    for (const bad of ["de", "", 3, null]) {
      expect(parsePreferences(JSON.stringify({ language: bad }))?.language).toBe("auto");
    }
  });
});

describe("the active language", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    commitPreferences(DEFAULT_PREFERENCES);
  });

  it("follows the preference as it is committed, and marks the document", () => {
    commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-GB" });
    expect(document.documentElement.lang).toBe("en-GB");
    commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-US" });
    expect(document.documentElement.lang).toBe("en-US");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("on auto, follows the browser when its language changes", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["en-NZ"]);
    window.dispatchEvent(new Event("languagechange"));
    expect(document.documentElement.lang).toBe("en-GB");
  });

  it("reads English inside inEnglish, and the chosen language again after it", () => {
    commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-GB" });
    expect(t("account.trash.title")).toBe("Bin");
    expect(inEnglish(() => t("account.trash.title"))).toBe("Trash");
    expect(() => inEnglish(() => { throw new Error("x"); })).toThrow("x");
    expect(t("account.trash.title")).toBe("Bin");
  });

  it("fills in variables and groups thousands", () => {
    expect(t("settings.general.idle.minutes", { minutes: 15 })).toBe("15 min");
    expect(formatNumber(12345)).toBe("12,345");
  });
});

describe("messages", () => {
  const source = { photos: { one: "{count} photo", other: "{count} photos" }, hi: "Hi {name}" } as const;

  it("picks the plural by the language's own rules", () => {
    const en = createTranslate("en-US", source);
    expect([0, 1, 2].map((count) => en("photos", { count }))).toEqual(["0 photos", "1 photo", "2 photos"]);
    const fr = createTranslate("fr", source, { photos: { one: "{count} image", other: "{count} images" } });
    expect(fr("photos", { count: 0 })).toBe("0 image");
  });

  it("falls back to English, with English plurals, for a key not translated", () => {
    expect(createTranslate("fr", source)("photos", { count: 0 })).toBe("0 photos");
  });

  it("leaves braces inside a value alone", () => {
    expect(createTranslate("en-US", source)("hi", { name: "{name}.png" })).toBe("Hi {name}.png");
  });

  it("splits a sentence around its tags", () => {
    expect(splitTags("Press <b>Apply</b> now")).toEqual([
      { tag: null, text: "Press " },
      { tag: "b", text: "Apply" },
      { tag: null, text: " now" },
    ]);
  });
});
