// A feature's shared metadata, written once.
//
// Before this, a feature's name, icon and shortcut hint were re-typed in every
// surface that shows it: Undo was "Undo" / Undo2 / "Ctrl+Z" in the palette,
// the compact canvas menu, the long-standing menu, the top bar and the status
// bar hints; the stabilizer's levels were one table in the panel row and a
// second in the canvas menu. A definition holds those values; each surface
// imports it and keeps its own layout, state and behaviour.
//
// WHAT THIS IS NOT. It does not render anything, route anything, bind a key or
// run a command. The key binding stays in `app/useKeyboardShortcuts.ts` (a
// definition only NAMES the handler its shortcut reaches, `boundTo`), the
// command's `run` stays with the surface that owns its context, the setting's
// value stays in its store. No plugin runtime, no dynamic loading: a
// definition is a plain object imported where it is used, so lazy-loaded
// surfaces stay lazy.
//
// WHERE DEFINITIONS LIVE. Next to the feature, in a file named
// `<feature>.feature.ts`, exporting `defineFeature(...)` values. There is no
// list to add them to: `registry.test.ts` finds every `*.feature.ts` and checks
// ids, shortcuts and palette placement across all of them. Whatever proves one
// feature (its shortcut's `boundTo`) lives in its own file, never in a table in
// that test: the gate rates this folder L3, one feature's definition L1.
import type { ComponentType } from "react";
import type { KeyboardShortcutOptions } from "@/app/useKeyboardShortcuts";
import type { PaletteGroup } from "@/features/commandPalette/commands";

type FeatureIcon = ComponentType<{ className?: string }>;

/** A useKeyboardShortcuts handler that takes no arguments: what a shortcut
 *  can reach. */
export type ShortcutHandler = {
  [K in keyof KeyboardShortcutOptions]-?: K extends `on${string}`
    ? NonNullable<KeyboardShortcutOptions[K]> extends () => void
      ? K
      : never
    : never;
}[keyof KeyboardShortcutOptions];

/** One choice of a setting (a radio tile, a segmented button). */
export interface FeatureOption<V extends string = string> {
  id: V;
  label: string;
  icon?: FeatureIcon;
}

export interface FeatureDefinition {
  /** Stable, unique id. For a palette command this IS the palette id
   *  (persisted in useUIStore.recentCommands): never rename it. */
  id: string;
  /** The name every surface shows unless its placement overrides it. Write it
   *  as a getter over `t` (lib/i18n), and an option's label too, so it is read
   *  in the person's language each time. */
  label: string;
  icon?: FeatureIcon;
  /** Display-only shortcut hint, written as the palette writes it
   *  ("Ctrl+Shift+Z"; lib/platform's shortcutLabel adapts it for a Mac).
   *  The binding itself lives in app/useKeyboardShortcuts.ts. */
  shortcut?: string;
  /** The useKeyboardShortcuts handler that pressing `shortcut` reaches; set
   *  exactly when `shortcut` is. registry.test.ts presses the hint and expects
   *  this handler, and only this one, to run. */
  boundTo?: ShortcutHandler;
  /** Only the surfaces the feature really appears on. A setting control is
   *  not a command, so it has no palette placement. */
  placement: {
    /** A Tools panel row. */
    panel?: { label?: string };
    /** The compact canvas menu (right-click). */
    contextMenu?: { label?: string };
    /** A command palette entry. */
    commandPalette?: { group: PaletteGroup; keywords: readonly string[] };
    /** The top bar. */
    toolbar?: true;
  };
  /** For a setting: the field it reads and writes, and its choices. */
  setting?: { field: string; options: readonly FeatureOption[] };
}

/** Identity at runtime; the point is the type check and the literal types. */
export function defineFeature<const F extends FeatureDefinition>(feature: F): F {
  return feature;
}

/** The label a placement shows: its own, else the feature's. */
export function labelFor(
  feature: FeatureDefinition,
  surface: "panel" | "contextMenu",
): string {
  return feature.placement[surface]?.label ?? feature.label;
}
