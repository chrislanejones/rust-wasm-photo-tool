// Panels the Panel Lab finds on its own: a folder under src/features/ (or
// src/dev/) holding a `*.feature.ts` whose definition has a panel placement,
// and a `*Panel.tsx` beside it. That is exactly what `pnpm create:feature
// --type panel` writes, so a new panel is in the lab the moment it exists,
// with nothing to register.
//
// Definitions load eagerly (plain objects); a panel module loads only when
// its folder pairs with one, and only when the lab shows it.
import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { FeatureDefinition } from "@/features/registry/defineFeature";

type PanelComponent = ComponentType<{ disabled?: boolean }>;

const definitions = import.meta.glob<Record<string, unknown>>(
  ["/src/features/*/*.feature.ts", "/src/dev/*/*.feature.ts"],
  { eager: true },
);
const panelModules = import.meta.glob<Record<string, unknown>>(["/src/features/*/*Panel.tsx", "/src/dev/*/*Panel.tsx"]);

const folderOf = (path: string) => path.slice(0, path.lastIndexOf("/"));

export interface DiscoveredPanel {
  label: string;
  Component: LazyExoticComponent<PanelComponent>;
}

export const DISCOVERED_PANELS: DiscoveredPanel[] = Object.entries(definitions).flatMap(([path, mod]) => {
  const feature = Object.values(mod).find(
    (v): v is FeatureDefinition => typeof v === "object" && v !== null && "placement" in v && "label" in v,
  );
  if (!feature?.placement.panel) return [];
  const panelPath = Object.keys(panelModules).find((p) => folderOf(p) === folderOf(path));
  if (!panelPath) return [];
  const Component = lazy(async () => {
    const m = await panelModules[panelPath]!();
    const found = Object.entries(m).find(([name, v]) => name.endsWith("Panel") && typeof v === "function");
    if (!found) throw new Error(`${panelPath} exports no *Panel component`);
    return { default: found[1] as PanelComponent };
  });
  return [{ label: feature.label, Component }];
});
