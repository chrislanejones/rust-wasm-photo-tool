// Alt+T / Alt+G / Alt+R and the palette's three panel entries. The wide layout
// toggles a panel. The dock (BP_COMPACT and under) always shows one of the
// three as its tab, and never reads the show* flags, so there it picks the tab.
import { BP_COMPACT } from "@/lib/layout";
import { useUIStore, type MasterTab } from "@/stores/useUIStore";

export function togglePanel(tab: MasterTab): void {
  const ui = useUIStore.getState();
  if (typeof window !== "undefined" && window.innerWidth <= BP_COMPACT) ui.setMasterTab(tab);
  else if (tab === "tools") ui.setShowTools((v) => !v);
  else if (tab === "gallery") ui.setShowGallery((v) => !v);
  else ui.setShowHistory((v) => !v);
}
