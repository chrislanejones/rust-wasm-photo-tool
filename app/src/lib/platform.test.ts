import { afterEach, describe, expect, it } from "vitest";
import { editorES } from "../../../shared/i18n/editor/es";
import { editorFR } from "../../../shared/i18n/editor/fr";
import { showLanguage, t } from "./i18n";
import { detectMac, shortcutKeys, shortcutLabel } from "./platform";

// The labels the app actually prints, and what each reads as on a Mac.
// "Ctrl" is Ctrl-or-Cmd (the handlers take `ctrlKey || metaKey`), so ⌘;
// "Control" is the physical key, so ⌃.
const TABLE: ReadonlyArray<readonly [string, string]> = [
  ["Ctrl+Z", "⌘Z"],
  ["Ctrl+Shift+Z", "⇧⌘Z"],
  ["Ctrl+Shift+C", "⇧⌘C"],
  ["Ctrl+C", "⌘C"],
  ["Ctrl+M", "⌘M"],
  ["Ctrl+]/[", "⌘]/["],
  ["Ctrl+[", "⌘["],
  ["Ctrl+J", "⌘J"],
  ["Ctrl+Shift+J", "⇧⌘J"],
  ["Alt+/", "⌥/"],
  ["Alt+,", "⌥,"],
  ["Alt+=", "⌥="],
  ["Alt+-", "⌥-"],
  ["Alt+A", "⌥A"],
  ["Alt+F", "⌥F"],
  ["Alt+Scroll", "⌥Scroll"],
  ["Alt+Click", "⌥Click"],
  ["Ctrl+Shift+↑", "⇧⌘↑"],
  // Apple order is ⌃⌥⇧⌘ whatever order the label wrote them in.
  ["Ctrl+Shift+Alt+↑", "⌥⇧⌘↑"],
  ["Ctrl+Alt+C", "⌥⌘C"],
  ["Shift+Ctrl+Z", "⇧⌘Z"],
  ["Control+Alt+X", "⌃⌥X"],
  // The top bar's spaced spelling.
  ["Alt + T", "⌥T"],
  ["Alt + C", "⌥C"],
  // A key that is itself "+".
  ["Alt++", "⌥+"],
  // One modifier on its own (a keycap).
  ["Shift", "⇧"],
  ["Alt", "⌥"],
  ["Ctrl", "⌘"],
  ["Control", "⌃"],
  // Inside a sentence: only the chord changes.
  ["Alt+, → copy link", "⌥, → copy link"],
  ["Press Ctrl+V instead.", "Press ⌘V instead."],
  ["Paste (Ctrl+V)", "Paste (⌘V)"],
  ["Copy a look first: Ctrl+Alt+C on the open photo", "Copy a look first: ⌥⌘C on the open photo"],
  // No modifier: untouched.
  ["V", "V"],
  ["H or Space", "H or Space"],
  ["Shift-click adds", "Shift-click adds"],
];

describe("shortcutLabel", () => {
  it.each(TABLE)("on a Mac, %s reads %s", (label, mac) => {
    expect(shortcutLabel(label, true)).toBe(mac);
  });

  it.each(TABLE)("off a Mac, %s is unchanged", (label) => {
    expect(shortcutLabel(label, false)).toBe(label);
  });
});

describe("shortcutKeys", () => {
  it("orders the modifiers the Apple way and keeps the key last", () => {
    expect(shortcutKeys(["Ctrl", "Shift", "Alt", "↑"], true)).toEqual(["⌥", "⇧", "⌘", "↑"]);
    expect(shortcutKeys(["Alt", "Shift", "E"], true)).toEqual(["⌥", "⇧", "E"]);
    expect(shortcutKeys(["Ctrl", "\\"], true)).toEqual(["⌘", "\\"]);
    expect(shortcutKeys(["Cmd", "←"], true)).toEqual(["⌘", "←"]);
  });

  it("leaves bare keys and non-Mac keys alone", () => {
    expect(shortcutKeys(["Space"], true)).toEqual(["Space"]);
    expect(shortcutKeys(["Ctrl", "Shift", "Z"], false)).toEqual(["Ctrl", "Shift", "Z"]);
  });
});

