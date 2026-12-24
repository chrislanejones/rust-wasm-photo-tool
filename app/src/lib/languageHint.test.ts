// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { languageCookie, readLanguageCookie } from "../../../shared/i18n/cookie";
import { captureLanguageLink, languageHints, rememberLanguage } from "./languageHint";

const open = (address: string) => {
  window.history.replaceState(null, "", address);
  captureLanguageLink();
};

describe("the ih_lang cookie", () => {
  it("is written for our own hosts only, for a year, and forgotten with auto", () => {
    expect(languageCookie("es", "edit.imagehorse.app")).toBe(
      "ih_lang=es; Domain=.imagehorse.app; Path=/; Max-Age=31536000; SameSite=Lax; Secure",
    );
    expect(languageCookie("es", "imagehorse.app")).toContain("ih_lang=es");
    expect(languageCookie(null, "imagehorse.app")).toContain("Max-Age=0");
    for (const host of ["localhost", "photo-tool-git-x.vercel.app", "notimagehorse.app"]) {
      expect(languageCookie("es", host)).toBeNull();
    }
  });

  it("is read among other cookies, and only as a language we have", () => {
    expect(readLanguageCookie("_ga=1; ih_lang=en-GB; x=2")).toBe("en-GB");
    expect(readLanguageCookie("ih_lang=de")).toBeNull();
    expect(readLanguageCookie("not_ih_lang=es")).toBeNull();
    expect(readLanguageCookie("")).toBeNull();
  });
});

describe("the language a person came with", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    open("/");
  });

  it("takes ?lang= from a link, leaves the rest of the address, and survives a reload", () => {
    open("/?beta=pair&lang=es#/crop");
    expect(window.location.href).toMatch(/\/\?beta=pair#\/crop$/);
    expect(languageHints()).toEqual(["es"]);
    captureLanguageLink();
    expect(languageHints()).toEqual(["es"]);
  });

  it("drops a language it does not have", () => {
    open("/?lang=de");
    expect(window.location.search).toBe("");
    expect(languageHints()).toEqual([]);
  });

  it("puts the link before the cookie, and a pick in Settings forgets the link", () => {
    vi.spyOn(document, "cookie", "get").mockReturnValue("ih_lang=fr");
    open("/?lang=es");
    expect(languageHints()).toEqual(["es", "fr"]);
    rememberLanguage("auto");
    expect(languageHints()).toEqual(["fr"]);
  });
});
