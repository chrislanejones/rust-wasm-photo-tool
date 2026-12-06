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
// run a command. The key binding stays in `app/useKeyboardShortcuts.ts`, the
// command's `run` stays with the surface that owns its context, the setting's
// value stays in its store. No plugin runtime, no dynamic loading: a
// definition is a plain object imported where it is used, so lazy-loaded
// surfaces stay lazy.
//
// WHERE DEFINITIONS LIVE. Next to the feature, in a file named
// `<feature>.feature.ts`, exporting `defineFeature(...)` values. There is no
// list to add them to: `registry.test.ts` finds every `*.feature.ts` and checks
// ids, shortcuts and palette placement across all of them.
import type { ComponentType } from "react";
import type { PaletteGroup } from "@/features/commandPalette/commands";

export type FeatureIcon = ComponentType<{ className?: string }>;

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
  /** The name every surface shows unless its placement overrides it. */
  label: string;
  icon?: FeatureIcon;
  /** Display-only shortcut hint, written as the palette writes it
   *  ("Ctrl+Shift+Z"; lib/platform's shortcutLabel adapts it for a Mac).
   *  The binding itself lives in app/useKeyboardShortcuts.ts. */
  shortcut?: string;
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
  /** How the feature is said (features/voice). Metadata only: the command
   *  itself runs in the voice feature's handler for this id, through the same
   *  action APIs the other surfaces use. registry.test.ts checks every alias
   *  is claimed once, the bounds are sane and the id has a handler. */
  voice?: FeatureVoice;
}

export interface FeatureVoice {
  /** Complete spoken phrases, lowercase. `{n}` marks where the number goes
   *  (exactly once, and only with `param`). A phrase is matched whole, never
   *  as part of a longer one. */
  aliases: readonly string[];
  /** The number the command takes. The unit's own word after it ("pixels",
   *  "percent", "times") is optional when spoken. A value outside
   *  [min, max] is refused, never clamped. */
  param?: { unit: "px" | "percent" | "count"; min: number; max: number };
  /** What must be allowed for the command to run (voicePolicy.ts). */
  requires?: readonly ("ai" | "online")[];
  /** "destructive": deletes or replaces work without a normal undo.
   *  "transmits": sends something off this device. Either one asks
   *  "Say yes or press Enter" first. Omitted: runs at once. */
  confirm?: "destructive" | "transmits";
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
