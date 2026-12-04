// @vitest-environment jsdom
//
// Example Panel: the row is named by the feature's definition, a choice lights
// when picked, and the disabled panel says why.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { examplePanelFeature } from "./example-panel.feature";
import { ExamplePanel } from "./ExamplePanel";

const renderPanel = (disabled = false) =>
  render(<ExamplePanel disabled={disabled} />, { wrapper: TooltipProvider });

it("is named by its definition, and a picked choice lights", () => {
  renderPanel();
  const group = screen.getByRole("radiogroup", { name: examplePanelFeature.label });
  const second = screen.getByRole("radio", { name: "Second" });
  expect(second.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(second);
  expect(second.getAttribute("aria-checked")).toBe("true");
  expect(group).toBeTruthy();
});

it("disabled: no choice can be picked, and it says why", () => {
  renderPanel(true);
  for (const radio of screen.getAllByRole("radio")) expect(radio).toHaveProperty("disabled", true);
  expect(screen.getByText("Open a photo first")).toBeTruthy();
});
