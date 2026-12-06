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
    // A file exports each definition by name, or one list of them (the voice
    // file: its definitions are only ever used through VOICE_FEATURES).
    Object.entries(mod).flatMap(([name, v]) =>
      isDefinition(v)
        ? [{ file, name, f: v }]
        : Array.isArray(v)
          ? v.filter(isDefinition).map((f, i) => ({ file, name: `${name}[${i}]`, f }))
          : [],
    ),
).filter((e, i, all) => all.findIndex((o) => o.f === e.f) === i);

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
  it("are found (both pilots: the stabilizer, Undo and Redo)", () => {
    expect(FEATURES.map((x) => x.f.id).sort()).toEqual(
      expect.arrayContaining(["action.redo", "action.undo", "setting.paint-stabilizer"]),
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
const BOUND_TO: Record<string, "onUndo" | "onRedo"> = {
  "action.undo": "onUndo",
  "action.redo": "onRedo",
};

describe("shortcut hints reach their binding", () => {
  const withShortcut = FEATURES.filter((x) => x.f.shortcut);

  it("every definition with a shortcut is proven below", () => {
    expect(withShortcut.map((x) => x.f.id).filter((id) => !(id in BOUND_TO))).toEqual([]);
  });

  for (const { f } of withShortcut) {
    it(`${f.shortcut} → ${f.label}`, () => {
      const handlers = { onUndo: vi.fn(), onRedo: vi.fn() };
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
          onZoomIn: vi.fn(),
          onZoomOut: vi.fn(),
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
            code: `Key${key.toUpperCase()}`,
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

// Voice metadata (defineFeature.ts `voice`): what a definition is called out
// loud. The registry holds the words, the bounds and what the command needs;
// the command itself runs in features/voice/voiceActions.ts.
describe("definitions that can be said", () => {
  const said = FEATURES.filter((x) => x.f.voice);
  /** As the matcher reads a phrase: case and spacing do not make two. */
  const spoken = (alias: string) => alias.toLowerCase().replace(/\s+/g, " ").trim();

  it("exist, and every one of them is in the voice feature's match list", async () => {
    const { VOICE_FEATURES } = await import("@/features/voice/voiceCommands.feature");
    expect(said.length).toBeGreaterThan(0);
    expect(said.map((x) => x.f.id).sort()).toEqual(VOICE_FEATURES.map((f) => f.id).sort());
  });

  it("each has a handler, and no handler is left without a definition", async () => {
    const { VOICE_COMMAND_IDS } = await import("@/features/voice/voiceActions");
    expect(said.map((x) => x.f.id).sort()).toEqual([...VOICE_COMMAND_IDS].sort());
  });

  it("no phrase is claimed twice, by one definition or by two", () => {
    expect(dupes(said.flatMap((x) => x.f.voice!.aliases.map(spoken))), "voice phrase claimed twice").toEqual([]);
  });

  it("no phrase collides with the starter table (undo, zoom in, gallery…)", async () => {
    const { VOICE_PHRASES, normalizeTranscript } = await import("@/features/voice/matchVoiceCommand");
    const starter = new Set(Object.values(VOICE_PHRASES).flat().map(normalizeTranscript));
    for (const { f } of said) {
      for (const a of f.voice!.aliases) {
        expect(starter.has(normalizeTranscript(a.replace("{n}", "7"))), `${f.id}: "${a}" is a starter phrase`).toBe(false);
      }
    }
  });

  it("a phrase is lowercase words, with the number slot exactly when the command takes a number", () => {
    for (const { f } of said) {
      const v = f.voice!;
      expect(v.aliases.length, `${f.id}: no phrases`).toBeGreaterThan(0);
      for (const a of v.aliases) {
        expect(a, `${f.id}: "${a}"`).toMatch(/^[a-z0-9 ]+( \{n\}( [a-z ]+)?)?$|^\{n\}/);
        expect(a.split("{n}").length - 1, `${f.id}: "${a}" slots`).toBe(v.param ? 1 : 0);
      }
    }
  });

  it("bounds are whole numbers, in order, and the settings they move ship inside them", () => {
    const FIELD: Record<string, keyof typeof defaultToolSettings> = {
      "voice.brush-size": "brushSize",
      "voice.brush-opacity": "brushOpacity",
      "voice.brush-hardness": "brushHardness",
    };
    for (const { f } of said) {
      const p = f.voice!.param;
      if (!p) continue;
      expect(Number.isInteger(p.min) && Number.isInteger(p.max), `${f.id}: bounds`).toBe(true);
      expect(p.min, `${f.id}: min ≤ max`).toBeLessThanOrEqual(p.max);
      const field = FIELD[f.id];
      if (field) {
        const shipped = defaultToolSettings[field] as number;
        expect(shipped >= p.min && shipped <= p.max, `${f.id}: shipped default ${shipped} outside ${p.min}–${p.max}`).toBe(true);
      }
    }
  });

  it("declare only known requirements and confirmation classes", () => {
    for (const { f } of said) {
      for (const r of f.voice!.requires ?? []) expect(["ai", "online"], `${f.id}: requires ${r}`).toContain(r);
      if (f.voice!.confirm) expect(["destructive", "transmits"], `${f.id}`).toContain(f.voice!.confirm);
    }
  });

  it("keep the ids a saved phrase stores (never rename one)", () => {
    expect(said.map((x) => x.f.id).sort()).toEqual([
      "action.redo",
      "action.undo",
      "voice.brush-hardness",
      "voice.brush-opacity",
      "voice.brush-size",
      "voice.compare",
      "voice.go-offline",
      "voice.help",
      "voice.next-photo",
      "voice.prev-photo",
      "voice.zoom-reset",
    ]);
  });
});
