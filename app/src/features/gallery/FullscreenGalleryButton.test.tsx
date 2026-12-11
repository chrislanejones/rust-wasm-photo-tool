// @vitest-environment jsdom
//
// The full-screen gallery is for signed-in users, free or paid. Signed out the
// button stays findable and opens sign-in instead. (A keyless build, with
// nothing to sign in to, draws nothing: FullscreenGalleryButton.keyless.test.)
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const clerk = vi.hoisted(() => ({ openSignIn: vi.fn() }));
vi.mock("@/lib/cloud", () => ({ CLOUD_CONFIGURED: true }));
vi.mock("@clerk/clerk-react", () => ({ useClerk: () => clerk }));

import { useUIStore } from "@/stores/useUIStore";
import { FullscreenGalleryButton } from "./FullscreenGalleryButton";

afterEach(() => {
  cleanup();
  clerk.openSignIn.mockClear();
});

describe("FullscreenGalleryButton", () => {
  it.each(["loggedIn", "paid"] as const)("opens the viewer when %s", (mode) => {
    useUIStore.getState().setUserMode(mode);
    const onOpen = vi.fn();
    render(<FullscreenGalleryButton onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: "Full-screen gallery" }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(clerk.openSignIn).not.toHaveBeenCalled();
  });

  it("opens sign-in instead when signed out, and says so", () => {
    useUIStore.getState().setUserMode("demo");
    const onOpen = vi.fn();
    render(<FullscreenGalleryButton onOpen={onOpen} />);
    const button = screen.getByRole("button", { name: "Full-screen gallery: sign in to use" });
    expect(button.getAttribute("title")).toBe("Sign in to open the gallery full screen");
    fireEvent.click(button);
    expect(clerk.openSignIn).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("is icon-only on the wide row and labelled as a compact tile", () => {
    useUIStore.getState().setUserMode("loggedIn");
    const { rerender } = render(<FullscreenGalleryButton onOpen={() => {}} />);
    expect(screen.getByRole("button").textContent).toBe("");
    rerender(<FullscreenGalleryButton onOpen={() => {}} tile />);
    expect(screen.getByRole("button").textContent).toBe("Full Screen");
  });
});
