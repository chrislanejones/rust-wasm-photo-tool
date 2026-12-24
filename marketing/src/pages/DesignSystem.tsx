import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { COMPONENTS, FIGMA_FILE, REPO_BLOB } from "../data/designSystem";
import { PageOpening, TakeAway } from "../components/site/PageOpening";
import { AMBER, Rules, Section, eyebrow } from "../components/designSystem/kit";
import {
  A11yCards,
  BatchChapter,
  CreateChapter,
  EditChapter,
  EditorAnatomy,
  EditorCatalog,
  EditorScale,
  EditorSource,
  EditorStates,
  EditorTokens,
  EnhanceChapter,
  SelectChapter,
  TopBarFits,
} from "../components/designSystem/EditorReference";
import { SiteLayout, SiteMotion, SiteParts, SiteScale } from "../components/designSystem/SiteReference";
import { EDITOR_TOKENS } from "../data/editorTokens";
import { SITE_BOARD_TOKENS, SITE_TOKENS } from "../data/siteTokens";
import { POSTS } from "../data/posts";
import { external } from "../config";

/* /design-system — two design theories, one per tab.
 *
 * "The editor" (the default) is the app: its facts come from DESIGN.md,
 * PRODUCT.md and app/src, and its colors from the generated editorTokens.ts.
 * "This site" is the marketing site, its values from the generated
 * siteTokens.ts. Both generated files are checked against their stylesheets by
 * app/src/lib/editorTokens.drift.test.ts, so every value printed here is the
 * value in use.
 *
 * `#site` opens the second tab (`#marketing`, its old name, still does), and
 * so does a link to one of its sections (`#m-type`). The prerender cannot see
 * a hash, so the first render is always the editor and the hash is read after
 * hydration; a section link then scrolls once its tab has rendered. `#site`
 * itself is not an anchor (the panels are `dt-panel-…`), and switching tabs
 * keeps the scroll where it is. */

type Tab = "editor" | "site";
const TABS: { id: Tab; label: string; sub: string }[] = [
  { id: "editor", label: "The editor", sub: "the app you edit in" },
  { id: "site", label: "This site", sub: "the pages you read" },
];

/* Each tab's opening: the same shape, its own words and take-away. */
const OPENINGS: Record<Tab, { kicker: string; title: string; lede: string; doc: { label: string; path: string }; foot: string }> = {
  editor: {
    kicker: "Design theory · the editor",
    title: "Built to be operated, not read.",
    lede: "The marketing site is read once. The editor is used for hours, so it has its own type, its own colors and stricter rules. Everything here comes from the repo: DESIGN.md, PRODUCT.md and the editor’s stylesheet.",
    doc: { label: "Read the UI consistency doc", path: "docs/06.1-UI-Consistency.md" },
    foot: `${Object.keys(EDITOR_TOKENS.light).length} color tokens · ${COMPONENTS.length} components · 2 themes · the PDF has both tabs`,
  },
  site: {
    kicker: "Design theory · how these pages are built",
    title: "Paper, ink, and a line you can trust.",
    lede: "Every page in this set uses the same few ideas. This page writes them down with the real pieces, so the next page can be built from it without guessing.",
    doc: { label: "Read tokens.css", path: "marketing/src/tokens.css" },
    foot: `${Object.keys(SITE_TOKENS).length} tokens · 2 typefaces · 1 theme · the PDF has both tabs`,
  },
};
/** `#site`, the old `#marketing`, and every section on the site tab (`#m-…`). */
const tabForHash = (hash: string): Tab => (hash === "#site" || hash === "#marketing" || hash.startsWith("#m-") ? "site" : "editor");

/* ── shared pieces (Section, Rules: components/designSystem/kit) ── */

