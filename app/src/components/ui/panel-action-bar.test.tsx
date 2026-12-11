// @vitest-environment jsdom
//
// The commit-at-the-foot marker (UI Refinement closeout, 12-10-2026; ADR-056
// amendment). Pinned here: `foot` puts ONE `data-panel-foot` on the bar's
// outermost element (the reason wrapper when there is a reason, so the reason
// moves with its button), nothing without it, and PanelFoot marks any other
// commit row. Where the row lands is geometry: e2e/panel-commit-foot.spec.ts.
import { describe, it, expect, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PANEL_FOOT_ATTR, PanelAction, PanelActionBar, PanelFoot } from "./panel-action-bar";

afterEach(cleanup);

const marked = (c: HTMLElement) => c.querySelectorAll(`[${PANEL_FOOT_ATTR}]`);

describe("PanelActionBar foot", () => {
  it("is inline by default: no marker", () => {
    const { container } = render(
      <PanelActionBar>
        <PanelAction>Apply</PanelAction>
      </PanelActionBar>,
    );
    expect(marked(container)).toHaveLength(0);
  });

  it("marks the bar itself when it has no reason", () => {
    const { container } = render(
      <PanelActionBar foot>
        <PanelAction>Apply</PanelAction>
      </PanelActionBar>,
    );
    expect(marked(container)).toHaveLength(1);
    expect(marked(container)[0]).toBe(container.firstElementChild);
  });

  it("marks the wrapper when there is a reason, so the reason travels with the button", () => {
    const { container } = render(
      <PanelActionBar foot reason="Drag a crop box first.">
        <PanelAction disabled>Apply Crop</PanelAction>
      </PanelActionBar>,
    );
    expect(marked(container)).toHaveLength(1);
    const foot = marked(container)[0];
    expect(foot).toBe(container.firstElementChild);
    expect(foot.textContent).toContain("Drag a crop box first.");
    // The reason still describes the dead button.
    const button = screen.getByRole("button", { name: "Apply Crop" });
    expect(button.getAttribute("aria-describedby")).toBeTruthy();
  });

  it("PanelFoot marks any other commit row", () => {
    const { container } = render(
      <PanelFoot className="pt-panel">
        <button type="button">Apply</button>
      </PanelFoot>,
    );
    expect(marked(container)).toHaveLength(1);
    expect(marked(container)[0].className).toBe("pt-panel");
  });
});
