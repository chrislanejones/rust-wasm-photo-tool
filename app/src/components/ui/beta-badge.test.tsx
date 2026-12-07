// @vitest-environment jsdom
//
// The shared "Beta" pill: token colors only, and a button that wears it is
// named "<label> (Beta)" exactly once.
import { render, screen } from "@testing-library/react";
import { Mic } from "lucide-react";
import { describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BetaBadge, betaName } from "./beta-badge";
import { IconButton } from "./icon-button";
import { ToggleButtonGroup } from "./toggle-button-group";

describe("BetaBadge", () => {
  it("renders 'Beta' in theme-token classes, no raw colors", () => {
    render(<BetaBadge />);
    const b = screen.getByText("Beta");
    expect(b.className).toContain("bg-theme-primary-strong");
    expect(b.className).toContain("text-bg-elevated");
    expect(b.className).not.toMatch(/#[0-9a-f]{3,8}|rgb\(|\[color/i);
  });

  it("betaName says it once", () => {
    expect(betaName("Voice")).toBe("Voice (Beta)");
  });

  it("a labeled group button with `beta` is named 'Voice (Beta)', and shows the pill", () => {
    render(
      <TooltipProvider>
        <ToggleButtonGroup
          mode="toggle"
          items={[{ key: "V", icon: Mic, label: "Voice", beta: true, active: false, onToggle: () => {} }]}
        />
      </TooltipProvider>,
    );
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    expect(btn.textContent).toContain("Beta");
    expect(screen.queryByRole("button", { name: /Beta.*Beta/ })).toBeNull();
  });

  it("an icon-only group button with `beta` is named 'Voice (Beta)', with the pill on its corner", () => {
    render(
      <TooltipProvider>
        <ToggleButtonGroup
          mode="toggle"
          compact
          items={[{ key: "V", icon: Mic, label: "Voice", beta: true, active: false, onToggle: () => {} }]}
        />
      </TooltipProvider>,
    );
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    expect(btn.querySelector("[data-beta-badge]")).not.toBeNull();
  });

  it("an IconButton with `beta` is named 'Voice (Beta)', with the pill on its corner", () => {
    render(<IconButton icon={Mic} label="Voice" beta />);
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    expect(btn.querySelector("[data-beta-badge]")?.getAttribute("aria-hidden")).toBe("true");
  });
});
