// @vitest-environment jsdom
//
// ReselectBar's `split` row (the ✕ and friends beside the row's button, not
// inside it) and its `editing` state (12-22-2026): while a row's name is being
// edited in place, the row is a text field, not a button, so the text box
// sits inside no button (axe nested-interactive). The Layers list renames this
// way.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { TooltipProvider } from "@/components/ui/tooltip";

const row = (props: Partial<Parameters<typeof ReselectBar>[0]> = {}) =>
  render(
    <TooltipProvider>
      <ReselectBar
        split
        label="Layer 2"
        title="Select Layer 2"
        onSelect={props.onSelect ?? (() => {})}
        onDelete={() => {}}
        deleteLabel="Delete Layer 2"
        {...props}
      />
    </TooltipProvider>,
  );

describe("ReselectBar split", () => {
  it("the row's button holds its words, and the ✕ beside it", () => {
    row();
    const button = screen.getByTitle("Select Layer 2");
    expect(button.getAttribute("role")).toBe("button");
    expect(button.getAttribute("tabindex")).toBe("0");
    const del = screen.getByRole("button", { name: "Delete Layer 2" });
    expect(button.contains(del)).toBe(false);
  });

  it("editing: no button round the text box, and keys on the row do nothing", () => {
    const onSelect = vi.fn();
    row({
      editing: true,
      onSelect,
      index: <input aria-label="Rename Layer 2" defaultValue="Layer 2" />,
    });
    const box = screen.getByRole("textbox", { name: "Rename Layer 2" });
    expect(box.closest('[role="button"]')).toBeNull();
    const main = box.closest(".reselect-bar-main")!;
    expect(main.getAttribute("tabindex")).toBeNull();
    fireEvent.keyDown(main, { key: "Enter" });
    expect(onSelect).not.toHaveBeenCalled();
    // The ✕ is still a control of its own.
    expect(screen.getByRole("button", { name: "Delete Layer 2" })).toBeTruthy();
  });
});
