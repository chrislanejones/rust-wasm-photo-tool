import { useEffect, useRef } from "react";
import type { HistoryEntry } from "@/hooks/useCloneStamp";

/** History's current step stays in view: an undo, a redo or a new step moves
 *  it, and a resize that shortens the section can leave it below the rows you
 *  can see. Only the list's own scroll moves (never the page or the body),
 *  and only when the step is not already whole in view. A new step at the
 *  step limit moves neither the position nor the length (the oldest step
 *  goes), so the live state's identity (`historyNode`) is a dependency too; a
 *  re-render that changed none of them leaves a list the user scrolled where
 *  it is. `open` re-runs it when the History section mounts. Returns the ref
 *  for the list element. */
export function useCurrentStepInView(
  history: readonly HistoryEntry[],
  historyNode: number | undefined,
  open: boolean,
) {
  const listRef = useRef<HTMLDivElement>(null);
  const currentStep = history.findIndex((e) => e.type === "current");
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const reveal = () => {
      const row = list.querySelector<HTMLElement>('[aria-current="step"]');
      if (!row) return;
      const l = list.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      if (r.top < l.top) list.scrollTop -= l.top - r.top + 6;
      else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom + 6;
    };
    reveal();
    const ro = new ResizeObserver(reveal);
    ro.observe(list);
    return () => ro.disconnect();
  }, [currentStep, history.length, historyNode, open]);
  return listRef;
}
