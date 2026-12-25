import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canvas as canvasWords } from "../../../../shared/i18n/editor/en-US/canvas";
import { gallery as galleryWords } from "../../../../shared/i18n/editor/en-US/gallery";

/* Night 5 §5 — no `title=` stands in for an accessible name.
 *
 * `title` is not read reliably by screen readers, so an icon-only control whose
 * ONLY name is its title is, to many of them, a button called "button".
 *
 * The classification behind this (150 `title=` in app/src, comments stripped):
 *   60  component props rendered as VISIBLE heading text — not tooltips at all
 *        (SectionHeader, PaneHeading, ConfirmDialog, FieldLabel, …)
 *   62  props forwarded to the DOM as a native tooltip
 *   28  raw DOM `title` attributes
 * ToolButton and IconButton always set aria-label, and ActionTile renders its
 * label as text — safe by construction. The defects were the generic Button and
 * raw <button>, used icon-only.
 *
 * Verified in a real build at 1280: "Remove image" and "Select image" sit on
 * every gallery thumbnail — with 12 photos that was 24 unnamed controls.
 */

const SRC = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(SRC, p), "utf8");

/** The attribute text of the element whose title is `title`. */
function elementWithTitle(src: string, title: string): string {
  const i = src.indexOf(title);
  expect(i, `title ${title} not found`).toBeGreaterThan(-1);
  const open = src.lastIndexOf("<", i);
  const close = src.indexOf(">", i);
  return src.slice(open, close + 1);
}

describe("icon-only controls carry a real name", () => {
  const review = read("features/canvas/ReviewPanel.tsx");
  // Remove and Select are the TILE's buttons, so they live in Thumb.tsx.
  const gallery = read("features/gallery/Thumb.tsx");

  it.each([
    ["Undo", "title={undoFeature.label}", "aria-label={undoFeature.label}", "canvas.command.undo"],
    ["Redo", "title={redoFeature.label}", "aria-label={redoFeature.label}", "canvas.command.redo"],
    [
      "Open the Layers tool",
      'title={t("canvas.layers.openTool.title")}',
      'aria-label={t("canvas.layers.openTool")}',
      "canvas.layers.openTool",
    ],
  ] as const)("ReviewPanel %s", (name, title, label, key) => {
    expect(elementWithTitle(review, title)).toContain(label);
    expect(canvasWords[key]).toBe(name);
  });

  it("every ReviewPanel section ✕ names the section it closes", () => {
    // One shared ✕ in the section head, named "Close <section>" (History,
    // Layers, Reselect, Histogram, Combine), not a generic "Close section":
    // with three sections open, three identical names would not say which
    // one each button removes. The picker's own ✕ cancels the pending choice
    // and says so.
    expect(review).toMatch(/aria-label=\{REVIEW_COPY\.close\(name\)\}/);
    expect(review).not.toContain('aria-label="Close section"');
    const picker = read("features/canvas/ReviewPicker.tsx");
    expect(picker).toMatch(/aria-label=\{REVIEW_COPY\.pickerCancel\}/);
  });

  it("Add layer is named for what it does, not for why it is disabled", () => {
    // Its title is a disabled-reason ("Layer limit reached (8)"). That was the
    // only name, so a screen reader never learned the button adds a layer.
    const i = review.indexOf("onClick={onAddLayer}");
    expect(review.slice(i, i + 500)).toContain('aria-label={t("canvas.layers.add")}');
    expect(canvasWords["canvas.layers.add"]).toBe("Add layer");
  });

  it("gallery Remove is named", () => {
    expect(elementWithTitle(gallery, 'title={t("gallery.thumb.remove")}')).toContain(
      'aria-label={t("gallery.thumb.remove.name")}',
    );
    expect(galleryWords["gallery.thumb.remove.name"]).toBe("Remove image");
  });
});

describe("toggles have a stable name and say which way they are", () => {
  // Night 2's toggle rule. A flipping title as the only name made a screen
  // reader say "Unlock aspect ratio, pressed" — which contradicts itself.
  it("aspect-ratio lock", () => {
    const el = elementWithTitle(read("components/DimensionFields.tsx"), 'title={lockAspect ? t("tools.dimensions.unlock") : t("tools.dimensions.lock")}');
    expect(el).toContain('aria-label={t("tools.dimensions.lock")}');
    expect(el).toContain("aria-pressed={lockAspect}");
  });

  it("gallery select", () => {
    // Batch renames the same checkbox "Exception" and compare mode "Compare";
    // the name is stable within a mode and aria-pressed says which way it is.
    // With two compare picks the rest say they're unavailable.
    const el = elementWithTitle(read("features/gallery/Thumb.tsx"), "title={checkTitle}");
    expect(el).toContain(
      'aria-label={comparePick ? t("gallery.compare") : batchMode ? t("gallery.thumb.exception") : t("gallery.thumb.select.name")}',
    );
    expect(galleryWords["gallery.compare"]).toBe("Compare");
    expect(galleryWords["gallery.thumb.exception"]).toBe("Exception");
    expect(galleryWords["gallery.thumb.select.name"]).toBe("Select image");
    expect(el).toContain("aria-pressed={selected}");
    expect(el).toContain("aria-disabled={comparePick?.full ? true : undefined}");
  });
});

describe("responsive labels stay in the accessibility tree", () => {
  it("the gallery label is sr-only when the room is short, never display:none", () => {
    // `hidden` is display:none, which removes the text from the accessibility
    // tree as well as the screen. sr-only hides it visually only.
    const src = read("features/gallery/GalleryBar.tsx");
    // Adaptive Gallery (12-19-2026): the strip's labels follow the CARD's
    // width (a container query), not the window's `sm`. Trailing classes are
    // allowed (whitespace-nowrap keeps the wide row's labels on one line); the
    // sr-only / not-sr-only pair is what is pinned.
    expect(src).toMatch(
      /const label = vertical\s*\?\s*"gallery-action-label"\s*:\s*"sr-only @min-\[[\d.]+rem\]:not-sr-only(?: [^"]*)?";/,
    );
    expect(src).not.toMatch(/const label = [^;]*"hidden /);
    // The docked label's short band hides it with the sr-only recipe too.
    const css = read("styles.css");
    const rule = css.slice(css.indexOf(".gallery-dock-actions .gallery-action-label {"));
    const body = rule.slice(0, rule.indexOf("}"));
    expect(body).toContain("clip: rect(0, 0, 0, 0)");
    expect(css).not.toMatch(/\.gallery-action-label[^{]*\{[^}]*display:\s*none/);
  });
});

describe("hover-only controls still show on keyboard focus (WCAG 2.4.7)", () => {
  // The gallery's Remove and Select buttons are opacity-0 until hover. A
  // keyboard user tabbing through landed on them INVISIBLE — and opacity hides
  // an element's outline too, so the global button:focus-visible ring could
  // not show. Measured in QC with a real Tab: opacity 0 -> 1, ring visible.
  const gallery = read("features/gallery/Thumb.tsx");

  it("Remove reveals itself on keyboard focus", () => {
    expect(gallery).toMatch(/opacity-0 group-hover\/tile:opacity-100 focus-visible:opacity-100 transition-all"/);
  });

  it("Select reveals itself on keyboard focus", () => {
    expect(gallery).toMatch(/"opacity-0 group-hover\/tile:opacity-100 focus-visible:opacity-100"/);
  });
});
