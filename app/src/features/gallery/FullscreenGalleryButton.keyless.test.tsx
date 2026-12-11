// @vitest-environment jsdom
//
// A keyless build has no sign-in, so a signed-out user would have a button
// that can never work: it is not drawn. Signed in can't happen there, but the
// gate reads the mode, not the build, so it still opens.
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/cloud", () => ({ CLOUD_CONFIGURED: false }));

import { useUIStore } from "@/stores/useUIStore";
import { FullscreenGalleryButton } from "./FullscreenGalleryButton";

describe("FullscreenGalleryButton in a keyless build", () => {
  it("draws nothing signed out", () => {
    useUIStore.getState().setUserMode("demo");
    const { container } = render(<FullscreenGalleryButton onOpen={() => {}} />);
    expect(container.innerHTML).toBe("");
  });

  it("is drawn signed in", () => {
    useUIStore.getState().setUserMode("loggedIn");
    render(<FullscreenGalleryButton onOpen={() => {}} />);
    expect(screen.getByRole("button", { name: "Full-screen gallery" })).toBeTruthy();
  });
});
