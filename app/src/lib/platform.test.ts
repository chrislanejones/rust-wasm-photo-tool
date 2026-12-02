import { describe, expect, it } from "vitest";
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
