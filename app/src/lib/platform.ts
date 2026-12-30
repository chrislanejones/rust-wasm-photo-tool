// Which keyboard the user has, and how a shortcut reads on it.
//
// The app's shortcut labels are written the Windows way ("Ctrl+Shift+Z",
// "Alt+,"). The keydown handlers behind every "Ctrl" label accept
// `e.ctrlKey || e.metaKey`, so on a Mac the key that works is ⌘ Command, and
// a label that says Ctrl sends a Mac user to the wrong key. `shortcutLabel`
// prints a label the way a Mac menu does: symbols in Apple's order (⌃⌥⇧⌘),
// no "+", the key itself left exactly as written. Off a Mac the label comes
// back unchanged.
//
// "Ctrl" means Ctrl-or-Cmd, the app's convention. A shortcut that really is
// the physical Control key (the swatch row's Tints & Shades tap reads
// `e.key === "Control"` and nothing else) is written "Control", which prints
// ⌃ on a Mac.
//
// In French and Spanish some keys have their own names (Maj, Suppr; Mayús,
// Supr), and the label says those: `shortcutLabel("Alt+Delete")` is
// "Alt+Suppr". Labels in the code stay written the English way.
//
// Labels only. Nothing here decides which key a handler accepts.

import { t, type MessageKey } from "@/lib/i18n";

interface NavigatorWithUAData extends Navigator {
  userAgentData?: { platform?: string };
}

/** True on macOS and iOS. Prefers User-Agent Client Hints (Chromium's
 *  `userAgentData.platform`, "macOS"), then `navigator.platform`, then the
 *  user agent string. False where there is no navigator (SSR, a worker test). */
export function detectMac(nav: Navigator | undefined): boolean {
  if (!nav) return false;
  const platform =
    (nav as NavigatorWithUAData).userAgentData?.platform ||
    nav.platform ||
    nav.userAgent ||
    "";
  return /Mac|iPhone|iPad|macOS/.test(platform);
}

/** Read once: the keyboard does not change under a running page. */
export const isMac: boolean = detectMac(
  typeof navigator === "undefined" ? undefined : navigator,
);

/** The modifier names a label may use, and what a Mac keyboard prints. */
const MAC_SYMBOL: Readonly<Record<string, string>> = {
  Control: "⌃",
  Alt: "⌥",
  Option: "⌥",
  Shift: "⇧",
  Maj: "⇧",
  Mayús: "⇧",
  Ctrl: "⌘",
  Cmd: "⌘",
  Meta: "⌘",
};

/** Apple's modifier order, as its menus print it. */
const APPLE_ORDER = ["⌃", "⌥", "⇧", "⌘"];

const MOD = "Ctrl|Cmd|Meta|Control|Alt|Option|Shift|Maj|Mayús";
/** A run of `Mod+` (spaces allowed round the "+") with a key after it. */
const CHAIN = new RegExp(`\\b(?:(?:${MOD})\\s*\\+\\s*)+(?=\\S)`, "g");
/** A label that is one modifier and nothing else ("Shift" on a keycap). */
const LONE = new RegExp(`^\\s*(${MOD})\\s*$`);

/** The names that differ by language. Ctrl and Alt are the same in all four. */
const KEY_NAME = {
  Shift: "commands.shortcuts.key.shift",
  Enter: "commands.shortcuts.key.enter",
  Esc: "commands.shortcuts.key.esc",
  Delete: "commands.shortcuts.key.delete",
  Backspace: "commands.shortcuts.key.backspace",
  Scroll: "commands.shortcuts.key.scroll",
} as const satisfies Record<string, MessageKey>;
const NAMED = new RegExp(`\\b(?:${Object.keys(KEY_NAME).join("|")})\\b`, "g");
const named = (label: string) => label.replace(NAMED, (key) => t(KEY_NAME[key as keyof typeof KEY_NAME]));

function macModifiers(names: readonly string[]): string {
  const symbols = new Set(names.map((n) => MAC_SYMBOL[n]).filter(Boolean));
  return APPLE_ORDER.filter((s) => symbols.has(s)).join("");
}

/**
 * A shortcut label as this platform's keyboard prints it.
 *
 *   "Ctrl+Shift+Z" → "⇧⌘Z"     "Alt+,"   → "⌥,"
 *   "Ctrl+]/["     → "⌘]/["    "Shift"   → "⇧"
 *
 * Works inside a sentence too ("Press Ctrl+V instead." → "Press ⌘V
 * instead."): every modifier run is rewritten and the rest is left alone.
 * Off a Mac only the key names change, and in English nothing does.
 */
export function shortcutLabel(label: string, mac: boolean = isMac): string {
  if (!mac) return named(label);
  const lone = LONE.exec(label);
  if (lone) return MAC_SYMBOL[lone[1]];
  return named(
    label.replace(CHAIN, (chain) => macModifiers(chain.split("+").map((s) => s.trim()))),
  );
}

/**
 * One shortcut as separate keycaps (the Keyboard Shortcuts dialog). On a Mac
 * the modifiers become symbols in Apple's order, ahead of the other keys;
 * off a Mac the order stays as written.
 */
export function shortcutKeys(keys: readonly string[], mac: boolean = isMac): string[] {
  if (!mac) return keys.map(named);
  const isMod = (k: string) => Object.prototype.hasOwnProperty.call(MAC_SYMBOL, k);
  const mods = keys.filter(isMod);
  const rest = keys.filter((k) => !isMod(k)).map(named);
  const symbols = new Set(mods.map((k) => MAC_SYMBOL[k]));
  return [...APPLE_ORDER.filter((s) => symbols.has(s)), ...rest];
}
