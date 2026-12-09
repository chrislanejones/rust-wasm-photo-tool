// @vitest-environment jsdom
//
// The shared scrub number field (Night 5): hover is cosmetic, a press only
// scrubs past 4px, a click types, Escape / cancel / lost capture / unmount
// restore, disabled edits nothing, and no NaN ever reaches onChange.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ScrubNumberField } from "./scrub-number-field";
import { draftState, resetStrokeGate, strokeActive } from "@/lib/strokeGate";
import { commitPendingEdits } from "@/lib/pendingEdits";

function Harness({
  initial = 20,
  min = 1,
  max = 50,
  step = 1,
  disabled = false,
  spy,
  commit,
}: {
  initial?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  spy: (v: number) => void;
  commit?: (v: number) => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <ScrubNumberField
      aria-label="Size"
      value={v}
      min={min}
      max={max}
      step={step}
      unit="px"
      disabled={disabled}
      onChange={(n) => {
        spy(n);
        setV(n);
      }}
      onCommit={commit}
    />
  );
}

const input = () => screen.getByRole("spinbutton", { name: "Size" }) as HTMLInputElement;
const box = () => input().closest("[data-scrub-field]") as HTMLElement;
const down = (x: number, id = 1) => fireEvent.pointerDown(box(), { pointerId: id, clientX: x, button: 0 });
const move = (x: number, id = 1) => fireEvent.pointerMove(box(), { pointerId: id, clientX: x });
const up = (x: number, id = 1) => fireEvent.pointerUp(box(), { pointerId: id, clientX: x });
/** jsdom has no PointerEvent constructor for this one; React reads pointerId. */
const lostCapture = (id: number) => {
  const e = new Event("lostpointercapture", { bubbles: true });
  Object.defineProperty(e, "pointerId", { value: id });
  return e;
};

