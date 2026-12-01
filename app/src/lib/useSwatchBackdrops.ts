// The two colors a see-through swatch shows through: the panel
// (`--bg-secondary`) and the checker squares drawn on it (`--bg-tertiary`,
// `.checkerboard` in styles.css). Read from the live theme, and read again
// when the theme flips (the `.dark` class on <html>), so swatchInk scores a
// swatch against what is really behind it in light mode and in dark.
import { useSyncExternalStore } from "react";

/** Light mode's values (styles.css :root): jsdom and a first render before
 *  the stylesheet has a value fall back to these. */
const FALLBACK = ["#fbf9f5", "#e9e3d8"] as const;

function read(): string {
  if (typeof document === "undefined") return FALLBACK.join("|");
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => css.getPropertyValue(name).trim() || fb;
  return `${v("--bg-secondary", FALLBACK[0])}|${v("--bg-tertiary", FALLBACK[1])}`;
}

// ONE observer for every swatch on screen (a panel shows dozens).
const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;

function subscribe(onChange: () => void): () => void {
  if (typeof MutationObserver === "undefined") return () => {};
  listeners.add(onChange);
  if (!observer) {
    observer = new MutationObserver(() => listeners.forEach((l) => l()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = null;
    }
  };
}

export function useSwatchBackdrops(): readonly string[] {
  const snap = useSyncExternalStore(subscribe, read, () => FALLBACK.join("|"));
  return snap.split("|");
}
