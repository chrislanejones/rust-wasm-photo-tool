// @vitest-environment jsdom
// The canvas menu and the shortcuts dialog on a Mac: the label a Mac keyboard
// prints (⇧⌘C, not Ctrl+Shift+C). `@/lib/platform` is mocked to a Mac; the
// mapping itself is pinned in lib/platform.test.ts.
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Copy, Undo2 } from "lucide-react";

vi.mock("@/lib/platform", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/platform")>();
  return {
    ...real,
    isMac: true,
    shortcutLabel: (label: string, mac = true) => real.shortcutLabel(label, mac),
    shortcutKeys: (keys: readonly string[], mac = true) => real.shortcutKeys(keys, mac),
  };
});

import { MenuCommand, MenuToolButton } from "./menuControls";
import { ShortcutModal } from "@/components/ShortcutModal";

describe("shortcut labels on a Mac", () => {
  it("a canvas-menu command shows ⇧⌘C, and Undo's hover text is ⌘Z", () => {
    render(<MenuCommand icon={Copy} label="Copy to Clipboard" shortcut="Ctrl+Shift+C" onSelect={() => {}} />);
    const row = screen.getByRole("button", { name: /Copy to Clipboard/ });
    expect(row.textContent).toContain("⇧⌘C");
    expect(row.textContent).not.toContain("Ctrl");
    render(<MenuToolButton icon={Undo2} label="Undo" shortcut="Ctrl+Z" onClick={() => {}} />);
    expect(screen.getByRole("button", { name: /Undo/ }).getAttribute("title")).toBe("⌘Z");
  });

  it("the shortcuts dialog prints Mac keycaps, no '+', and ⌘← for browser Back", () => {
    render(<ShortcutModal open onClose={() => {}} />);
    const row = (action: string) => screen.getByText(action).closest(".shortcut-row") as HTMLElement;
    const caps = (action: string) =>
      Array.from(row(action).querySelectorAll("kbd")).map((k) => k.textContent);
    expect(caps("Undo")).toEqual(["⌘", "Z"]);
    expect(caps("Bring Shape to Front")).toEqual(["⌥", "⇧", "⌘", "↑"]);
    expect(caps("Command Palette")).toEqual(["⌥", ","]);
    expect(caps("Previous Tool (browser Back)")).toEqual(["⌘", "←"]);
    expect(row("Undo").querySelector(".shortcut-plus")).toBeNull();
  });
});
