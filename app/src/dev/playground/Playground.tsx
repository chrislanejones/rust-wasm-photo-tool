// The developer playground: real components, fixture state, no editor.
// Dev only: served at /playground.html by `pnpm dev:playground`, never built
// (vite builds index.html alone; scripts/gate/check-no-playground.mjs proves
// it against the build output).
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { resetPlaygroundState } from "./fixtures";
import {
  INITIAL,
  LABS,
  MENU_TILES,
  PANELS,
  PANEL_WIDTHS,
  firstFixture,
  fixturesFor,
  type PlaygroundState,
} from "./model";
import { BrushLab } from "./labs/BrushLab";
import { PanelLab } from "./labs/PanelLab";
import { MenuLab } from "./labs/MenuLab";
import { VoiceLab } from "./labs/VoiceLab";
import { GalleryLab } from "./labs/GalleryLab";

function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-text-secondary">{label}</span>
      <select
        aria-label={label}
        className="rounded-md border border-border bg-bg-secondary px-2 py-1"
        value={String(value)}
        onChange={(e) => onChange(options.find((o) => String(o) === e.target.value) as T)}
      >
        {options.map((o) => (
          <option key={String(o)} value={String(o)}>
            {String(o)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Playground({ initial = INITIAL }: { initial?: PlaygroundState }) {
  const [s, setS] = useState<PlaygroundState>(initial);
  const [log, setLog] = useState<string[]>([]);
  // Bumped by Reset: remounts the lab, so its own state starts over too.
  const [generation, setGeneration] = useState(0);
  const set = (patch: Partial<PlaygroundState>) => setS((prev) => ({ ...prev, ...patch }));
  const append = useCallback((line: string) => setLog((l) => [...l, line]), []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", s.theme === "dark");
    root.style.colorScheme = s.theme;
  }, [s.theme]);

  const reset = () => {
    resetPlaygroundState();
    setS({ ...initial });
    setLog([]);
    setGeneration((g) => g + 1);
  };

  const fixtures = Object.keys(fixturesFor(s.lab));
  const labKey = `${generation}:${s.lab}:${s.fixture}:${s.panel}:${s.tile}`;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-bg-primary text-text-primary">
        <header className="flex flex-wrap items-center gap-4 border-b border-border px-4 py-3">
          <h1 className="text-base font-semibold">Image Horse playground</h1>
          <nav className="flex gap-1" aria-label="Labs">
            {LABS.map((lab) => (
              <Button
                key={lab}
                variant={s.lab === lab ? "default" : "secondary"}
                aria-pressed={s.lab === lab}
                onClick={() => set({ lab, fixture: firstFixture(lab) })}
              >
                {lab} Lab
              </Button>
            ))}
          </nav>
          <Select label="Fixture" value={s.fixture} options={fixtures} onChange={(fixture) => set({ fixture })} />
          <Select label="Theme" value={s.theme} options={["dark", "light"] as const} onChange={(theme) => set({ theme })} />
          <Button variant="secondary" onClick={reset}>
            Reset
          </Button>
          <span
            className="ml-auto rounded-md border border-amber-500/60 bg-amber-500/10 px-2 py-1 text-xs"
            data-testid="mock-engine-badge"
          >
            Mock engine: no WASM, no saved data, no microphone. Pixels are verified by the engine and browser specs.
          </span>
        </header>

        <main className="grid gap-6 p-6 md:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="space-y-4" aria-label={`${s.lab} Lab`}>
            {s.lab !== "Menu" && s.lab !== "Voice" && s.lab !== "Gallery" && (
              <div className="flex flex-wrap gap-4">
                {s.lab === "Panel" && (
                  <Select label="Panel" value={s.panel} options={PANELS} onChange={(panel) => set({ panel })} />
                )}
                <Select label="Width" value={s.width} options={PANEL_WIDTHS} onChange={(width) => set({ width })} />
                {s.lab === "Panel" && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={s.disabled} onChange={(e) => set({ disabled: e.target.checked })} />
                    Disabled
                  </label>
                )}
              </div>
            )}
            {s.lab === "Menu" && (
              <Select label="Tile" value={s.tile} options={MENU_TILES} onChange={(tile) => set({ tile })} />
            )}
            <div key={labKey}>
              {s.lab === "Brush" && <BrushLab fixture={s.fixture} log={append} width={s.width} disabled={false} />}
              {s.lab === "Panel" && (
                <PanelLab fixture={s.fixture} log={append} width={s.width} disabled={s.disabled} panel={s.panel} />
              )}
              {s.lab === "Menu" && <MenuLab fixture={s.fixture} log={append} tile={s.tile} />}
              {s.lab === "Voice" && <VoiceLab fixture={s.fixture} log={append} />}
              {s.lab === "Gallery" && <GalleryLab fixture={s.fixture} log={append} />}
            </div>
          </section>

          <aside className="space-y-2" aria-label="Action log">
            <h2 className="text-sm font-semibold">Action log</h2>
            <ol data-testid="action-log" className="space-y-1 font-mono text-xs text-text-secondary">
              {log.length === 0 && <li>Nothing yet.</li>}
              {log.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </aside>
        </main>
      </div>
    </TooltipProvider>
  );
}
