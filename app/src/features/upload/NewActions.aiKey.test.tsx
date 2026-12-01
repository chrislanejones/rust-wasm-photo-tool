// @vitest-environment jsdom
//
// Create AI Image keeps the key-icon design with online features off (Chris,
// 12-01-2026): the tile stays pressable, and pressing it says the switch is
// off. It does NOT open the prompt panel: that panel has no offline gate of
// its own, and the prompt would leave the tab.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
const toasts = vi.hoisted(() => ({ info: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({
  toast: { info: toasts.info, success: vi.fn(), error: vi.fn(), message: vi.fn(), warning: vi.fn() },
}));

import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/stores/useUIStore";
import { NewActions } from "./NewActions";

const tile = () => screen.getByRole("button", { name: /Create AI Image/ });

beforeEach(() => {
  toasts.info.mockReset();
  useUIStore.setState({ onlineFeaturesEnabled: false });
});

it("stays pressable offline with its key badge, and pressing says the switch is off", () => {
  render(<NewActions onFiles={vi.fn()} />, { wrapper: TooltipProvider });
  expect((tile() as HTMLButtonElement).disabled).toBe(false);
  expect(tile().textContent).toContain("Pro feature");
  fireEvent.click(tile());
  expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/Online features are off/));
  expect(screen.queryByRole("button", { name: /^Back/ })).toBeNull(); // the prompt panel did not open
  expect(tile()).toBeTruthy();
});
