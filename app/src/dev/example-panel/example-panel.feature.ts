// Example Panel: a Tools panel. Scaffolded by `pnpm create:feature`.
//
// Its shared metadata (name, icon, where it appears) lives here, and every
// surface that shows it imports this (features/registry/defineFeature.ts).
// registry.test.ts finds this file by its name: there is nothing to register.
//
// Before it ships, its words move to shared/i18n/editor/ and are read as they
// are shown: `get label() { return t("…"); }` (lib/i18n.ts).
import { SlidersHorizontal } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";

export const examplePanelFeature = defineFeature({
  id: "panel.example-panel",
  label: "Example Panel",
  icon: SlidersHorizontal,
  placement: { panel: {} },
});
