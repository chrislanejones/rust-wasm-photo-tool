// @vitest-environment jsdom
//
// The checks that make a feature definition safe to add (defineFeature.ts).
// Every `*.feature.ts` under src/ is found here; there is no list to keep.
//
//   - ids are unique across definitions AND the command palette;
//   - no two palette entries or definitions claim the same shortcut;
//   - a definition placed in the palette IS the palette's entry (name, icon,
//     hint, search terms), with the palette's own enabled state;
//   - a shortcut hint reaches its real binding in useKeyboardShortcuts;
//   - a setting's options cover its shipped default.
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { buildPaletteCommands } from "@/features/commandPalette/commands";
import { useKeyboardShortcuts } from "@/app/useKeyboardShortcuts";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import type { FeatureDefinition } from "./defineFeature";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const modules = import.meta.glob<Record<string, unknown>>("/src/**/*.feature.ts", { eager: true });

const isDefinition = (v: unknown): v is FeatureDefinition =>
  typeof v === "object" && v !== null && "id" in v && "label" in v && "placement" in v;

const FEATURES: { file: string; name: string; f: FeatureDefinition }[] = Object.entries(modules).flatMap(
  ([file, mod]) =>
    Object.entries(mod)
      .filter(([, v]) => isDefinition(v))
      .map(([name, f]) => ({ file, name, f: f as FeatureDefinition })),
);

const palette = () =>
  buildPaletteCommands({
    photoCount: 2,
    onlineFeatures: true,
    actions: { undo() {}, redo() {} },
    prefs: { rulers: false, grid: false, theme: "dark", set() {} },
    promptRoute() {},
  });

/** "Ctrl+Shift+Z" and "Shift+Ctrl+z" are the same combo. */
const combo = (s: string) => {
  const parts = s.split("+").map((p) => p.trim().toLowerCase());
  const key = parts.pop()!;
  return [...parts.sort(), key].join("+");
};

const dupes = (xs: string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];

describe("feature definitions", () => {
  it("are found (the pilots: the stabilizer, Undo and Redo; then Zoom)", () => {
    expect(FEATURES.map((x) => x.f.id).sort()).toEqual(
      expect.arrayContaining(["action.redo", "action.undo", "setting.paint-stabilizer", "view.zoom-in", "view.zoom-out"]),
    );
  });

  it("have unique ids, among themselves and against every palette entry they are not", () => {
    expect(dupes(FEATURES.map((x) => x.f.id)), "two definitions share an id").toEqual([]);
    const paletteIds = palette().map((c) => c.id);
    for (const { f, file } of FEATURES) {
      if (!f.placement.commandPalette) {
        expect(paletteIds, `${f.id} (${file}) collides with a palette id`).not.toContain(f.id);
      }
    }
  });

  it("never claim the same shortcut twice", () => {
    expect(dupes(FEATURES.flatMap((x) => (x.f.shortcut ? [combo(x.f.shortcut)] : []))), "shortcut taken twice").toEqual([]);
  });

  it("placed in the palette ARE the palette entry, with its enabled state", () => {
    const placed = FEATURES.filter((x) => x.f.placement.commandPalette);
    expect(placed.length).toBeGreaterThan(0);
    const live = palette();
    const bare = buildPaletteCommands({ photoCount: 1 }); // no session handlers yet
    for (const { f } of placed) {
      const entry = live.find((c) => c.id === f.id);
      expect(entry, `${f.id} has no palette entry`).toBeDefined();
      expect({ ...entry, run: undefined, disabled: undefined }).toMatchObject({
        label: f.label,
        icon: f.icon,
        shortcut: f.shortcut,
        group: f.placement.commandPalette!.group,
        keywords: [...f.placement.commandPalette!.keywords],
      });
      expect(entry!.disabled, `${f.id} enabled with its handlers`).toBe(false);
      expect(bare.find((c) => c.id === f.id)!.disabled, `${f.id} disabled without them`).toBe(true);
    }
  });

  it("with a setting: the field exists and its shipped default is one of the options", () => {
    for (const { f } of FEATURES.filter((x) => x.f.setting)) {
      const { field, options } = f.setting!;
      expect(Object.keys(defaultToolSettings), `${f.id}: unknown field ${field}`).toContain(field);
      const shipped = (defaultToolSettings as unknown as Record<string, unknown>)[field];
      expect(options.map((o) => o.id), `${f.id}: default ${String(shipped)} is not an option`).toContain(shipped);
      expect(dupes(options.map((o) => o.id)), `${f.id}: repeated option`).toEqual([]);
    }
  });
});

describe("the command palette", () => {
  it("has unique ids (recentCommands persists them)", () => {
    expect(dupes(palette().map((c) => c.id))).toEqual([]);
  });

  it("never shows one shortcut on two entries", () => {
    expect(dupes(palette().flatMap((c) => (c.shortcut ? [combo(c.shortcut)] : [])))).toEqual([]);
  });
});

// A hint that names a key nothing binds is a lie on every surface that prints
// it. The binding lives in useKeyboardShortcuts; press the hint and see it
// arrive. A new definition with a shortcut must be added here, which is the
// point: its author proves the key works.
const BOUND_TO: Record<string, "onUndo" | "onRedo" | "onZoomIn" | "onZoomOut"> = {
  "action.undo": "onUndo",
  "action.redo": "onRedo",
  "view.zoom-in": "onZoomIn",
  "view.zoom-out": "onZoomOut",
};

/** The key's `code` as a US keyboard sends it: letters are KeyX, and the two
 *  zoom keys are Equal and Minus (useKeyboardShortcuts binds them by code). */
const CODE: Record<string, string> = { "=": "Equal", "-": "Minus" };

describe("shortcut hints reach their binding", () => {
  const withShortcut = FEATURES.filter((x) => x.f.shortcut);

  it("every definition with a shortcut is proven below", () => {
    expect(withShortcut.map((x) => x.f.id).filter((id) => !(id in BOUND_TO))).toEqual([]);
  });

  for (const { f } of withShortcut) {
    it(`${f.shortcut} → ${f.label}`, () => {
      const handlers = { onUndo: vi.fn(), onRedo: vi.fn(), onZoomIn: vi.fn(), onZoomOut: vi.fn() };
      const host = document.createElement("div");
      document.body.appendChild(host);
      const root = createRoot(host);
      const Harness = () => {
        useKeyboardShortcuts({
          ...handlers,
          onExport: vi.fn(),
          onDeleteAll: vi.fn(),
          onAdjustBrushSize: vi.fn(),
          setShowUpload: vi.fn(),
          setShowTools: vi.fn(),
          setShowGallery: vi.fn(),
          setShowHistory: vi.fn(),
          setShowShortcutModal: vi.fn(),
        });
        return null;
      };
      act(() => root.render(React.createElement(Harness)));
      const parts = f.shortcut!.split("+");
      const key = parts.at(-1)!;
      const shift = parts.includes("Shift");
      act(() => {
        window.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: shift ? key.toUpperCase() : key.toLowerCase(),
            code: CODE[key] ?? `Key${key.toUpperCase()}`,
            ctrlKey: parts.includes("Ctrl"),
            shiftKey: shift,
            altKey: parts.includes("Alt"),
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      act(() => root.unmount());
      host.remove();
      const want = BOUND_TO[f.id]!;
      expect(handlers[want], `${f.shortcut} did not reach ${want}`).toHaveBeenCalledTimes(1);
      for (const [name, fn] of Object.entries(handlers)) if (name !== want) expect(fn).not.toHaveBeenCalled();
    });
  }
});