describe("ScrubNumberField", () => {
  it("hover changes nothing", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    fireEvent.pointerEnter(box());
    fireEvent.pointerMove(box(), { pointerId: 1, clientX: 300 });
    fireEvent.pointerLeave(box());
    expect(spy).not.toHaveBeenCalled();
    expect(input().value).toBe("20");
  });

  it("under the 4px threshold a press is a click: it focuses the number for typing", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    down(100);
    move(103);
    up(103);
    expect(spy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input());
  });

  it("past it, a drag maps Δx from the start onto the step, clamped, and commits once", () => {
    const spy = vi.fn();
    const commit = vi.fn();
    render(<Harness spy={spy} commit={commit} />);
    down(100);
    move(110); // 1–50 ≈ 4.08px a step
    expect(input().value).toBe("22");
    move(90);
    expect(input().value).toBe("18");
    move(5000);
    expect(input().value).toBe("50");
    up(5000);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenLastCalledWith(50);
    expect(spy.mock.calls.every(([n]) => Number.isFinite(n))).toBe(true);
  });

  it("Escape mid-drag restores the start value", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    down(100);
    move(200);
    expect(input().value).not.toBe("20");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(input().value).toBe("20");
    up(200);
  });

  it("pointercancel and lost capture restore too", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    down(100);
    move(200);
    fireEvent.pointerCancel(box(), { pointerId: 1 });
    expect(input().value).toBe("20");
    down(100);
    move(200);
    fireEvent(box(), lostCapture(1));
    expect(input().value).toBe("20");
  });

  // CodeRabbit #553: a second finger on the same box neither takes over nor
  // cancels the first one's drag.
  it("one pointer owns the drag: another pointer's cancel and capture loss are ignored", () => {
    const spy = vi.fn();
    const commit = vi.fn();
    render(<Harness spy={spy} commit={commit} />);
    down(100, 1);
    move(110, 1);
    expect(input().value).toBe("22");
    down(300, 2); // ignored: pointer 1 owns it
    fireEvent.pointerCancel(box(), { pointerId: 2 });
    fireEvent(box(), lostCapture(2));
    expect(input().value).toBe("22");
    move(118, 1);
    expect(input().value).toBe("24");
    up(118, 1);
    expect(commit).toHaveBeenLastCalledWith(24);
  });

  // CodeRabbit #553: released while the number has focus, the drag is
  // accepted — the next Escape must not put the focus-time value back.
  it("a drag released while the number has focus is the new Escape baseline", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    act(() => input().focus());
    down(100);
    move(110);
    up(110);
    expect(input().value).toBe("22");
    const escape = fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("22");
    expect(escape).toBe(true); // not taken: the surface's Escape (closes the menu)
    expect(box().hasAttribute("data-number-draft")).toBe(false);
  });

  // CodeRabbit #553: Pins' Size (max 10) shows Pen's shared stroke width.
  // Tabbing through it untouched must not write 10 over a stored 20.
  it("blur leaves an untouched out-of-range value alone", () => {
    const spy = vi.fn();
    const commit = vi.fn();
    render(<Harness spy={spy} commit={commit} initial={20} max={10} />);
    act(() => input().focus());
    act(() => input().blur());
    expect(spy).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
    expect(input().value).toBe("20");
  });

  it("unmounting mid-drag puts the start value back", () => {
    const spy = vi.fn();
    const { unmount } = render(<Harness spy={spy} />);
    down(100);
    move(200);
    const last = spy.mock.calls.at(-1)![0];
    expect(last).not.toBe(20);
    unmount();
    expect(spy).toHaveBeenLastCalledWith(20);
  });

  it("typing: half-typed drafts never reach onChange; Enter commits; Escape restores the focus value", () => {
    const spy = vi.fn();
    const commit = vi.fn();
    render(<Harness spy={spy} commit={commit} min={-20} max={20} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "-" } });
    fireEvent.change(input(), { target: { value: "" } });
    expect(spy).not.toHaveBeenCalled();
    fireEvent.change(input(), { target: { value: "-7" } });
    expect(spy).toHaveBeenLastCalledWith(-7);
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("20");
    fireEvent.change(input(), { target: { value: "12" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(commit).toHaveBeenLastCalledWith(12);
    // Accepted: a following Escape no longer undoes it.
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("12");
  });

  // A typed value is previewed but not decided until Enter, blur or Escape:
  // autosave waits for it (lib/strokeGate), so a save never keeps a draft the
  // user then cancels.
  it("a typed draft holds autosave until Enter, Escape, blur or unmount decides it", () => {
    resetStrokeGate();
    const { unmount } = render(<Harness spy={vi.fn()} commit={vi.fn()} min={-20} max={20} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "-" } });
    expect(strokeActive(), "a half-typed draft previews nothing, so holds nothing").toBe(false);
    fireEvent.change(input(), { target: { value: "-7" } });
    expect(strokeActive(), "a previewed draft holds the gate").toBe(true);
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(strokeActive(), "Escape cancels it").toBe(false);
    fireEvent.change(input(), { target: { value: "12" } });
    expect(strokeActive()).toBe(true);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(strokeActive(), "Enter commits it").toBe(false);
    fireEvent.change(input(), { target: { value: "5" } });
    expect(strokeActive()).toBe(true);
    act(() => input().blur());
    expect(strokeActive(), "blur commits it").toBe(false);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "3" } });
    expect(strokeActive()).toBe(true);
    unmount();
    expect(strokeActive(), "unmounting mid-draft releases it").toBe(false);
  });

  // CodeRabbit #594: a typed value, then a drag of the box without leaving
  // it. The drag's release accepts a value, so it decides the draft too.
  it("an accepted drag releases a typed draft's hold", () => {
    resetStrokeGate();
    render(<Harness spy={vi.fn()} commit={vi.fn()} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "30" } });
    expect(draftState().open).toBe(true);
    down(100);
    move(110);
    up(110);
    expect(draftState().open, "the drag accepted a value").toBe(false);
  });

  it("a cancelled drag keeps the typed draft's hold", () => {
    resetStrokeGate();
    render(<Harness spy={vi.fn()} commit={vi.fn()} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "30" } });
    down(100);
    move(110);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(draftState().open, "the typed value is still undecided").toBe(true);
  });

  // CodeRabbit #594: leaving the page (or a photo switch) runs the pending
  // commits. The field's own draft is one, decided the way Enter decides it,
  // so a later Escape cannot undo a value history already holds.
  it("a pending-edit commit decides the draft like Enter", async () => {
    resetStrokeGate();
    const spy = vi.fn();
    const commit = vi.fn();
    render(<Harness spy={spy} commit={commit} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "30" } });
    await act(async () => { await commitPendingEdits(); });
    expect(commit).toHaveBeenLastCalledWith(30);
    expect(draftState().open, "decided, so released").toBe(false);
    spy.mockClear();
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value, "30 is the new Escape baseline").toBe("30");
    expect(spy, "Escape puts nothing back").not.toHaveBeenCalled();
    // And it is no longer registered: a second round commits nothing.
    commit.mockClear();
    await act(async () => { await commitPendingEdits(); });
    expect(commit).not.toHaveBeenCalled();
  });

  it("an out-of-range draft is clamped on blur; garbage keeps the value", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "999" } });
    expect(spy).not.toHaveBeenCalled(); // not live: out of range
    act(() => input().blur());
    expect(input().value).toBe("50");
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "" } });
    act(() => input().blur());
    expect(input().value).toBe("50");
  });

  it("decimal steps scrub and type on the grid", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} initial={0.5} min={0} max={1} step={0.1} />);
    down(100);
    move(140); // 10 steps → 8px a step at most: +5 steps
    expect(input().value).toBe("1");
    up(140);
    act(() => input().focus());
    fireEvent.change(input(), { target: { value: "0.33" } });
    expect(spy).toHaveBeenLastCalledWith(0.3);
  });

  it("disabled: no pointer and no key edits", () => {
    const spy = vi.fn();
    render(<Harness spy={spy} disabled />);
    down(100);
    move(300);
    up(300);
    expect(spy).not.toHaveBeenCalled();
    expect(input().disabled).toBe(true);
  });
});
