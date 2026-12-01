import { useEffect, useRef, useState } from "react";

/**
 * Alt (⌥ Option) held while the pointer or focus is on a panel row — the
 * row's alternate form (Fill Color → opacity steps, Corner Radius → one
 * corner at a time; Chris, 11-25-2026, mock-ups D and F). Listens on the
 * window only while the row is hovered or focused, so Alt everywhere else in
 * the app keeps whatever it does there. Spread `handlers` on the row.
 *
 * THE POINTER WINS. Focus counts only when it came from the keyboard
 * (`:focus-visible`) and the pointer isn't over another Alt row: a mouse click
 * on Corner Radius leaves focus there, and Alt over Fill Color must not light
 * both rows.
 *
 * CTRL TAP (Chris, 12-01-2026 — a swatch row's Tints & Shades). `onCtrlTap`
 * runs on a BARE tap of Ctrl — down and up with no other key, click or wheel
 * in between, so Ctrl+Z, Ctrl+click and Ctrl+scroll never count. It is a
 * toggle, not a hold, and it listens only while the POINTER is on the row:
 * screen readers use a bare Ctrl to stop speech (NVDA, JAWS), so a keyboard
 * user focused on the row must never flip its mode by accident. Keyboard
 * and touch reach the same mode through the visible button under the row.
 */
let rowsUnderPointer = 0;

function keyboardFocused(): boolean {
  try {
    return document.activeElement?.matches(":focus-visible") ?? false;
  } catch {
    return true; // an engine without :focus-visible — keep the focus path
  }
}

export function useAltOverRow(
  enabled: boolean,
  { onCtrlTap }: { onCtrlTap?: () => void } = {},
) {
  const [over, setOver] = useState(false);
  const [focused, setFocused] = useState(false);
  const [alt, setAlt] = useState(false);
  const live = enabled && (over || focused);
  const overRef = useRef(false);
  overRef.current = over;
  const tapRef = useRef(onCtrlTap);
  tapRef.current = onCtrlTap;
  const tapping = !!onCtrlTap;
  const tapLive = tapping && over;

  useEffect(() => {
    if (!tapLive) return;
    // Ctrl went down here and nothing else has happened since.
    let clean = false;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Control") {
        if (!e.repeat) clean = !e.altKey && !e.shiftKey && !e.metaKey;
      } else clean = false;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key !== "Control") return;
      const tap = clean && overRef.current;
      clean = false;
      if (tap) tapRef.current?.();
    };
    const spoil = () => {
      clean = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("pointerdown", spoil, true);
    window.addEventListener("wheel", spoil, true);
    window.addEventListener("blur", spoil);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("pointerdown", spoil, true);
      window.removeEventListener("wheel", spoil, true);
      window.removeEventListener("blur", spoil);
    };
  }, [tapLive]);

  useEffect(() => {
    if (!live) {
      setAlt(false);
      return;
    }
    const down = (e: KeyboardEvent) => {
      if (e.key !== "Alt") return;
      if (!overRef.current && (rowsUnderPointer > 0 || !keyboardFocused())) return;
      // Windows browsers move focus to the menu bar on a bare Alt.
      e.preventDefault();
      setAlt(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key !== "Alt") return;
      e.preventDefault();
      setAlt(false);
    };
    const reset = () => setAlt(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  }, [live]);

  // Unmounted (or switched off) with the pointer on it: it is no longer under it.
  // Only an Alt row counts toward `rowsUnderPointer`: a Ctrl-only row (a
  // swatch row with no opacity) must not stop Alt on a focused one.
  const tracked = enabled || tapping;
  useEffect(() => {
    if (!tracked) return;
    return () => {
      if (overRef.current && enabled) rowsUnderPointer = Math.max(0, rowsUnderPointer - 1);
      overRef.current = false;
    };
  }, [tracked, enabled]);

  const handlers = tracked
    ? {
        onPointerEnter: (e: React.PointerEvent) => {
          if (!overRef.current && enabled) rowsUnderPointer++;
          overRef.current = true;
          setOver(true);
          if (enabled) setAlt(e.altKey);
        },
        // Alt pressed BEFORE the pointer arrived: no keydown reaches us.
        onPointerMove: (e: React.PointerEvent) => {
          if (enabled && e.altKey !== alt) setAlt(e.altKey);
        },
        onPointerLeave: () => {
          if (overRef.current && enabled) rowsUnderPointer = Math.max(0, rowsUnderPointer - 1);
          overRef.current = false;
          setOver(false);
        },
        onFocus: () => setFocused(true),
        onBlur: (e: React.FocusEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
        },
      }
    : {};
  return { alt: live && alt, handlers };
}
