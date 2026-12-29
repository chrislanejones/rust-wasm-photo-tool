// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HistoryBranches } from "./HistoryBranches";
import { useHistoryBranchStore } from "@/stores/useHistoryBranchStore";
import type { HistoryBranch } from "@/lib/historyForks";

// The Time Machine list from the keyboard and a screen reader (ADR-113 §5.4,
// one of the four conditions for taking History forks off Beta). The rows are
// named without the fork step: the engine's branch list doesn't say where a
// branch forks (Chris, 12-20).

const branch = (id: number, label: string, steps: number, nested = false): HistoryBranch => ({
  id,
  label,
  steps,
  bytes: 1,
  nested,
});

const THREE = [branch(7, "Vivid", 1), branch(9, "Noir", 3), branch(12, "Crop", 2, true)];

let drops: ReturnType<typeof vi.fn>;
let restore: ReturnType<typeof vi.fn>;
let forget: ReturnType<typeof vi.fn>;

function setup(branches: HistoryBranch[] = THREE, dropped: number | null = 0) {
  drops = vi.fn(async () => dropped);
  restore = vi.fn(async () => true);
  forget = vi.fn(async () => true);
  useHistoryBranchStore.setState({ branches, actions: { drops, restore, forget } });
  return render(
    <>
      <main id="main-canvas" tabIndex={-1} aria-label="Image canvas" />
      <HistoryBranches />
    </>,
  );
}

const rows = () => screen.getAllByRole("button", { name: /^Branch \d/ });

beforeEach(() => cleanup());
afterEach(() => useHistoryBranchStore.setState({ branches: [], actions: null }));

describe("the Time Machine list names each branch", () => {
  it("as 'Branch N, what was done last, K steps'", () => {
    setup();
    for (const name of [
      "Branch 1, Vivid, 1 step",
      "Branch 2, Noir, 3 steps",
      "Branch 3, Crop, 2 steps, branched off another timeline",
    ]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    expect(rows()).toHaveLength(3);
  });

  it("the ✕ is not inside the row's button (axe nested-interactive)", () => {
    setup();
    for (const r of rows()) expect(r.querySelector("button")).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Forget Branch/ })).toHaveLength(3);
  });

  it("the ✕ is still its own button, named for its branch", () => {
    setup();
    expect(screen.getByRole("button", { name: "Forget Branch 2" })).toBeTruthy();
  });
});

