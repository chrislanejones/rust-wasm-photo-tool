// The two colors a see-through swatch shows through: the checkerboard's base
// (`--bg-primary`) and its squares (`--bg-tertiary`) — `.checkerboard` in
// styles.css. Read from the live theme, and read again when the theme flips
// (the `.dark` class on <html>), so swatchInk scores a swatch against what is
// really behind it in light mode and in dark.
//
// Cached: the store's snapshot is a string read ONCE per theme change (the
// MutationObserver), never per render — a panel shows dozens of swatches.
import { useSyncExternalStore } from "react";

/** Light mode's values (styles.css :root): jsdom and a first render before
 *  the stylesheet has a value fall back to these. */
const FALLBACK = ["#f3efe8", "#e9e3d8"] as const;

function read(): string {
  if (typeof document === "undefined") return FALLBACK.join("|");
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => css.getPropertyValue(name).trim() || fb;
  return `${v("--bg-primary", FALLBACK[0])}|${v("--bg-tertiary", FALLBACK[1])}`;
}

// ONE observer and one cached reading for every swatch on screen.
const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;
let cached: string | null = null;

function snapshot(): string {
  cached ??= read();
  return cached;
}

function subscribe(onChange: () => void): () => void {
  if (typeof MutationObserver === "undefined") return () => {};
  listeners.add(onChange);
  if (!observer) {
    observer = new MutationObserver(() => {
      const next = read();
      if (next === cached) return;
      cached = next;
      listeners.forEach((l) => l());
    });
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
      cached = null; // re-read on the next mount: the theme may have moved meanwhile
    }
  };
}

export function useSwatchBackdrops(): readonly string[] {
  const snap = useSyncExternalStore(subscribe, snapshot, () => FALLBACK.join("|"));
  return snap.split("|");
}
