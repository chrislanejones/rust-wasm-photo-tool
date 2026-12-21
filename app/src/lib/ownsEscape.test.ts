// @vitest-environment jsdom
//
// The canvas's capture-phase Escape (drop the annotation selection, cancel a
// pending shape edit) runs before the Review chooser hears the key. An Escape
// from inside the chooser must be the chooser's alone.
import { describe, expect, it } from "vitest";
import { OWNS_ESCAPE_ATTR, ownsEscape } from "./ownsEscape";

describe("ownsEscape", () => {
  it("is true for a key from inside an element that owns Escape, at any depth", () => {
    document.body.innerHTML = `<div ${OWNS_ESCAPE_ATTR}><div><button id="b">x</button></div></div>`;
    expect(ownsEscape(document.getElementById("b"))).toBe(true);
  });

  it("is false for the rest of the page, and for a non-element target", () => {
    document.body.innerHTML = `<main><canvas id="c"></canvas></main><div ${OWNS_ESCAPE_ATTR}></div>`;
    expect(ownsEscape(document.getElementById("c"))).toBe(false);
    expect(ownsEscape(window)).toBe(false);
    expect(ownsEscape(null)).toBe(false);
  });
});
