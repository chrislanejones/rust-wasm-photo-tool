import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { GitBranch } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { OWNS_ESCAPE_ATTR, OWNS_LIST_KEYS_ATTR } from "@/lib/ownsKeys";
import { TinyNumberBox } from "@/components/ui/tiny-number-box";
import { useHistoryBranchStore } from "@/stores/useHistoryBranchStore";
import type { HistoryBranch } from "@/lib/historyForks";
import { t as tNow, useT } from "@/lib/i18n";
import { stepName } from "@/features/history/stepName";

/** What a screen reader says for a row: "Branch 2, Noir, 3 steps". Not where
 *  it forks: the engine's branch list doesn't carry that (12-20-2026). */
function branchName(b: HistoryBranch, i: number): string {
  return tNow(b.nested ? "canvas.branches.nameNested" : "canvas.branches.name", {
    number: i + 1,
    step: stepName(b.label),
    count: b.steps,
  });
}

/**
 * Beta "history forks" (ADR-086): the timelines you undid and then edited
 * away from, listed under History in the Review panel.
 *
 * Renders NOTHING when there are no branches, which is always with the Beta
 * off and most of the time with it on. Not a fifth panel section, because it
 * is not a fifth kind of thing: it is history, on a path you walked away from.
 *
 * Keyboard (ADR-113 §5.4): the list is ONE tab stop. Arrow Up/Down move
 * through the branches, Home/End go to the ends (no wrap), Enter/Space open
 * one, Delete/Backspace forget it, Escape leaves for the canvas. Each row is
 * named "Branch N, <last thing done>, K steps", and opening one is said in a
 * polite live region. Opening swaps the rows (the branch becomes the live
 * timeline, the one left becomes a branch), so focus goes back to the same
 * place in the list rather than to the page.
 *
 * With the undo budget full on a photo reopened from its log, opening one
 * drops the oldest undo steps, so it asks first, with how many.
 */
export function HistoryBranches() {
  const t = useT();
  const branches = useHistoryBranchStore((s) => s.branches);
  const actions = useHistoryBranchStore((s) => s.actions);
  const [active, setActive] = useState(0);
  const [said, setSaid] = useState("");
  /** The branch waiting for an answer, and the undo steps taking it drops. */
  const [asking, setAsking] = useState<{ branch: HistoryBranch; at: number; drops: number; fromRow: boolean } | null>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const refocus = useRef(false);
  // An action changed the list and the engine's new list hasn't arrived yet.
  const listOwed = useRef(false);

  const stop = Math.min(active, Math.max(branches.length - 1, 0));

  // After an open (or a forget) from the keyboard the row under focus is gone:
  // put focus back on the row now at the same place.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    rowRefs.current[stop]?.focus();
  }, [branches, stop]);
  useEffect(() => {
    listOwed.current = false;
  }, [branches]);

  if (branches.length === 0 || !actions) return null;

  const focusRow = (i: number) => {
    const to = Math.max(0, Math.min(i, branches.length - 1));
    setActive(to);
    rowRefs.current[to]?.focus();
  };

  const onRow = () => rowRefs.current.includes(document.activeElement as HTMLDivElement);

  /** Run a row's action. True when it changed the list; when it did not (an
   *  open text's typing was what the press closed), no focus move is owed,
   *  unless an earlier press changed the list and its new rows are still to
   *  come (a second Enter before they land finds the branch already gone). */
  const act = async (action: Promise<boolean>, fromRow = onRow()) => {
    let changed = false;
    refocus.current = fromRow;
    try {
      changed = await action;
    } finally {
      if (changed) listOwed.current = true;
      else if (!listOwed.current) refocus.current = false;
    }
    return changed;
  };

  const take = async (b: HistoryBranch, i: number, fromRow: boolean) => {
    if (await act(actions.restore(b.id), fromRow)) {
      setSaid(t("canvas.branches.opened", { branch: branchName(b, i) }));
    }
  };

  const open = async (b: HistoryBranch, i: number) => {
    const fromRow = onRow();
    const drops = await actions.drops(b.id);
    if (drops === null) return;
    if (drops > 0) setAsking({ branch: b, at: i, drops, fromRow });
    else await take(b, i, fromRow);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // Escape from anywhere in the list, a ✕ included: the list owns Escape,
    // so the canvas's handlers stand back and nothing else would answer it.
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      document.getElementById("main-canvas")?.focus();
      return;
    }
    const i = rowRefs.current.indexOf(e.target as HTMLDivElement);
    if (i < 0) return; // any other key on a row's ✕ is the ✕'s own
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: branches.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      focusRow(to);
    }
  };

  return (
    <div className="history-branches flex min-h-0 flex-col border-t border-border" data-testid="history-branches">
      <div className="review-section-head text-theme-muted-foreground">
        <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="review-section-name" id="history-branches-heading">
          {t("canvas.branches.title")}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <TinyNumberBox>{branches.length}</TinyNumberBox>
        </div>
      </div>
      {/* Height-capped in styles.css (`.history-branches .history-list`) so
          the linear list above is never pushed off screen. */}
      <div
        className="history-list"
        role="group"
        aria-label={t("canvas.branches.list")}
        // The list's, not the canvas's: its capture-phase keys run first, and
        // would move, delete or drop a picked shape. (Enter: Review owns it.)
        {...{ [OWNS_LIST_KEYS_ATTR]: "", [OWNS_ESCAPE_ATTR]: "" }}
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          const i = rowRefs.current.indexOf(e.target as HTMLDivElement);
          if (i >= 0 && i !== active) setActive(i);
        }}
      >
        {branches.map((b, i) => {
          const step = stepName(b.label);
          return (
            <ReselectBar
              key={b.id}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
              type="redo"
              split
              // The visible step count says "N steps" in the name instead.
              index={<span aria-hidden="true">{b.steps}</span>}
              // Named by its text, one hidden span: "Branch 2, Noir, 3 steps".
              // One span, because a browser puts a space at each hidden
              // span's edge ("Noir , 3 steps"). The visible label is in the
              // name, so what a voice user reads is what they can say.
              label={
                <>
                  <span aria-hidden="true">{step}</span>
                  <span className="sr-only">{branchName(b, i)}</span>
                </>
              }
              tabIndex={i === stop ? 0 : -1}
              onSelect={() => void open(b, i)}
              onDelete={() => void act(actions.forget(b.id))}
              deleteLabel={t("canvas.branches.forget", { number: i + 1 })}
              title={t(b.nested ? "canvas.branches.goToNested" : "canvas.branches.goTo", { step, count: b.steps })}
            />
          );
        })}
      </div>
      <span className="sr-only" role="status" aria-live="polite" data-testid="history-branches-status">
        {said}
      </span>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(on) => {
          if (!on) setAsking(null);
        }}
        title={t("canvas.branches.drops.title")}
        cancelLabel={t("canvas.branches.drops.cancel")}
        confirmLabel={t("canvas.branches.drops.take")}
        tone="destructive"
        onConfirm={() => {
          setAsking(null);
          if (asking) void take(asking.branch, asking.at, asking.fromRow);
        }}
      >
        {asking && t("canvas.branches.drops.body", { count: asking.drops })}
      </ConfirmDialog>
    </div>
  );
}
