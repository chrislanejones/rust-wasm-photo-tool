// A Tools panel's one-click actions, as seen from the canvas context menu
// (Night 4). The generalised `ocrSession.ts`.
//
// The menu must run THE PANEL'S OWN handler — its gates and toasts (the
// v9.85 key-icon design: pressable, and pressing explains), its job, its
// undo boundary — never a second copy. So a panel publishes its buttons
// here, under its registry key (`enhance/ai`), while it is mounted, and
// clears them on unmount. The menu reads what is published and calls `run`.
// Nothing is called on open; a shut panel publishes nothing, and the menu
// then offers "Open … settings" instead.
import { useEffect, useRef } from "react";
import { create } from "zustand";

export interface PanelAction {
  id: string;
  label: string;
  /** Present exactly when the button is shown but cannot run. */
  disabledReason?: string;
  /** Paid / online — the gold key. Pressable; the handler explains. */
  pro?: boolean;
  run: () => void;
}

interface PanelActionsState {
  byKey: Record<string, readonly PanelAction[]>;
  set: (key: string, actions: readonly PanelAction[] | null) => void;
}

export const usePanelActionsStore = create<PanelActionsState>()((set) => ({
  byKey: {},
  set: (key, actions) =>
    set((s) => {
      const byKey = { ...s.byKey };
      if (actions) byKey[key] = actions;
      else delete byKey[key];
      return { byKey };
    }),
}));

/** Publish `actions` under `key` (a registry sub-tool key) while mounted, or
 *  nothing when `key` is null. Re-published only when what the menu SHOWS
 *  changes (ids, labels, reasons); `run` always reaches the latest closure. */
export function usePublishPanelActions(key: string | null, actions: readonly PanelAction[]) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  const shape = actions.map((a) => `${a.id}\u0001${a.label}\u0001${a.disabledReason ?? ""}\u0001${a.pro ? 1 : 0}`).join("\u0002");
  const setActions = usePanelActionsStore((s) => s.set);
  useEffect(() => {
    if (!key) return;
    setActions(
      key,
      latest.current.map((a) => ({
        ...a,
        run: () => latest.current.find((x) => x.id === a.id)?.run(),
      })),
    );
    return () => setActions(key, null);
    // `shape` stands in for `actions`: a new array every render must not
    // re-publish, only a change the menu would show.
  }, [key, shape, setActions]);
}