/** The first family in a font stack: "\"DM Sans\", sans-serif" → "DM Sans". */
const family = (stack: string) => stack.split(",")[0].replace(/"/g, "").trim();
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const inWords = (n: number) => WORDS[n] ?? String(n);
/** "4rem" → 64. The site's spacing tokens are all rem. */
const remPx = (v: string) => Math.round(parseFloat(v) * 16);

/* ── the editor ────────────────────────────────────────────── */

const LIGHT = EDITOR_TOKENS.light;
const DARK = EDITOR_TOKENS.dark;
const MONO = family(EDITOR_TOKENS.fonts.mono);
const SANS = family(EDITOR_TOKENS.fonts.sans);

/** The eight swatches, by the role a person sees, each a token in app/src/styles.css. */
const SWATCHES: { name: string; token: keyof typeof LIGHT }[] = [
  { name: "workspace", token: "bg-primary" },
  { name: "panel", token: "bg-secondary" },
  { name: "track", token: "bg-tertiary" },
  { name: "raised", token: "bg-elevated" },
  { name: "rule", token: "border" },
  { name: "text", token: "text-primary" },
  { name: "accent", token: "accent" },
  { name: "danger", token: "destructive" },
];

/** DESIGN.md: "Reuse components/ui primitives: …", in that order. */
const SHARED = ["Button", "IconButton", "ToolButtonGroup", "ToggleButtonGroup", "Tooltip", "Dialog", "ControlRow", "StatusMark", "AsyncStatus", "Skeleton"];
const sourceOf = (name: string) => COMPONENTS.find((c) => c.name === name)?.source;

/** DESIGN.md: spacing in Tailwind units, 4 px each. */
const STEPS = [0, 0.5, 1, 1.5, 2, 3, 4, 6, 8];
const CORNERS: [string, string][] = [
  ["sm", EDITOR_TOKENS.radius.sm],
  ["md", EDITOR_TOKENS.radius.md],
  ["lg", EDITOR_TOKENS.radius.lg],
];

/** DESIGN.md's desktop top bar, left to right. A rule sits between groups. */
const TOP_BAR: string[][] = [
  ["Undo", "Redo", "Zoom out", "%", "Zoom in"],
  ["Voice", "Tools", "Gallery", "Review"],
  ["New", "Compare", "Export"],
  ["Settings", "Account"],
];

/** The Gallery's action groups, left to right (GalleryBar), and its bands
 *  (styles.css "ADAPTIVE GALLERY"). Tile sizes are the real CSS pixels, drawn
 *  at half size. */
const GALLERY_GROUPS: string[][] = [["Select ▾"], ["Export"], ["Delete"], ["⛶"]];
const GALLERY_STRIPS: { tab: string; tile: number; pad: number; tiles: number; theme: "light" | "dark" }[] = [
  { tab: "Strip · short window, light", tile: 80, pad: 12, tiles: 9, theme: "light" },
  { tab: "Strip · common and tall, dark", tile: 96, pad: 16, tiles: 8, theme: "dark" },
  { tab: "Strip · short window, dark", tile: 80, pad: 12, tiles: 9, theme: "dark" },
  { tab: "Strip · common and tall, light", tile: 96, pad: 16, tiles: 8, theme: "light" },
];

/** Previous / Next photo (PhotoNav.tsx) at its real sizes: 44px on the stage,
 *  32px in the count area. At the first photo Previous is spent. */
const PHOTO_NAV = [
  { size: 44, readout: "1 of 9", spent: true },
  { size: 32, readout: "5 of 9 · 3 selected", spent: false },
];

/** The full-screen gallery (GalleryViewer): its grid header once a photo is
 *  ticked, and the three marks a tile can carry, each on its own channel. */
const VIEWER_HEADER: string[][] = [["All", "Selected (3)"], ["S", "M", "L"], ["Clear selection", "Export (3)"], ["✕"]];
const VIEWER_MARKS: { label: string; mark: "current" | "selected" | "both" | "focus" }[] = [
  { label: "Current", mark: "current" },
  { label: "Selected", mark: "selected" },
  { label: "Both", mark: "both" },
  { label: "Focus", mark: "focus" },
];

/** The Review panel's body (styles.css "ADAPTIVE REVIEW"), the three sections
 *  that open first, as measured with 11 steps, 6 objects and 5 layers. Heights
 *  are the real CSS pixels drawn at a third; `rows` is how many rows are whole
 *  in view. */
const REVIEW_SPECIMENS: {
  tab: string;
  theme: "light" | "dark";
  sections: [string, number, number][];
  /** A pending chooser in the last slot: its own height in CSS px. Under
   *  184 px it is one row of five icons (ReviewPicker). */
  picker?: number;
}[] = [
  { tab: "1000×640 · dark", theme: "dark", sections: [["History 11", 123, 2], ["Reselect 6", 117, 2], ["Layers 5", 174, 2]] },
  { tab: "1440×1200 · light", theme: "light", sections: [["History 11", 362, 8], ["Reselect 6", 362, 6], ["Layers 5", 361, 5]] },
  { tab: "1000×640 · light", theme: "light", sections: [["History 11", 123, 2], ["Reselect 6", 117, 2], ["Layers 5", 174, 2]] },
  { tab: "1440×1200 · dark", theme: "dark", sections: [["History 11", 362, 8], ["Reselect 6", 362, 6], ["Layers 5", 361, 5]] },
  // The 1000×640 dock with a chooser adding a third section: 116 px is left,
  // so it is the compact row.
  { tab: "Adding · light", theme: "light", sections: [["History 11", 123, 2], ["Layers 5", 174, 2]], picker: 116 },
  { tab: "Adding · dark", theme: "dark", sections: [["History 11", 123, 2], ["Layers 5", 174, 2]], picker: 116 },
];

const DENSITIES: { tab: string; bars: string[]; text: string }[] = [
  { tab: "Compact · under 480 px", bars: ["100%"], text: "12 px rhythm. Label, track and value on one line. Rarely changed settings fold into one disclosure that names its value." },
  { tab: "Regular · from 480 px", bars: ["70%", "100%"], text: "16 px rhythm. Label and value stack over a full-width track." },
  { tab: "Comfortable · from 720 px", bars: ["70%", "100%"], text: "24 px rhythm. The same rows with more air, done in CSS alone." },
];

const SITE_VS_EDITOR: [string, string, string][] = [
  ["Its job", "Read once, to decide", "Operated for hours"],
  ["Typeface", "Geist, large and tight", `${SANS}, three small sizes`],
  ["Accent", "Amber, for emphasis only", "Tan, for what you can press or have selected"],
  ["Themes", "One: cream paper", "Two: warm paper and dark earth"],
  ["Boxes", "Tabbed 2 px ink boxes", "No decorative strokes"],
  ["Numbers", MONO, MONO],
];

/** The dark box is drawn in the editor's own dark tokens: its workspace behind,
 *  each chip on its card colour with its text and input-line colours. The ink
 *  border stays, so the tab sits on it as on every other box. */
function ThemeBox({ label, theme, dark }: { label: string; theme: typeof LIGHT | typeof DARK; dark?: boolean }) {
  const earth = dark
    ? ({
        "--dt-bg": theme["bg-primary"],
        "--dt-card": theme.card,
        "--dt-fg": theme["card-foreground"],
        "--dt-muted": theme["text-secondary"],
        "--dt-line": theme.input,
      } as CSSProperties)
    : undefined;
  return (
    <div className={dark ? "dt-box dt-box--earth" : "dt-box"} style={earth}>
      <p className="ih-tab">{label}</p>
      <div className="dt-chips">
        {SWATCHES.map((s) => (
          <div key={s.name} className="dt-chip" data-token={s.token}>
            <i style={{ background: theme[s.token] }} />
            <b>{s.name}</b>
            <span>{theme[s.token]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EditorTab() {
  let n = 0;
  return (
    <>

      <Section n={++n} kicker="Principles" title="Five ideas" intro="Direct, practical and trustworthy. A control explains the state of the picture you have open.">
        <ol className="dt-five">
          {[
            "The engine owns the picture. The screen shows what the engine holds, never a guess.",
            "The photo you picked and the picture being edited are never mixed up.",
            "Reuse the measured parts. No one-off buttons, spacings or colors.",
            "Your preferences are kept apart from the document and the preview.",
            "Say what failed, and leave a way back.",
          ].map((idea, k) => (
            <li key={k}>
              <span className="ih-tab">Idea {k + 1}</span>
              {idea}
            </li>
          ))}
        </ol>
      </Section>

      <Section
        n={++n}
        kicker="Color"
        title="Warm paper, and earth at night"
        intro="Two themes, one set of names. Roughly 60 / 30 / 10: a neutral workspace, quiet secondary surfaces, and the warm accent only on what you can press or have selected."
      >
        <div className="dt-pair">
          <ThemeBox label="Light theme · warm paper" theme={LIGHT} />
          <ThemeBox label="Dark theme · earth" theme={DARK} dark />
        </div>
        <Rules
          rows={[
            ["Accent", `Tan, ${LIGHT.accent} in light and ${DARK.accent} in dark. Only on what is actionable or selected.`],
            ["Compare", `One pink, ${LIGHT["compare-tint"]}, marks the before-and-after divider and nothing else.`],
            ["Source", "The values are generated from the editor’s stylesheet, and a test fails if the two drift apart."],
          ]}
        />
      </Section>

      <EditorTokens n={++n} />

      <Section n={++n} kicker="Type" title="Two typefaces, three sizes" intro={`${SANS} for the interface. ${MONO} wherever a number or a code-like value is read out.`}>
        <div className="dt-pair">
          <div className="dt-box">
            <p className="ih-tab">Interface · {SANS}</p>
            <p style={{ fontSize: "var(--text-lg)", fontWeight: 600 }}>Resize & Compress</p>
            <p className="dt-small">Labels, buttons, panel titles and help text. This page shows it in the site’s own typeface; the editor uses {SANS}.</p>
          </div>
          <div className="dt-box">
            <p className="ih-tab">Readouts · {MONO}</p>
            <p style={{ font: "600 var(--text-lg) var(--font-outlier)" }}>1168 × 784 · 21 KB</p>
            <p className="dt-small">Sizes, percentages, file weights, zoom and anything else you compare digit by digit.</p>
          </div>
        </div>
        <Rules
          rows={[
            ["Sizes", "Three for the interface: text-2xs, text-xs and text-sm (10, 12 and 14 px). An editor is dense; the photo is the big thing on screen. Headings alone take text-lg."],
            ["Why not Geist", "The site keeps Geist because it is read. The editor is operated, so it gets a face tuned for small labels."],
          ]}
        />
      </Section>

      <EditorScale n={++n} />

      <Section n={++n} kicker="Spacing and corners" title="A short ladder" intro={`${inWords(STEPS.length)} spacing steps and ${inWords(CORNERS.length + 1).toLowerCase()} corner sizes. If a value is not on the ladder, it is a mistake or a recorded exception.`}>
        <div className="dt-box">
          <p className="ih-tab">Spacing steps · in pixels</p>
          <div className="dt-steps">
            {STEPS.map((u) => (
              <span key={u}>
                <i style={{ width: Math.max(2, u * 4) }} />
                {u}
                <br />
                {u * 4} px
              </span>
            ))}
          </div>
        </div>
        <div className="dt-box">
          <p className="ih-tab">Corner sizes</p>
          <div className="dt-rad">
            {CORNERS.map(([name, px]) => (
              <span key={name} style={{ borderRadius: px }}>
                {name} · {parseInt(px, 10)}
              </span>
            ))}
            <span style={{ borderRadius: "999px" }}>full</span>
          </div>
        </div>
      </Section>

      <Section n={++n} kicker="Outlines" title="Functional, or absent" intro="On the site a 2 px ink box is decoration with a job. In the editor nothing gets a decorative stroke at all.">
        <Rules
          rows={[
            ["Keep", "Inputs, keyboard focus, the selected ring, drop targets, and the rule between two regions that do different jobs."],
            ["ModeRing", "One tan ring marks a mode that changes what a surface does: Compare, a file being dragged in, or Alt held over Fill Color or Corner Radius. Never a new outline."],
            ["Feedback", "State feedback is functional, never decorative. A loading cue holds its space so nothing jumps."],
          ]}
        />
      </Section>

      <Section n={++n} kicker="Parts" title={`${inWords(SHARED.length)} shared pieces`} intro="Every screen is built from the same primitives, so a button behaves the same wherever you meet it.">
        <div className="dt-box">
          <p className="ih-tab">Reuse these · components/ui</p>
          <ul className="dt-parts">
            {SHARED.map((name) => {
              const src = sourceOf(name);
              return (
                <li key={name}>
                  {src ? (
                    <a href={REPO_BLOB + src} {...external}>
                      <code>{name}</code>
                    </a>
                  ) : (
                    <code>{name}</code>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </Section>

      <EditorCatalog n={++n} />

      <EditorStates n={++n} />

      <Section n={++n} kicker="Panel density" title="Three densities, chosen by the room" intro="A Tools panel reads the height it actually gets, after the rail and the histogram, and never the size of the screen or the device.">
        <div className="dt-den">
          {DENSITIES.map((d) => (
            <div key={d.tab}>
              <p className="ih-tab">{d.tab}</p>
              {d.bars.map((w, k) => (
                <u key={k} style={{ width: w, marginBottom: k < d.bars.length - 1 ? 6 : 0 }} />
              ))}
              <p>{d.text}</p>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            ["No flicker", "It drops back a density only 32 px under a threshold, so it does not flip at the edge."],
            ["Your hand", "A click or a key in the panel ends the settling. The density never changes under your hand."],
            ["Focus", "A focused box, a half-typed value and an open section all survive a change of density."],
          ]}
        />
      </Section>

      <EditorAnatomy n={++n} />

      <Section n={++n} kicker="The top bar" title="One order, three sizes" intro="Left to right, grouped by what each button acts on.">
        <div className="dt-box">
          <p className="ih-tab">Desktop · left to right</p>
          <div className="dt-bar" style={{ background: DARK["bg-secondary"] }}>
            {TOP_BAR.map((group, g) => (
              <span key={g} className="dt-bar__group">
                {g > 0 && <i style={{ background: DARK.input }} aria-hidden="true" />}
                {group.map((b) =>
                  b === "%" ? (
                    <em key={b} style={{ color: DARK.accent }}>
                      100%
                    </em>
                  ) : (
                    <span key={b} style={{ background: DARK["bg-elevated"], color: DARK["text-primary"] }}>
                      {b}
                    </span>
                  ),
                )}
              </span>
            ))}
          </div>
        </div>
        <Rules
          rows={[
            ["Narrow bar", "Under 980 px of bar it drops the labels and the zoom percent, and keeps every button."],
            ["Small window", "At 1000 px of window or less, the dock’s master bar takes over: three rows of four."],
            ["No rule", "Undo, Redo and Zoom sit together with no divider, because all of them act on the whole document."],
          ]}
        />
        <TopBarFits />
      </Section>

      <Section n={++n} kicker="The gallery" title="Fits the room it gets" intro="Tiles, gaps and labels follow the space the Gallery actually has. A resize changes layout only: the same photos, selection, focus and first photo in view.">
        <div className="dt-gal">
          {GALLERY_STRIPS.map((g) => {
            const t = g.theme === "dark" ? DARK : LIGHT;
            return (
              <div key={g.tab} className="dt-box">
                <p className="ih-tab">{g.tab}</p>
                <div className="dt-gal__card" style={{ background: t["bg-secondary"], padding: g.pad / 2 }}>
                  <div className="dt-gal__head">
                    {GALLERY_GROUPS.map((group, k) => (
                      <span key={k} className="dt-bar__group">
                        {k > 0 && <i style={{ background: t.border }} aria-hidden="true" />}
                        {group.map((b) => (
                          <span key={b} style={{ background: t["bg-elevated"], color: b === "Delete" ? t.destructive : t["text-primary"] }}>
                            {b}
                          </span>
                        ))}
                      </span>
                    ))}
                  </div>
                  <div className="dt-gal__row">
                    {Array.from({ length: g.tiles }, (_, k) => (
                      <u key={k} style={{ width: g.tile / 2, height: g.tile / 2, background: t["bg-tertiary"], outline: k === 0 ? `2px solid ${t.accent}` : undefined }} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="dt-gal">
          {(["light", "dark"] as const).map((theme) => {
            const t = theme === "dark" ? DARK : LIGHT;
            return (
              <div key={theme} className="dt-box">
                <p className="ih-tab">Previous / Next photo, {theme}</p>
                <div className="dt-gal__card" style={{ background: t["bg-secondary"], padding: 12 }}>
                  {PHOTO_NAV.map(({ size, readout, spent }) => (
                    <div key={size} className="dt-gal__head" style={{ justifyContent: "center", gap: 8 }}>
                      {["‹", "›"].map((arrow, k) => (
                        <Fragment key={arrow}>
                          {k === 1 && <span style={{ color: t["text-muted"] }}>{readout}</span>}
                          <span
                            style={{
                              width: size, height: size, padding: 0, borderRadius: "50%", display: "grid", placeItems: "center",
                              background: k === 0 && spent ? t["bg-tertiary"] : t["bg-elevated"],
                              color: k === 0 && spent ? t["text-muted"] : t["text-primary"],
                              border: `1px solid ${k === 0 && spent ? "transparent" : t.border}`,
                            }}
                          >
                            {arrow}
                          </span>
                        </Fragment>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="dt-gal">
          {(["dark", "light"] as const).map((theme) => {
            const t = theme === "dark" ? DARK : LIGHT;
            const inner = `inset 0 0 0 3px ${t.accent}`;
            const outer = `0 0 0 2px ${t["bg-primary"]}, 0 0 0 4px ${t.accent}`;
            return (
              <div key={theme} className="dt-box">
                <p className="ih-tab">Full screen · header and tile marks, {theme}</p>
                <div className="dt-gal__card" style={{ background: t["bg-primary"], padding: 8 }}>
                  <div className="dt-gal__head dt-view__head">
                    {VIEWER_HEADER.map((group, k) => (
                      <span key={k} className="dt-bar__group">
                        {k > 0 && <i style={{ background: t.border }} aria-hidden="true" />}
                        {group.map((b) => (
                          <span
                            key={b}
                            style={
                              b.startsWith("Export")
                                ? { background: t.primary, color: t["primary-foreground"] }
                                : { background: t["bg-elevated"], color: t["text-primary"] }
                            }
                          >
                            {b}
                          </span>
                        ))}
                      </span>
                    ))}
                  </div>
                  <div className="dt-view__marks">
                    {VIEWER_MARKS.map(({ label, mark }) => {
                      const ticked = mark === "selected" || mark === "both";
                      return (
                        <figure key={label} style={{ color: t["text-secondary"] }}>
                          <span
                            style={{
                              background: t["bg-tertiary"],
                              boxShadow:
                                mark === "current" ? inner : mark === "selected" ? outer : mark === "both" ? `${inner}, ${outer}` : undefined,
                              outline: mark === "focus" ? `2px dashed ${t["focus-ring"]}` : undefined,
                              outlineOffset: 2,
                            }}
                          >
                            {ticked && (
                              <b style={{ background: t["primary-foreground"], border: `1px solid ${t.primary}`, color: "#fff" }} aria-hidden="true">
                                ✓
                              </b>
                            )}
                          </span>
                          <figcaption>{label}</figcaption>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <Rules
          rows={[
            ["Short window", "At 700 px of window or less the strip’s tiles are 80 px, not 96, and its rhythm 12 px: the card is 154 px instead of 186, so less of the photo sits under it."],
            ["One row", "Always one row of photos. Under 936 px inside the card the actions go icon-only, named for screen readers and titled; the header splits in two only under 664 px."],
            ["Groups", "Select and compare, then Export, then Delete behind a rule with the destructive icon color, then full screen at the far right."],
            ["Docked", "The docked column reads its own height. From 800 px: icon over label. From 560 px: icon beside label, the two Compress buttons side by side. Under 560 px: one row of icons. Under 360 px (200% zoom): the whole card scrolls."],
            ["Never", "Bigger tiles in a tall window: the canvas does not make room for them. More width shows more photos instead."],
            ["Full screen", "Opens on All, medium square previews (small and large, about 3:2, a click away). Each tile is two controls: the photo opens it in the viewer, its check ticks it and leaves the grid where it was. The first tick adds All and Selected (N), Clear selection and Export (N)."],
            ["Marks", "Current is the inner ring, selected the outer ring with a tick, focus the dashed outline: one channel each, as in the strip. The canvas photo says Open. Becoming current never ticks a photo."],
            ["Inspect", "Fit shows the whole photo, never upscaled; 100% is one image pixel per CSS pixel, with steps between. Drag or Shift+arrows pan; a swipe flips only at Fit, a pan never does. Hide filmstrip gives the photo the room."],
            ["Not here", "Batch Exceptions and Compare picks: in those modes the viewer only browses."],
          ]}
        />
      </Section>

      <Section n={++n} kicker="The review panel" title="Equal shares of the panel" intro="The open sections fill the panel in equal shares, and each keeps a floor it can be used at. Drawn from the shortest dock (1000×640) and a tall window (1440×1200), with 11 steps, 6 objects and 5 layers, and a chooser adding a third section. A resize changes layout only: the same sections open, the same layer selected, focus and the histogram's channel kept.">
        <div className="dt-gal dt-rev">
          {REVIEW_SPECIMENS.map((r) => {
            const t = r.theme === "dark" ? DARK : LIGHT;
            return (
              <div key={r.tab} className="dt-box">
                <p className="ih-tab">{r.tab}</p>
                <div className="dt-rev__card" style={{ background: t["bg-secondary"], borderColor: t.border }}>
                  <div
                    className="dt-rev__add"
                    style={
                      r.picker || r.sections.length >= 3
                        ? { background: `color-mix(in srgb, ${t["bg-tertiary"]} 40%, transparent)`, color: t["text-muted"] }
                        : { background: t["bg-tertiary"], color: t["text-secondary"] }
                    }
                  >
                    ＋ Add section
                  </div>
                  {r.sections.map(([name, h, rows]) => (
                    <div key={name} className="dt-rev__section" style={{ height: h / 3, borderColor: t.border }}>
                      <b style={{ color: t["text-muted"] }}>{name}</b>
                      {Array.from({ length: rows }, (_, k) => (
                        <i key={k} style={{ background: t["bg-elevated"] }} />
                      ))}
                    </div>
                  ))}
                  {r.picker ? (
                    <div className="dt-rev__section" style={{ height: r.picker / 3, borderColor: t.border }}>
                      <b style={{ color: t["text-muted"] }}>Choose a section</b>
                      <div className="dt-rev__choices">
                        {[true, false, true, false, false].map((open, k) => (
                          <span
                            key={k}
                            style={
                              // Already open: the selected tile, accent border all the way
                              // round (the real choice is disabled and checked).
                              open
                                ? { background: t["bg-elevated"], borderColor: t.accent }
                                : { background: t["bg-tertiary"], borderColor: t["bg-tertiary"] }
                            }
                          />
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
        <Rules
          rows={[
            ["Floors", "Each open section keeps its head and about two readable rows. The selected layer counts as one, with its opacity. The histogram keeps 9rem, and Combine its mode strip, readout and a row."],
            ["Equal shares", "The open sections fill the panel evenly: one takes all of it, two take halves, three take thirds. A long list scrolls inside its share, and there is no empty band at the bottom."],
            ["Empty", "An empty or locked section shows its head and one line, and keeps its share."],
            ["Short", "If the floors do not fit, the panel body scrolls. No section is closed or squeezed to nothing by a resize. History, Layers and Reselect fit at their floors in the shortest dock."],
            ["Sections", "The panel opens with the sections chosen in Settings, General: History, Reselect and Layers until changed. Add section opens a chooser in the next slot; sections stack in the order added, and each closes from the × in its head. At most three: at the cap Add section is disabled and says why, and nothing is closed to make room."],
            ["Chooser", "It takes the room the sections leave and picks its shape from its own box: three labeled tiles over two from 184 px tall, one row of five icons with the focused name under it below that, a labeled list under 232 px wide. Open sections are checked and disabled. Escape or its × cancels it."],
            ["Buttons", "Add section and the choices are the Tools tiles: the same idle surface, hover halo, press and icon pop. An open section wears the selected tile, its border all the way round, with a check. Never an underline or a bar beneath."],
          ]}
        />
      </Section>

      <EnhanceChapter n={++n} />
      <SelectChapter n={++n} />
      <CreateChapter n={++n} />
      <EditChapter n={++n} />
      <BatchChapter n={++n} />

      <Section n={++n} kicker="Height" title="Budgeted, not guessed" intro="Only one part of a panel is allowed to scroll, and only one part is allowed to give way.">
        <Rules
          rows={[
            ["Card", "The floating card is the window less 60 px."],
            ["Histogram", "A third of the card, and never under 144 px. If pinning it would squeeze the settings, it joins the scroll instead."],
            ["Settings", "The settings body is the only part that gives way and the only part that scrolls."],
            ["Never", "Panels get shorter by layout. Never by magic heights, by scaling, or by clipping a control."],
            ["Measured at", "1440 × 900, 1280 × 800, 1366 × 768, 1280 × 650, 1024 × 600 and the docked layout, in both themes, at 200% zoom and by keyboard."],
          ]}
        />
      </Section>

      <Section n={++n} kicker="Access" title="Reach everything without a mouse" intro="The bar is WCAG 2.1 AA.">
        <Rules
          rows={[
            ["Keyboard", "Every control can be reached and used from the keyboard."],
            ["Focus", "Focus is always visible."],
            ["Names", "Every control has a name a screen reader can say."],
            ["Motion", "Reduced motion is respected. No decorative motion to begin with."],
          ]}
        />
        <A11yCards />
      </Section>

      <EditorSource n={++n} />

      <Section n={n + 1} kicker="Site and editor" title="Same brand, two jobs" intro="Where the two differ, and why.">
        <table className="dt-cmp">
          <thead>
            <tr>
              <td />
              <th scope="col">The site</th>
              <th scope="col">The editor</th>
            </tr>
          </thead>
          <tbody>
            {SITE_VS_EDITOR.map(([what, site, editor]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{site}</td>
                <td>{editor}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <Link to="/design-system#site" className="cta cta--ink-outline">
            The site’s design theory →
          </Link>
        </p>
      </Section>
    </>
  );
}

/* ── this site ─────────────────────────────────────────────── */

const DISPLAY = family(SITE_TOKENS["font-display"]);
const SITE_MONO = family(SITE_TOKENS["font-outlier"]);

/* Amber, the cut line and the note are colors the site's CSS writes out where
 * it uses them; they are not tokens, so they are written out here too. */
const CUT_RED = "oklch(48% 0.19 18)";
const NOTE_YELLOW = "oklch(91% 0.12 97)";

const SITE_COLORS: { name: string; value: string; token?: string; use: string }[] = [
  { name: "Page", value: SITE_BOARD_TOKENS.background, use: "The paper every page sits on" },
  { name: "Card", value: SITE_BOARD_TOKENS["b-card"], token: "--b-card", use: "Boxes, sheets, prints" },
  { name: "Ink", value: SITE_BOARD_TOKENS["b-ink"], token: "--b-ink", use: "Type, outlines, tabs, primary buttons" },
  { name: "Ink 2", value: SITE_BOARD_TOKENS["b-ink-2"], token: "--b-ink-2", use: "Body copy and captions" },
  { name: "Amber", value: AMBER, use: "Eyebrows, numbers, links. Never an outline" },
  { name: "Cut red", value: CUT_RED, use: "The dashed “sever here” line only" },
  { name: "Note yellow", value: NOTE_YELLOW, use: "Sticky notes only" },
  { name: "Rule", value: SITE_BOARD_TOKENS["b-rule-soft"], token: "--b-rule-soft", use: "Hairlines between rows" },
];

const SITE_SPACE: { token: string; use: string }[] = [
  { token: "space-2xl", use: "Above and below every section, with a hairline between sections." },
  { token: "space-xl", use: "Above the page opening, and between the two columns of a section." },
  { token: "space-lg", use: "Top padding of a tabbed box, and the row gap between tabbed boxes so tabs never touch." },
  { token: "space-md", use: "Side and bottom padding of a box. How far the tab sits in from the corner." },
  { token: "space-sm", use: "Between neighbouring cards, and between a headline and what follows it." },
];

const IN_USE: { to: string; tab: string; title: string; text: string }[] = [
  { to: "/", tab: "Home", title: "Prints and a sticky note", text: "The draggable board, and the developing tray." },
  { to: "/architecture", tab: "Architecture", title: "Sheets and line styles", text: "Solid browser, dashed network, red cut line." },
  { to: "/pricing", tab: "Pricing", title: "Tabs on tier cards", text: "Where the tab first appeared." },
  { to: "/in-the-works", tab: "What’s coming", title: "Solid, dashed, dotted", text: "How sure we are, shown by the outline." },
  { to: "/trail-log", tab: "Trail Log", title: "Sidebar, squares, a note", text: "Pick a quarter, click a day. The latest release is on a sticky note." },
  { to: "/features", tab: "Features", title: "Numbered rows and search", text: "Mono numbers, plain line first, one note in the opening." },
  { to: "/openraster", tab: "File formats", title: "The layer viewer", text: "Three pages, one viewer, pulled apart." },
  { to: "/contact", tab: "Contact", title: "Picker and form", text: "A tabbed box that changes with the topic." },
];

function SiteTab() {
  let n = 0;
  return (
    <>

      <Section n={++n} kicker="Principles" title="Five ideas" intro="Everything else on this page follows from these.">
        <div className="dt-boxes">
          {[
            ["Show the photo first", "A real picture doing the real thing beats a sentence about it. Photos come from the product and its own sample images."],
            ["The outline tells the truth", "Solid means it is here, on your machine. Dashed means it is somewhere else or not yet, and the tab says which."],
            ["Name the box on its edge", "A box says what it is with a tab on its top-left edge, not with a heading inside it."],
            ["Things sit on paper", "Prints, sticky notes and drawing sheets on a warm page. If something can move, it looks loose."],
            ["One accent, one job", "Amber points at things: a label, a number, a link. It never means where something runs."],
          ].map(([title, text], k) => (
            <div key={title} className="dt-card">
              <p className="ih-num">{String(k + 1).padStart(2, "0")}</p>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section n={++n} kicker="Opening a page" title="Every page starts the same way" intro="Four parts in the same order and the same sizes, then one showpiece that belongs to that page alone.">
        <div className="dt-specimen">
          <p className="ih-tab">Specimen</p>
          <div className="dt-specimen__text">
            <p style={eyebrow}>Section · one fact</p>
            <p className="dt-specimen__h">One plain sentence.</p>
            <p className="dt-specimen__lede">One paragraph that says what the page is for and what you can do on it.</p>
            <p>
              <span className="cta cta--ink cta--lg">One filled button</span>
            </p>
          </div>
          <div className="dt-specimen__show">
            One showpiece:
            <br />a big number, a print,
            <br />a sheet or a note
          </div>
        </div>
        <Rules
          rows={[
            ["Eyebrow", `Mono, amber. The section name, a dot, then one fact: “Blog · ${POSTS.length} posts”.`],
            ["Headline", "One size on every page. A plain sentence with a full stop."],
            ["Lede", "One paragraph at the large text size, in the second ink. Beside the headline or under it."],
            ["Button", "At most one filled button, and only if the page has one obvious next step."],
            ["Showpiece", "One per page: the $0, the 404 box, a sticky note, the prints. The homepage board is the only opening that breaks the pattern."],
          ]}
        />
      </Section>

      <Section
        n={++n}
        kicker="Color"
        title="Paper and ink, one accent"
        intro="Amber is for emphasis only: it points at a label, a number or a link. It does not mean “server”; the dashed outline and its tab say that. Red is only the cut line. Yellow is only a sticky note."
      >
        <div className="dt-swatches">
          {SITE_COLORS.map((c) => (
            <div key={c.name} className="dt-sw">
              <span style={{ background: c.value }} />
              <strong>{c.name}</strong>
              <code>{c.token ? `${c.token} · ${c.value}` : c.value}</code>
              <em>{c.use}</em>
            </div>
          ))}
        </div>
      </Section>

      <Section n={++n} kicker="Type" title="Two typefaces" intro={`${DISPLAY} says things. ${SITE_MONO} labels things. Mono is never used for a sentence.`}>
        <div className="dt-type">
          <p style={eyebrow}>Eyebrow · {SITE_MONO} 500, uppercase, .08em</p>
          <p className="dt-type__title">Page title. {DISPLAY} 700, tight.</p>
          <p className="dt-type__h">Section heading, one size down.</p>
          <p className="dt-type__body">
            Body copy is {DISPLAY} at a comfortable size in the second ink, held to about sixty characters a line. Headings state the thing plainly; the
            sentence under them says what it means for you.
          </p>
          <p className="dt-type__mono">
            {POSTS[0].published} · {POSTS.length} posts · mono for versions, dates, counts and file names
          </p>
        </div>
        <Rules
          rows={[
            ["Do", "Start a page with a mono eyebrow, then one plain headline with a full stop."],
            ["Do", "Put numbers in mono and amber: 01, 02, v9.98, 11 of 20."],
            ["Don’t", `Set a paragraph in mono, or use more than two weights of ${DISPLAY} on one page.`],
          ]}
        />
      </Section>

      <Section n={++n} kicker="The tab" title="A label on the edge" intro="The signature piece. A small dark tag that sits half on, half off the top-left edge of a box. It always says what kind of box this is.">
        <div className="dt-boxes">
          <div className="dt-card">
            <p className="ih-tab">Your computer</p>
            <h3>Ink tab, solid box</h3>
            <p>The default. Use it for anything that runs in the tab or simply needs a name.</p>
          </div>
          <div className="dt-card dt-card--dashed">
            <p className="ih-tab">A server, if you opt in</p>
            <h3>Ink tab, dashed box</h3>
            <p>Somewhere else or not yet. The tab must say which: a server, or decided but not built.</p>
          </div>
          <div className="dt-card dt-card--dotted">
            <p className="ih-tab">Thinking about it</p>
            <h3>Ink tab, dotted box</h3>
            <p>Not real yet: ideas and maybes.</p>
          </div>
        </div>
        <Rules
          rows={[
            ["Size", "Mono 700, extra-small, uppercase. 2px by 10px padding, 3px corners."],
            ["Place", "Top-left, one step in from the corner, centered on the border line."],
            ["Say", "What kind of box this is, in a few words: where it runs, its status, a version and date, a step on a sheet."],
            ["Don’t", "Use a tab as a bare number (Q1, 1, 2, 3): that is a mono number inside the box. Don’t repeat the tab as a heading, or put one on a box that clips its edges."],
          ]}
        />
      </Section>

      <SiteScale n={++n} />

      <Section n={++n} kicker="Lines" title="What an outline means" intro="Three outlines and one cut. Colour is never part of the meaning, so the rule still reads in black and white.">
        <div>
          {[
            ["Solid", "Here and now: runs on your machine, or is finished and real.", "2px solid var(--b-ink)"],
            ["Dashed", "Somewhere else, or not yet. Always carries a tab that says which: “Server”, “Decided”.", "2px dashed var(--b-ink)"],
            ["Dotted", "An idea. No promise.", "2px dotted var(--b-ink-2)"],
            ["Dashed red", "The cut line: sever here and the editor still works.", `2px dashed ${CUT_RED}`],
          ].map(([name, text, line]) => (
            <div key={name} className="dt-line">
              <i style={{ borderTop: line }} />
              <div>
                <strong>{name}</strong>
                <span>{text}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section n={++n} kicker="Spacing" title="One rhythm" intro={`${inWords(SITE_SPACE.length)} gaps do all the work. If a page needs another, the layout is wrong.`}>
        <div>
          {SITE_SPACE.map((s) => (
            <div key={s.token} className="dt-space" data-token={s.token}>
              <code>
                --{s.token} · {remPx(SITE_TOKENS[s.token])}
              </code>
              <i style={{ width: SITE_TOKENS[s.token] }} />
              <span>{s.use}</span>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            ["Sections", "One section owns the gap. The section after a page opening has no top padding."],
            ["Sides", "Everything lines up on the page gutter: logo, headline, boxes, footer."],
            ["Prose", "Paragraphs stop at about sixty characters a line."],
          ]}
        />
      </Section>

      <SiteLayout n={++n} />

      <Section n={++n} kicker="Sheets" title="Drawings on grid paper" intro="When something has parts and a direction, draw it: boxes, wires, and a title block along the bottom.">
        <div className="dt-sheet">
          <div className="dt-flow">
            <div className="dt-node">
              <p className="ih-tab">Step 1</p>
              <h3>A box is a part</h3>
              <p>Tab, short title, one or two lines.</p>
            </div>
            <span className="dt-wire" aria-hidden="true" />
            <div className="dt-node dt-node--d">
              <p className="ih-tab">Server</p>
              <h3>Dashed if it’s a server</h3>
              <p>Same rule as everywhere else.</p>
            </div>
            <span className="dt-wire" aria-hidden="true" />
            <div className="dt-node">
              <p className="ih-tab">Step 3</p>
              <h3>Wires read left to right</h3>
              <p>Three to five boxes. More than that is a list.</p>
            </div>
          </div>
          <div className="dt-tb">
            <span>
              Fig.<b>1 of 1</b>
            </span>
            <span>
              Title<b>Specimen sheet</b>
            </span>
            <span>
              Grid<b>24 px</b>
            </span>
          </div>
        </div>
      </Section>

      <Section n={++n} kicker="Paper things" title="Prints and notes" intro="Photos are prints with a caption strip. Asides are yellow notes. Both tilt a few degrees, and on the homepage they can be dragged.">
        <div className="dt-paper">
          <figure className="dt-print">
            <img src="/images/naji.webp" alt="Naji, a chestnut horse." width={578} height={778} loading="lazy" />
            <figcaption>
              <span style={eyebrow}>02</span>
              <strong>Crop it.</strong>
              <span>Number, verb, one line.</span>
            </figcaption>
          </figure>
          <div className="dt-note">
            <strong>A note is an aside.</strong>
            <p>One thought, in the page’s own voice. Never a warning or a control.</p>
          </div>
          <Rules
            rows={[
              ["Tilt", "Between 2 and 5 degrees, never all the same way."],
              ["Count", "A handful per page. They are seasoning."],
              ["Move", "Only where the page says so, and never on a phone."],
            ]}
          />
        </div>
      </Section>

      <Section n={++n} kicker="Controls" title="Buttons and switches" intro="One filled button per section. Everything else is an outline until it is chosen, then it turns to ink.">
        {/* Specimens of the looks, not controls: nothing here does anything. */}
        <div className="dt-controls" aria-label="Specimens">
          <span className="cta cta--ink cta--lg">Primary action</span>
          <span className="cta cta--ink-outline cta--lg">Secondary</span>
          <span className="dt-seg dt-on">Chosen</span>
          <span className="dt-seg">Not chosen</span>
          <span className="dt-seg">.psd</span>
        </div>
        {/* The tiles under /architecture's and this page's headline: .ih-tile. */}
        <div className="ih-tiles dt-tiles-specimen">
          {[
            ["Full architecture", "every plane"],
            ["Logged out", "browser only"],
            ["Logged in", "+ sync & shares"],
            ["Paid", "+ AI passes"],
          ].map(([name, sub], k) => (
            <div key={name} className={k === 0 ? "ih-tile ih-on" : "ih-tile"}>
              <strong>{name}</strong>
              <span>{sub}</span>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            ["Choose", "A chosen pill, tile or row fills with ink. Tiles sit two across under a page’s headline, as on Architecture and here. Nothing else on the page uses a solid ink fill except tabs and the footer."],
            ["Cycle", "A list may advance on its own with a thin amber progress line, and must have Pause. It stops for good once clicked."],
            ["Motion", "Short fades and lifts only. With reduced motion on, nothing moves by itself."],
          ]}
        />
      </Section>

      <SiteMotion n={++n} />

      <SiteParts n={++n} />

      <Section n={n + 1} kicker="In use" title="Where to see each piece" intro="Every board in this set, and the piece it shows best.">
        <div className="dt-boxes">
          {IN_USE.map((p) => (
            <Link key={p.to} to={p.to} className="dt-card dt-card--link">
              <span className="ih-tab">{p.tab}</span>
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </Link>
          ))}
        </div>
      </Section>
    </>
  );
}

/* ── the page ──────────────────────────────────────────────── */

export default function DesignSystem() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const tab: Tab = hydrated ? tabForHash(hash) : "editor";
  // App's ScrollBehaviour looks for the target one frame after the route
  // mounts, before hydration has picked the tab, so a section on the site tab
  // isn't there yet. Look again once this render has the right tab.
  useEffect(() => {
    if (!hydrated || !hash || hash === "#site" || hash === "#marketing") return;
    const id = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(id);
  }, [hydrated, hash]);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const select = (next: Tab) => {
    // A tab switch keeps the scroll where it is: `keepScroll` tells App's
    // ScrollBehaviour not to jump to the top (editor) or to an anchor (site).
    if (next !== tab) navigate({ hash: next === "site" ? "#site" : "" }, { replace: true, preventScrollReset: true, state: { keepScroll: true } });
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const at = TABS.findIndex((t) => t.id === tab);
    const to =
      e.key === "ArrowRight" ? (at + 1) % TABS.length
      : e.key === "ArrowLeft" ? (at - 1 + TABS.length) % TABS.length
      : e.key === "Home" ? 0
      : e.key === "End" ? TABS.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    select(TABS[to].id);
    tabRefs.current[TABS[to].id]?.focus();
  };

  const o = OPENINGS[tab];
  return (
    <>
      <PageOpening
        eyebrow={o.kicker}
        title={o.title}
        lede={o.lede}
        tiles={
          <div role="tablist" aria-label="Design theory for" className="ih-tiles">
            {TABS.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`dt-tab-${t.id}`}
                aria-selected={t.id === tab}
                aria-controls={t.id === tab ? `dt-panel-${t.id}` : undefined}
                tabIndex={t.id === tab ? 0 : -1}
                className={t.id === tab ? "ih-tile ih-on" : "ih-tile"}
                onClick={() => select(t.id)}
                onKeyDown={onKey}
              >
                <strong>{t.label}</strong>
                <span>{t.sub}</span>
              </button>
            ))}
          </div>
        }
        take={
          <TakeAway
            links={[
              ...(FIGMA_FILE ? [{ label: "Open the Figma file", href: FIGMA_FILE, away: true }] : []),
              { label: "Download it as a PDF", href: "/design-system.pdf", download: "image-horse-design-system.pdf", type: "application/pdf" },
              { label: o.doc.label, href: REPO_BLOB + o.doc.path, away: true },
            ]}
            foot={o.foot}
          />
        }
      />
      <div role="tabpanel" id={`dt-panel-${tab}`} aria-labelledby={`dt-tab-${tab}`} className="dt-panel">
        {tab === "editor" ? <EditorTab /> : <SiteTab />}
      </div>
    </>
  );
}