describe("detectMac", () => {
  const nav = (n: Partial<Navigator> & { userAgentData?: { platform?: string } }) =>
    n as Navigator;

  it("prefers userAgentData.platform", () => {
    expect(detectMac(nav({ userAgentData: { platform: "macOS" }, platform: "Win32" }))).toBe(true);
    expect(detectMac(nav({ userAgentData: { platform: "Windows" }, platform: "MacIntel" }))).toBe(false);
  });

  it("falls back to navigator.platform, then the user agent", () => {
    expect(detectMac(nav({ platform: "MacIntel" }))).toBe(true);
    expect(detectMac(nav({ platform: "iPhone" }))).toBe(true);
    expect(detectMac(nav({ platform: "Win32" }))).toBe(false);
    expect(detectMac(nav({ platform: "", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)" }))).toBe(true);
    expect(detectMac(nav({ platform: "", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" }))).toBe(false);
  });

  it("is false with no navigator at all (SSR)", () => {
    expect(detectMac(undefined)).toBe(false);
  });
});

// French and Spanish keyboards print their own names on some keys. A label is
// written once, the English way; the key it stands for never changes.
describe("key names in the app's language", () => {
  afterEach(() => showLanguage("en-US"));

  const PRINTED = [
    // [as written, French, Spanish, French on a Mac]
    ["Ctrl+Shift+Z", "Ctrl+Maj+Z", "Ctrl+Mayús+Z", "⇧⌘Z"],
    ["Alt+Delete", "Alt+Suppr", "Alt+Supr", "⌥Suppr"],
    ["Enter/Esc", "Entrée/Échap", "Intro/Esc", "Entrée/Échap"],
    ["Alt + Scroll", "Alt + Molette", "Alt + Rueda", "⌥Molette"],
    ["Shift", "Maj", "Mayús", "⇧"],
    ["Ctrl+M", "Ctrl+M", "Ctrl+M", "⌘M"],
    ["Alt+,", "Alt+,", "Alt+,", "⌥,"],
  ] as const;

  it.each(PRINTED)("%s is %s in French and %s in Spanish", async (label, french, spanish, frenchMac) => {
    await showLanguage("fr");
    expect(shortcutLabel(label, false)).toBe(french);
    expect(shortcutLabel(label, true)).toBe(frenchMac);
    await showLanguage("es");
    expect(shortcutLabel(label, false)).toBe(spanish);
  });

  it("the shortcuts window's keycaps too", async () => {
    await showLanguage("fr");
    expect(shortcutKeys(["Ctrl", "Shift", "Alt", "↑"], false)).toEqual(["Ctrl", "Maj", "Alt", "↑"]);
    expect(shortcutKeys(["Alt", "Delete"], false)).toEqual(["Alt", "Suppr"]);
    expect(shortcutKeys(["Ctrl", "Shift", "J"], true)).toEqual(["⇧", "⌘", "J"]);
  });

  it("the select tool's tooltip says Maj + clic, and a sentence's chord still turns into a Mac's", async () => {
    await showLanguage("fr");
    expect(t("canvas.reselect.pick.title")).toContain("Maj + clic");
    expect(shortcutLabel(t("tools.select.cut.title"), false)).toContain("(Ctrl+Maj+J)");
    expect(shortcutLabel(t("tools.select.cut.title"), true)).toContain("(⇧⌘J)");
  });

  it.each([
    ["French", editorFR, /\b(Shift|Enter|Delete|Backspace|Esc|Escape)\b/],
    ["Spanish", editorES, /\b(Shift|Enter|Delete|Backspace|Escape)\b/],
  ] as const)("no %s line calls a key by its English name", (_, dictionary, english) => {
    const left = Object.entries(dictionary).filter(([, line]) => english.test(JSON.stringify(line)));
    expect(left.map(([key]) => key)).toEqual([]);
  });
});
