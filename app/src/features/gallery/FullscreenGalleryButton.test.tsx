// @vitest-environment jsdom
//
// The full-screen gallery is for signed-in users, free or paid. Signed out the
// button is off and says why; it never opens sign-in. (A keyless build, with
// nothing to sign in to, draws nothing: FullscreenGalleryButton.keyless.test.)
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/lib/cloud", () => ({ CLOUD_CONFIGURED: true }));

import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/stores/useUIStore";
import { FullscreenGalleryButton } from "./FullscreenGalleryButton";

afterEach(cleanup);

describe("FullscreenGalleryButton", () => {
  it.each(["loggedIn", "paid"] as const)("opens the viewer when %s", (mode) => {
    useUIStore.getState().setUserMode(mode);
    const onOpen = vi.fn();
    render(<FullscreenGalleryButton onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "Full-screen gallery" }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("is off when signed out, stays reachable by Tab, and says why on focus", async () => {
    useUIStore.getState().setUserMode("demo");
    const onOpen = vi.fn();
    render(
      <TooltipProvider>
        <FullscreenGalleryButton onOpen={onOpen} />
      </TooltipProvider>,
    );
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Full-screen gallery: sign in to use" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.focus(button);
    expect((await screen.findByRole("tooltip")).textContent).toContain("Sign in to open the gallery full screen");
  });

  it("is icon-only on the wide row and labelled as a compact tile", () => {
    useUIStore.getState().setUserMode("loggedIn");
    const { rerender } = render(<FullscreenGalleryButton onOpen={() => {}} />);
    expect(screen.getByRole("button").textContent).toBe("");
    rerender(<FullscreenGalleryButton onOpen={() => {}} tile />);
    expect(screen.getByRole("button").textContent).toBe("Full Screen");
  });
});