describe("the Time Machine list from the keyboard", () => {
  it("is one tab stop: the first branch, until another is focused", () => {
    setup();
    expect(rows().map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  });

  it("Arrow keys move through the branches, Home and End to the ends, no wrap", () => {
    setup();
    const r = rows();
    act(() => r[0].focus());
    fireEvent.keyDown(r[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows()[1]);
    expect(rows().map((x) => x.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(rows()[1], { key: "End" });
    expect(document.activeElement).toBe(rows()[2]);
    fireEvent.keyDown(rows()[2], { key: "ArrowDown" });
    expect(document.activeElement, "no wrap at the end").toBe(rows()[2]);
    fireEvent.keyDown(rows()[2], { key: "Home" });
    expect(document.activeElement).toBe(rows()[0]);
    fireEvent.keyDown(rows()[0], { key: "ArrowUp" });
    expect(document.activeElement, "no wrap at the start").toBe(rows()[0]);
  });

  it("Enter opens the focused branch", async () => {
    setup();
    act(() => rows()[0].focus());
    fireEvent.keyDown(rows()[0], { key: "ArrowDown" });
    await act(async () => void fireEvent.keyDown(rows()[1], { key: "Enter" }));
    expect(restore).toHaveBeenCalledWith(9);
  });

  it("Escape leaves the list for the canvas", () => {
    setup();
    act(() => rows()[1].focus());
    fireEvent.keyDown(rows()[1], { key: "Escape" });
    expect(document.activeElement).toBe(document.getElementById("main-canvas"));
  });

  // The ✕ is in the list, which owns Escape, so the canvas's own Escape
  // handlers stand back for it: the list has to answer it there too.
  it("Escape on a Forget button leaves the list for the canvas, and forgets nothing", () => {
    setup();
    const x = screen.getByRole("button", { name: "Forget Branch 2" });
    act(() => x.focus());
    fireEvent.keyDown(x, { key: "Escape" });
    expect(document.activeElement).toBe(document.getElementById("main-canvas"));
    expect(forget).not.toHaveBeenCalled();
  });

  it("Delete still forgets the focused branch", () => {
    setup();
    act(() => rows()[2].focus());
    fireEvent.keyDown(rows()[2], { key: "Delete" });
    expect(forget).toHaveBeenCalledWith(12);
  });
});

describe("opening a branch is announced", () => {
  it("in a polite live region, by the branch's name", async () => {
    setup();
    const live = screen.getByTestId("history-branches-status");
    expect(live.getAttribute("aria-live")).toBe("polite");
    expect(live.textContent).toBe("");
    act(() => rows()[1].focus());
    await act(async () => void fireEvent.keyDown(rows()[1], { key: "Enter" }));
    expect(live.textContent).toBe("Opened Branch 2, Noir, 3 steps. Where you were is kept as a timeline.");
  });

  it("from a click too", async () => {
    setup();
    await act(async () => void fireEvent.click(rows()[0]));
    expect(restore).toHaveBeenCalledWith(7);
    expect(screen.getByTestId("history-branches-status").textContent).toBe(
      "Opened Branch 1, Vivid, 1 step. Where you were is kept as a timeline.",
    );
  });

  it("focus stays in the list when the opened branch's row goes away", async () => {
    const { rerender } = setup();
    act(() => rows()[0].focus());
    fireEvent.keyDown(rows()[0], { key: "ArrowDown" });
    await act(async () => void fireEvent.keyDown(rows()[1], { key: "Enter" }));
    // The engine swaps them: branch 9 becomes live, the timeline left is a new branch 13.
    act(() => useHistoryBranchStore.setState({ branches: [THREE[0], THREE[2], branch(13, "Warm", 2)] }));
    rerender(
      <>
        <main id="main-canvas" tabIndex={-1} aria-label="Image canvas" />
        <HistoryBranches />
      </>,
    );
    expect(document.activeElement).toBe(rows()[1]);
    expect(rows().map((x) => x.tabIndex)).toEqual([-1, 0, -1]);
  });

  // A second Enter before the engine's list comes back finds the branch already
  // gone (false). It must not cancel the focus move the first one is owed.
  it("a second Enter that changes nothing keeps the first one's focus move", async () => {
    setup();
    restore.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    act(() => rows()[1].focus());
    await act(async () => void fireEvent.keyDown(rows()[1], { key: "Enter" }));
    await act(async () => void fireEvent.keyDown(rows()[1], { key: "Enter" }));
    expect(restore).toHaveBeenCalledTimes(2);
    act(() => useHistoryBranchStore.setState({ branches: [THREE[0], THREE[2], branch(13, "Warm", 2)] }));
    expect(document.activeElement).toBe(rows()[1]);
  });

  // A text being typed is what the press closes, and the engine can say the
  // branch is gone: either way nothing was opened (or forgotten).
  it.each(["Enter", "Delete"])("%s that changes nothing says nothing, and takes no focus later", async (key) => {
    setup();
    restore.mockResolvedValue(false);
    forget.mockResolvedValue(false);
    act(() => rows()[0].focus());
    await act(async () => void fireEvent.keyDown(rows()[0], { key }));
    expect(key === "Enter" ? restore : forget).toHaveBeenCalledWith(7);
    expect(screen.getByTestId("history-branches-status").textContent).toBe("");
    const canvas = document.getElementById("main-canvas")!;
    act(() => canvas.focus());
    act(() => useHistoryBranchStore.setState({ branches: [...THREE, branch(13, "Warm", 2)] }));
    expect(document.activeElement, "a later change of the list leaves focus alone").toBe(canvas);
  });
});

describe("taking a branch with the undo budget full", () => {
  const press = async (name: string | RegExp) => {
    await act(async () => fireEvent.click(screen.getByRole("button", { name })));
  };

  it("asks first, with the number of steps it drops", async () => {
    setup(THREE, 7);
    await press("Branch 2, Noir, 3 steps");
    expect(drops).toHaveBeenCalledWith(9);
    expect(screen.getByRole("dialog").textContent).toContain("This drops your 7 oldest undo steps.");
    expect(restore, "nothing moves before the answer").not.toHaveBeenCalled();
  });

  it("Cancel changes nothing", async () => {
    setup(THREE, 7);
    await press("Branch 2, Noir, 3 steps");
    await press("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(restore).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(3);
  });

  it("Take it opens the branch, as without the question", async () => {
    setup(THREE, 1);
    act(() => rows()[1].focus());
    await press("Branch 2, Noir, 3 steps");
    expect(screen.getByRole("dialog").textContent).toContain("This drops your 1 oldest undo step.");
    await press("Take it");
    expect(restore).toHaveBeenCalledExactlyOnceWith(9);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("history-branches-status").textContent).toContain("Opened Branch 2");
    // The engine's new list lands: focus is on the same place in it.
    act(() => useHistoryBranchStore.setState({ branches: [branch(7, "Vivid", 1), branch(20, "Warm", 1)] }));
    expect(document.activeElement).toBe(rows()[1]);
  });

  it("with room, goes at once", async () => {
    setup(THREE, 0);
    await press("Branch 1, Vivid, 1 step");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(restore).toHaveBeenCalledExactlyOnceWith(7);
  });

  it("a press spent closing an open text goes no further", async () => {
    setup(THREE, null);
    await press("Branch 1, Vivid, 1 step");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(restore).not.toHaveBeenCalled();
  });
});
