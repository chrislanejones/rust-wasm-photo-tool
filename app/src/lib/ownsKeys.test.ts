// @vitest-environment jsdom
//
// The canvas's capture-phase Escape (drop the annotation selection, cancel a
// pending shape edit) runs before the Review chooser hears the key. An Escape
// from inside the chooser must be the chooser's alone.
import { describe, expect, it } from "vitest";
import {
  LAYOUT_ONLY_ATTR,
  layoutOnly,
  OWNS_ENTER_ATTR,
  OWNS_ESCAPE_ATTR,
  OWNS_LIST_KEYS_ATTR,
  ownsEnter,
  ownsEscape,
  ownsListKey,
} from "./ownsKeys";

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

// Enter on the canvas commits what is pending; Enter on a Review control is
// that control's press.
const at = (id: string) => document.getElementById(id);

describe("ownsEnter", () => {
  it("is true for a control inside the region, and for a glyph inside that control", () => {
    document.body.innerHTML = `<aside ${OWNS_ENTER_ATTR}><button id="b"><span id="g"></span></button><div role="button" id="r"></div></aside>`;
    expect(ownsEnter(at("b"))).toBe(true);
    expect(ownsEnter(at("g"))).toBe(true);
    expect(ownsEnter(at("r"))).toBe(true);
  });

  it("is false for the region's headings, for controls elsewhere, and for a non-element target", () => {
    document.body.innerHTML = `<aside ${OWNS_ENTER_ATTR}><h3 id="h" tabindex="-1">Layers</h3></aside><button id="tool"></button><canvas id="c"></canvas>`;
    expect(ownsEnter(at("h"))).toBe(false);
    expect(ownsEnter(at("tool"))).toBe(false);
    expect(ownsEnter(at("c"))).toBe(false);
    expect(ownsEnter(window)).toBe(false);
    expect(ownsEnter(null)).toBe(false);
  });
});

describe("layoutOnly", () => {
  it("is true on and inside a marked control only", () => {
    document.body.innerHTML = `<aside><button id="add" ${LAYOUT_ONLY_ATTR}><span id="g"></span></button><button id="row"></button></aside>`;
    expect(layoutOnly(at("add"))).toBe(true);
    expect(layoutOnly(at("g"))).toBe(true);
    expect(layoutOnly(at("row"))).toBe(false);
    expect(layoutOnly(null)).toBe(false);
  });
});

describe("ownsListKey", () => {
  it("is true for a list key from inside the list, and for nothing else", () => {
    document.body.innerHTML = `<div ${OWNS_LIST_KEYS_ATTR}><div id="row" tabindex="0"></div></div><canvas id="c"></canvas>`;
    for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "Delete", "Backspace"]) {
      expect(ownsListKey({ key, target: at("row") }), key).toBe(true);
      expect(ownsListKey({ key, target: at("c") }), key).toBe(false);
    }
    expect(ownsListKey({ key: "a", target: at("row") })).toBe(false);
    expect(ownsListKey({ key: "Delete", target: window })).toBe(false);
  });
});
