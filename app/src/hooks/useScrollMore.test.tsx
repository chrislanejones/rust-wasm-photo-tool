// @vitest-environment jsdom
//
// The "more below" cue must not outlive a move. A panel sliding in pokes a
// few px past the floor; once it lands, nothing resizes, scrolls or mounts.
// Before 12-10-2026 the cue kept its stale "below" and, over a commit that
// sits flush on the floor (PanelFoot), ate the Batch Run button's clicks.
import { act, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScrollMore } from "./useScrollMore";

/** The box's geometry, read by the hook through these getters. */
const geometry = { scrollHeight: 726, clientHeight: 720, scrollTop: 0 };

function Box() {
  const ref = useRef<HTMLDivElement | null>(null);
  const more = useScrollMore(ref);
  return (
    <div
      ref={(el) => {
        ref.current = el;
        if (!el) return;
        for (const key of ["scrollHeight", "clientHeight", "scrollTop"] as const) {
          Object.defineProperty(el, key, { configurable: true, get: () => geometry[key] });
        }
      }}
      data-below={String(more.below)}
    >
      <div data-testid="panel" />
    </div>
  );
}

const frames = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

afterEach(() => {
  geometry.scrollHeight = 726;
  vi.restoreAllMocks();
});

describe("useScrollMore re-measures when a move inside it ends", () => {
  it("a style change inside (a JS-driven slide's last frame) clears a stale 'below'", async () => {
    const { container, getByTestId } = render(<Box />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.dataset.below).toBe("true"); // mid-slide: 6px past the floor
    geometry.scrollHeight = 720; // landed: nothing resized, nothing scrolled
    act(() => getByTestId("panel").setAttribute("style", "transform: none"));
    await frames();
    expect(box.dataset.below).toBe("false");
  });

  it("a Web Animation finishing inside clears it too", async () => {
    let finish!: () => void;
    const finished = new Promise<void>((r) => (finish = r));
    const anim = { finished } as unknown as Animation;
    // jsdom has no Web Animations; give the box one running animation.
    Object.defineProperty(HTMLElement.prototype, "getAnimations", {
      configurable: true,
      value: function (this: HTMLElement) {
        return this.dataset.below !== undefined ? [anim] : [];
      },
    });
    const { container } = render(<Box />);
    const box = container.firstElementChild as HTMLElement;
    expect(box.dataset.below).toBe("true");
    geometry.scrollHeight = 720;
    await act(async () => {
      finish();
      await finished;
    });
    await frames();
    expect(box.dataset.below).toBe("false");
    delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
  });
});
