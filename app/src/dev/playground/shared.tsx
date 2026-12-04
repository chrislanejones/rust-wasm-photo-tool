// What every lab gets from the playground, and the sidebar shell the real
// Tools panel wraps its settings in (ToolsSidebar.tsx), so a panel is seen
// at the width and padding it ships with.
import type { ReactNode } from "react";

export function PanelFrame({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div
      data-testid="panel-frame"
      style={{ width }}
      className="rounded-xl bg-bg-secondary border border-border"
    >
      <div className="px-panel pt-panel pb-1.5 space-y-4">{children}</div>
    </div>
  );
}
