// @vitest-environment jsdom
//
// The annotation keys (← → nudge, Delete remove) listen on the window in the
// capture phase. A key pressed inside an open modal — the full-screen
// gallery's ← → above all — must not reach the shapes picked behind it.
import { describe, expect, it } from "vitest";
import { inModal } from "./useAnnotationSelection";

describe("inModal", () => {
  it("is true for a key from inside an open modal, at any depth", () => {
    document.body.innerHTML = `<div role="dialog" aria-modal="true"><div><button id="b">x</button></div></div>`;
    expect(inModal(document.getElementById("b"))).toBe(true);
  });

  it("is false for the page behind it, and for a non-element target", () => {
    document.body.innerHTML = `<main><canvas id="c"></canvas></main><div role="dialog" aria-modal="true"></div>`;
    expect(inModal(document.getElementById("c"))).toBe(false);
    expect(inModal(window)).toBe(false);
    expect(inModal(null)).toBe(false);
  });
});
