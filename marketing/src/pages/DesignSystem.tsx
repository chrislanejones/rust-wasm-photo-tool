import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { COMPONENTS, FIGMA_FILE, REPO_BLOB } from "../data/designSystem";
import { PageOpening, TakeAway } from "../components/site/PageOpening";
import { AMBER, Rules, Section, eyebrow, say, type Line } from "../components/designSystem/kit";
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
import { Link } from "../i18n/Link";
import { formatDay } from "../i18n/words";
import { locale, pathIn } from "../i18n/locale";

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
const TABS: { id: Tab; label: Line; sub: Line }[] = [
  { id: "editor", label: "tab.editor", sub: "tab.editor.sub" },
  { id: "site", label: "tab.site", sub: "tab.site.sub" },
];

/* Each tab's opening: the same shape, its own words and take-away. */
const OPENINGS: Record<Tab, { kicker: Line; title: Line; lede: Line; doc: { label: Line; path: string }; foot: () => string }> = {
  editor: {
    kicker: "opening.editor.kicker",
    title: "opening.editor.title",
    lede: "opening.editor.lede",
    doc: { label: "opening.editor.doc", path: "docs/06.1-UI-Consistency.md" },
    foot: () => say("opening.editor.foot", { tokens: Object.keys(EDITOR_TOKENS.light).length, components: COMPONENTS.length }),
  },
  site: {
    kicker: "opening.site.kicker",
    title: "opening.site.title",
    lede: "opening.site.lede",
    doc: { label: "opening.site.doc", path: "marketing/src/tokens.css" },
    foot: () => say("opening.site.foot", { tokens: Object.keys(SITE_TOKENS).length }),
  },
};
/** `#site`, the old `#marketing`, and every section on the site tab (`#m-…`). */
const tabForHash = (hash: string): Tab => (hash === "#site" || hash === "#marketing" || hash.startsWith("#m-") ? "site" : "editor");

/* ── shared pieces (Section, Rules: components/designSystem/kit) ── */

/** The first family in a font stack: "\"DM Sans\", sans-serif" → "DM Sans". */
const family = (stack: string) => stack.split(",")[0].replace(/"/g, "").trim();
/** A count that opens a sentence, in words. The five the page has today; any
 *  other is a figure until someone adds its word. */
const WORDS: Partial<Record<number, Line>> = { 4: "count.4", 5: "count.5", 9: "count.9", 10: "count.10" };
const inWords = (n: number) => (WORDS[n] ? say(WORDS[n]) : String(n));
/** "4rem" → 64. The site's spacing tokens are all rem. */
const remPx = (v: string) => Math.round(parseFloat(v) * 16);

/* ── the editor ────────────────────────────────────────────── */

const LIGHT = EDITOR_TOKENS.light;
const DARK = EDITOR_TOKENS.dark;
const MONO = family(EDITOR_TOKENS.fonts.mono);
const SANS = family(EDITOR_TOKENS.fonts.sans);

/** The eight swatches, by the role a person sees, each a token in app/src/styles.css. */
const SWATCHES: { name: Line; token: keyof typeof LIGHT }[] = [
  { name: "swatch.workspace", token: "bg-primary" },
  { name: "swatch.panel", token: "bg-secondary" },
  { name: "swatch.track", token: "bg-tertiary" },
  { name: "swatch.raised", token: "bg-elevated" },
  { name: "swatch.rule", token: "border" },
  { name: "swatch.text", token: "text-primary" },
  { name: "swatch.accent", token: "accent" },
  { name: "swatch.danger", token: "destructive" },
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
const TOP_BAR: (Line | "%")[][] = [
  ["bar.undo", "bar.redo", "bar.zoomOut", "%", "bar.zoomIn"],
  ["bar.voice", "bar.tools", "bar.gallery", "bar.review"],
  ["bar.new", "bar.compare", "bar.export"],
  ["bar.settings", "bar.account"],
];

/** The Gallery's action groups, left to right (GalleryBar), and its bands
 *  (styles.css "ADAPTIVE GALLERY"). Tile sizes are the real CSS pixels, drawn
 *  at half size. */
const GALLERY_GROUPS: (Line | "⛶")[][] = [["galleryBar.select"], ["galleryBar.export"], ["galleryBar.delete"], ["⛶"]];
const GALLERY_STRIPS: { tab: Line; tile: number; pad: number; tiles: number; theme: "light" | "dark" }[] = [
  { tab: "strip.1", tile: 80, pad: 12, tiles: 9, theme: "light" },
  { tab: "strip.2", tile: 96, pad: 16, tiles: 8, theme: "dark" },
  { tab: "strip.3", tile: 80, pad: 12, tiles: 9, theme: "dark" },
  { tab: "strip.4", tile: 96, pad: 16, tiles: 8, theme: "light" },
];

/** Previous / Next photo (PhotoNav.tsx) at its real sizes: 44px on the stage,
 *  32px in the count area. At the first photo Previous is spent. */
const PHOTO_NAV: { size: number; readout: Line; spent: boolean }[] = [
  { size: 44, readout: "photoNav.1", spent: true },
  { size: 32, readout: "photoNav.2", spent: false },
];

/** The full-screen gallery (GalleryViewer): its grid header once a photo is
 *  ticked, and the three marks a tile can carry, each on its own channel. */
const VIEWER_HEADER: (Line | "S" | "M" | "L" | "✕")[][] = [["viewer.all", "viewer.selected3"], ["S", "M", "L"], ["viewer.clearSelection", "viewer.export3"], ["✕"]];
const VIEWER_MARKS: { label: Line; mark: "current" | "selected" | "both" | "focus" }[] = [
  { label: "mark.current", mark: "current" },
  { label: "mark.selected", mark: "selected" },
  { label: "mark.both", mark: "both" },
  { label: "mark.focus", mark: "focus" },
];

/** The Review panel's body (styles.css "ADAPTIVE REVIEW"), the three sections
 *  that open first, as measured with 11 steps, 6 objects and 5 layers. Heights
 *  are the real CSS pixels drawn at a third; `rows` is how many rows are whole
 *  in view. */
const REVIEW_SPECIMENS: {
  tab: Line;
  theme: "light" | "dark";
  sections: [Line, number, number][];
  /** A pending chooser in the last slot: its own height in CSS px. Under
   *  184 px it is one row of five icons (ReviewPicker). */
  picker?: number;
}[] = [
  { tab: "review.tab.1", theme: "dark", sections: [["review.history", 123, 2], ["review.reselect", 117, 2], ["review.layers", 174, 2]] },
  { tab: "review.tab.2", theme: "light", sections: [["review.history", 362, 8], ["review.reselect", 362, 6], ["review.layers", 361, 5]] },
  { tab: "review.tab.3", theme: "light", sections: [["review.history", 123, 2], ["review.reselect", 117, 2], ["review.layers", 174, 2]] },
  { tab: "review.tab.4", theme: "dark", sections: [["review.history", 362, 8], ["review.reselect", 362, 6], ["review.layers", 361, 5]] },
  // The 1000×640 dock with a chooser adding a third section: 116 px is left,
  // so it is the compact row.
  { tab: "review.tab.5", theme: "light", sections: [["review.history", 123, 2], ["review.layers", 174, 2]], picker: 116 },
  { tab: "review.tab.6", theme: "dark", sections: [["review.history", 123, 2], ["review.layers", 174, 2]], picker: 116 },
];

const DENSITIES: { tab: Line; bars: string[]; text: Line }[] = [
  { tab: "density.1.tab", bars: ["100%"], text: "density.1.text" },
  { tab: "density.2.tab", bars: ["70%", "100%"], text: "density.2.text" },
  { tab: "density.3.tab", bars: ["70%", "100%"], text: "density.3.text" },
];

/** `null`: the mono typeface, the same on both sides. */
const SITE_VS_EDITOR: [Line, Line | null, Line | null][] = [
  ["versus.itsJob.name", "versus.itsJob.site", "versus.itsJob.editor"],
  ["versus.typeface.name", "versus.typeface.site", "versus.typeface.editor"],
  ["versus.accent.name", "versus.accent.site", "versus.accent.editor"],
  ["versus.themes.name", "versus.themes.site", "versus.themes.editor"],
  ["versus.boxes.name", "versus.boxes.site", "versus.boxes.editor"],
  ["versus.numbers.name", null, null],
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
            <b>{say(s.name)}</b>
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

      <Section n={++n} kicker="editor.principles.kicker" title={say("editor.principles.title")} intro={say("editor.principles.intro")}>
        <ol className="dt-five">
          {[
            say("editor.principles.item.1"),
            say("editor.principles.item.2"),
            say("editor.principles.item.3"),
            say("editor.principles.item.4"),
            say("editor.principles.item.5"),
          ].map((idea, k) => (
            <li key={k}>
              <span className="ih-tab">{say("editor.principles.idea", { number: k + 1 })}</span>
              {idea}
            </li>
          ))}
        </ol>
      </Section>

      <Section
        n={++n}
        kicker="editor.color.kicker"
        title={say("editor.color.title")}
        intro={say("editor.color.intro")}
      >
        <div className="dt-pair">
          <ThemeBox label={say("editor.color.label")} theme={LIGHT} />
          <ThemeBox label={say("editor.color.label.2")} theme={DARK} dark />
        </div>
        <Rules
          rows={[
            [say("editor.color.row.1.name"), say("editor.color.row.1.text", { lightAccent: LIGHT.accent, darkAccent: DARK.accent })],
            [say("editor.color.row.2.name"), say("editor.color.row.2.text", { lightCompareTint: LIGHT["compare-tint"] })],
            [say("editor.color.row.3.name"), say("editor.color.row.3.text")],
          ]}
        />
      </Section>

      <EditorTokens n={++n} />

      <Section n={++n} kicker="editor.type.kicker" title={say("editor.type.title")} intro={say("editor.type.intro", { sans: SANS, mono: MONO })}>
        <div className="dt-pair">
          <div className="dt-box">
            <p className="ih-tab">{say("editor.type.text.1", { sans: SANS })}</p>
            <p style={{ fontSize: "var(--text-lg)", fontWeight: 600 }}>{say("editor.type.text.2")}</p>
            <p className="dt-small">{say("editor.type.text.3", { sans: SANS })}</p>
          </div>
          <div className="dt-box">
            <p className="ih-tab">{say("editor.type.text.4", { mono: MONO })}</p>
            <p style={{ font: "600 var(--text-lg) var(--font-outlier)" }}>{say("editor.type.text.5")}</p>
            <p className="dt-small">{say("editor.type.text.6")}</p>
          </div>
        </div>
        <Rules
          rows={[
            [say("editor.type.row.1.name"), say("editor.type.row.1.text")],
            [say("editor.type.row.2.name"), say("editor.type.row.2.text")],
          ]}
        />
      </Section>

      <EditorScale n={++n} />

      <Section n={++n} kicker="editor.spacingAndCorners.kicker" title={say("editor.spacingAndCorners.title")} intro={say("editor.spacingAndCorners.intro", { steps: inWords(STEPS.length), corners: inWords(CORNERS.length + 1).toLowerCase() })}>
        <div className="dt-box">
          <p className="ih-tab">{say("editor.spacingAndCorners.text.1")}</p>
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
          <p className="ih-tab">{say("editor.spacingAndCorners.text.3")}</p>
          <div className="dt-rad">
            {CORNERS.map(([name, px]) => (
              <span key={name} style={{ borderRadius: px }}>
                {name} · {parseInt(px, 10)}
              </span>
            ))}
            <span style={{ borderRadius: "999px" }}>{say("editor.spacingAndCorners.text.4")}</span>
          </div>
        </div>
      </Section>

      <Section n={++n} kicker="editor.outlines.kicker" title={say("editor.outlines.title")} intro={say("editor.outlines.intro")}>
        <Rules
          rows={[
            [say("editor.outlines.row.1.name"), say("editor.outlines.row.1.text")],
            [say("editor.outlines.row.2.name"), say("editor.outlines.row.2.text")],
            [say("editor.outlines.row.3.name"), say("editor.outlines.row.3.text")],
          ]}
        />
      </Section>

      <Section n={++n} kicker="editor.parts.kicker" title={say("editor.parts.title", { count: inWords(SHARED.length) })} intro={say("editor.parts.intro")}>
        <div className="dt-box">
          <p className="ih-tab">{say("editor.parts.text.1")}</p>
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

      <Section n={++n} kicker="editor.panelDensity.kicker" title={say("editor.panelDensity.title")} intro={say("editor.panelDensity.intro")}>
        <div className="dt-den">
          {DENSITIES.map((d) => (
            <div key={d.tab}>
              <p className="ih-tab">{say(d.tab)}</p>
              {d.bars.map((w, k) => (
                <u key={k} style={{ width: w, marginBottom: k < d.bars.length - 1 ? 6 : 0 }} />
              ))}
              <p>{say(d.text)}</p>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            [say("editor.panelDensity.row.1.name"), say("editor.panelDensity.row.1.text")],
            [say("editor.panelDensity.row.2.name"), say("editor.panelDensity.row.2.text")],
            [say("editor.panelDensity.row.3.name"), say("editor.panelDensity.row.3.text")],
          ]}
        />
      </Section>

      <EditorAnatomy n={++n} />

      <Section n={++n} kicker="editor.theTopBar.kicker" title={say("editor.theTopBar.title")} intro={say("editor.theTopBar.intro")}>
        <div className="dt-box">
          <p className="ih-tab">{say("editor.theTopBar.text.1")}</p>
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
                      {say(b)}
                    </span>
                  ),
                )}
              </span>
            ))}
          </div>
        </div>
        <Rules
          rows={[
            [say("editor.theTopBar.row.1.name"), say("editor.theTopBar.row.1.text")],
            [say("editor.theTopBar.row.2.name"), say("editor.theTopBar.row.2.text")],
            [say("editor.theTopBar.row.3.name"), say("editor.theTopBar.row.3.text")],
          ]}
        />
        <TopBarFits />
      </Section>

      <Section n={++n} kicker="editor.theGallery.kicker" title={say("editor.theGallery.title")} intro={say("editor.theGallery.intro")}>
        <div className="dt-gal">
          {GALLERY_STRIPS.map((g) => {
            const t = g.theme === "dark" ? DARK : LIGHT;
            return (
              <div key={g.tab} className="dt-box">
                <p className="ih-tab">{say(g.tab)}</p>
                <div className="dt-gal__card" style={{ background: t["bg-secondary"], padding: g.pad / 2 }}>
                  <div className="dt-gal__head">
                    {GALLERY_GROUPS.map((group, k) => (
                      <span key={k} className="dt-bar__group">
                        {k > 0 && <i style={{ background: t.border }} aria-hidden="true" />}
                        {group.map((b) => (
                          <span key={b} style={{ background: t["bg-elevated"], color: b === "galleryBar.delete" ? t.destructive : t["text-primary"] }}>
                            {b === "⛶" ? b : say(b)}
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
                <p className="ih-tab">{say(`editor.theGallery.nav.${theme}`)}</p>
                <div className="dt-gal__card" style={{ background: t["bg-secondary"], padding: 12 }}>
                  {PHOTO_NAV.map(({ size, readout, spent }) => (
                    <div key={size} className="dt-gal__head" style={{ justifyContent: "center", gap: 8 }}>
                      {["‹", "›"].map((arrow, k) => (
                        <Fragment key={arrow}>
                          {k === 1 && <span style={{ color: t["text-muted"] }}>{say(readout)}</span>}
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
                <p className="ih-tab">{say(`editor.theGallery.full.${theme}`)}</p>
                <div className="dt-gal__card" style={{ background: t["bg-primary"], padding: 8 }}>
                  <div className="dt-gal__head dt-view__head">
                    {VIEWER_HEADER.map((group, k) => (
                      <span key={k} className="dt-bar__group">
                        {k > 0 && <i style={{ background: t.border }} aria-hidden="true" />}
                        {group.map((b) => (
                          <span
                            key={b}
                            style={
                              b === "viewer.export3"
                                ? { background: t.primary, color: t["primary-foreground"] }
                                : { background: t["bg-elevated"], color: t["text-primary"] }
                            }
                          >
                            {b.length === 1 ? b : say(b as Line)}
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
                          <figcaption>{say(label)}</figcaption>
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
            [say("editor.theGallery.row.1.name"), say("editor.theGallery.row.1.text")],
            [say("editor.theGallery.row.2.name"), say("editor.theGallery.row.2.text")],
            [say("editor.theGallery.row.3.name"), say("editor.theGallery.row.3.text")],
            [say("editor.theGallery.row.4.name"), say("editor.theGallery.row.4.text")],
            [say("editor.theGallery.row.5.name"), say("editor.theGallery.row.5.text")],
            [say("editor.theGallery.row.6.name"), say("editor.theGallery.row.6.text")],
            [say("editor.theGallery.row.7.name"), say("editor.theGallery.row.7.text")],
            [say("editor.theGallery.row.8.name"), say("editor.theGallery.row.8.text")],
            [say("editor.theGallery.row.9.name"), say("editor.theGallery.row.9.text")],
          ]}
        />
      </Section>

      <Section n={++n} kicker="editor.theReviewPanel.kicker" title={say("editor.theReviewPanel.title")} intro={say("editor.theReviewPanel.intro")}>
        <div className="dt-gal dt-rev">
          {REVIEW_SPECIMENS.map((r) => {
            const t = r.theme === "dark" ? DARK : LIGHT;
            return (
              <div key={r.tab} className="dt-box">
                <p className="ih-tab">{say(r.tab)}</p>
                <div className="dt-rev__card" style={{ background: t["bg-secondary"], borderColor: t.border }}>
                  <div
                    className="dt-rev__add"
                    style={
                      r.picker || r.sections.length >= 3
                        ? { background: `color-mix(in srgb, ${t["bg-tertiary"]} 40%, transparent)`, color: t["text-muted"] }
                        : { background: t["bg-tertiary"], color: t["text-secondary"] }
                    }
                  >{say("editor.theReviewPanel.text.1")}</div>
                  {r.sections.map(([name, h, rows]) => (
                    <div key={name} className="dt-rev__section" style={{ height: h / 3, borderColor: t.border }}>
                      <b style={{ color: t["text-muted"] }}>{say(name)}</b>
                      {Array.from({ length: rows }, (_, k) => (
                        <i key={k} style={{ background: t["bg-elevated"] }} />
                      ))}
                    </div>
                  ))}
                  {r.picker ? (
                    <div className="dt-rev__section" style={{ height: r.picker / 3, borderColor: t.border }}>
                      <b style={{ color: t["text-muted"] }}>{say("editor.theReviewPanel.text.2")}</b>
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
            [say("editor.theReviewPanel.row.1.name"), say("editor.theReviewPanel.row.1.text")],
            [say("editor.theReviewPanel.row.2.name"), say("editor.theReviewPanel.row.2.text")],
            [say("editor.theReviewPanel.row.3.name"), say("editor.theReviewPanel.row.3.text")],
            [say("editor.theReviewPanel.row.4.name"), say("editor.theReviewPanel.row.4.text")],
            [say("editor.theReviewPanel.row.5.name"), say("editor.theReviewPanel.row.5.text")],
            [say("editor.theReviewPanel.row.6.name"), say("editor.theReviewPanel.row.6.text")],
            [say("editor.theReviewPanel.row.7.name"), say("editor.theReviewPanel.row.7.text")],
          ]}
        />
      </Section>

      <EnhanceChapter n={++n} />
      <SelectChapter n={++n} />
      <CreateChapter n={++n} />
      <EditChapter n={++n} />
      <BatchChapter n={++n} />

      <Section n={++n} kicker="editor.height.kicker" title={say("editor.height.title")} intro={say("editor.height.intro")}>
        <Rules
          rows={[
            [say("editor.height.row.1.name"), say("editor.height.row.1.text")],
            [say("editor.height.row.2.name"), say("editor.height.row.2.text")],
            [say("editor.height.row.3.name"), say("editor.height.row.3.text")],
            [say("editor.height.row.4.name"), say("editor.height.row.4.text")],
            [say("editor.height.row.5.name"), say("editor.height.row.5.text")],
          ]}
        />
      </Section>

      <Section n={++n} kicker="editor.access.kicker" title={say("editor.access.title")} intro={say("editor.access.intro")}>
        <Rules
          rows={[
            [say("editor.access.row.1.name"), say("editor.access.row.1.text")],
            [say("editor.access.row.2.name"), say("editor.access.row.2.text")],
            [say("editor.access.row.3.name"), say("editor.access.row.3.text")],
            [say("editor.access.row.4.name"), say("editor.access.row.4.text")],
          ]}
        />
        <A11yCards />
      </Section>

      <EditorSource n={++n} />

      <Section n={n + 1} kicker="editor.siteAndEditor.kicker" title={say("editor.siteAndEditor.title")} intro={say("editor.siteAndEditor.intro")}>
        <table className="dt-cmp">
          <thead>
            <tr>
              <td />
              <th scope="col">{say("editor.siteAndEditor.text.1")}</th>
              <th scope="col">{say("editor.siteAndEditor.text.2")}</th>
            </tr>
          </thead>
          <tbody>
            {SITE_VS_EDITOR.map(([what, site, editor]) => (
              <tr key={what}>
                <th scope="row">{say(what)}</th>
                <td>{site ? say(site) : MONO}</td>
                <td>{editor ? say(editor, { sans: SANS }) : MONO}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <Link to="/design-system#site" className="cta cta--ink-outline">{say("editor.siteAndEditor.text.3")}</Link>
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

const SITE_COLORS: { name: Line; value: string; token?: string; use: Line }[] = [
  { name: "siteColor.1.name", value: SITE_BOARD_TOKENS.background, use: "siteColor.1.use" },
  { name: "siteColor.2.name", value: SITE_BOARD_TOKENS["b-card"], token: "--b-card", use: "siteColor.2.use" },
  { name: "siteColor.3.name", value: SITE_BOARD_TOKENS["b-ink"], token: "--b-ink", use: "siteColor.3.use" },
  { name: "siteColor.4.name", value: SITE_BOARD_TOKENS["b-ink-2"], token: "--b-ink-2", use: "siteColor.4.use" },
  { name: "siteColor.5.name", value: AMBER, use: "siteColor.5.use" },
  { name: "siteColor.6.name", value: CUT_RED, use: "siteColor.6.use" },
  { name: "siteColor.7.name", value: NOTE_YELLOW, use: "siteColor.7.use" },
  { name: "siteColor.8.name", value: SITE_BOARD_TOKENS["b-rule-soft"], token: "--b-rule-soft", use: "siteColor.8.use" },
];

const SITE_SPACE: { token: string; use: Line }[] = [
  { token: "space-2xl", use: "siteSpace.space-2xl" },
  { token: "space-xl", use: "siteSpace.space-xl" },
  { token: "space-lg", use: "siteSpace.space-lg" },
  { token: "space-md", use: "siteSpace.space-md" },
  { token: "space-sm", use: "siteSpace.space-sm" },
];

const IN_USE: { to: string; tab: Line; title: Line; text: Line }[] = [
  { to: "/", tab: "inUse.1.tab", title: "inUse.1.title", text: "inUse.1.text" },
  { to: "/architecture", tab: "inUse.2.tab", title: "inUse.2.title", text: "inUse.2.text" },
  { to: "/pricing", tab: "inUse.3.tab", title: "inUse.3.title", text: "inUse.3.text" },
  { to: "/in-the-works", tab: "inUse.4.tab", title: "inUse.4.title", text: "inUse.4.text" },
  { to: "/trail-log", tab: "inUse.5.tab", title: "inUse.5.title", text: "inUse.5.text" },
  { to: "/features", tab: "inUse.6.tab", title: "inUse.6.title", text: "inUse.6.text" },
  { to: "/openraster", tab: "inUse.7.tab", title: "inUse.7.title", text: "inUse.7.text" },
  { to: "/contact", tab: "inUse.8.tab", title: "inUse.8.title", text: "inUse.8.text" },
];

function SiteTab() {
  let n = 0;
  return (
    <>

      <Section n={++n} kicker="site.principles.kicker" title={say("site.principles.title")} intro={say("site.principles.intro")}>
        <div className="dt-boxes">
          {[
            [say("site.principles.row.1.name"), say("site.principles.row.1.text")],
            [say("site.principles.row.2.name"), say("site.principles.row.2.text")],
            [say("site.principles.row.3.name"), say("site.principles.row.3.text")],
            [say("site.principles.row.4.name"), say("site.principles.row.4.text")],
            [say("site.principles.row.5.name"), say("site.principles.row.5.text")],
          ].map(([title, text], k) => (
            <div key={title} className="dt-card">
              <p className="ih-num">{String(k + 1).padStart(2, "0")}</p>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section n={++n} kicker="site.openingAPage.kicker" title={say("site.openingAPage.title")} intro={say("site.openingAPage.intro")}>
        <div className="dt-specimen">
          <p className="ih-tab">{say("site.openingAPage.text.1")}</p>
          <div className="dt-specimen__text">
            <p style={eyebrow}>{say("site.openingAPage.text.2")}</p>
            <p className="dt-specimen__h">{say("site.openingAPage.text.3")}</p>
            <p className="dt-specimen__lede">{say("site.openingAPage.text.4")}</p>
            <p>
              <span className="cta cta--ink cta--lg">{say("site.openingAPage.text.5")}</span>
            </p>
          </div>
          <div className="dt-specimen__show">{say("site.openingAPage.text.6")}<br />{say("site.openingAPage.text.7")}<br />{say("site.openingAPage.text.8")}</div>
        </div>
        <Rules
          rows={[
            [say("site.openingAPage.row.1.name"), say("site.openingAPage.row.1.text", { count: POSTS.length })],
            [say("site.openingAPage.row.2.name"), say("site.openingAPage.row.2.text")],
            [say("site.openingAPage.row.3.name"), say("site.openingAPage.row.3.text")],
            [say("site.openingAPage.row.4.name"), say("site.openingAPage.row.4.text")],
            [say("site.openingAPage.row.5.name"), say("site.openingAPage.row.5.text")],
          ]}
        />
      </Section>

      <Section
        n={++n}
        kicker="site.color.kicker"
        title={say("site.color.title")}
        intro={say("site.color.intro")}
      >
        <div className="dt-swatches">
          {SITE_COLORS.map((c) => (
            <div key={c.name} className="dt-sw">
              <span style={{ background: c.value }} />
              <strong>{say(c.name)}</strong>
              <code>{c.token ? `${c.token} · ${c.value}` : c.value}</code>
              <em>{say(c.use)}</em>
            </div>
          ))}
        </div>
      </Section>

      <Section n={++n} kicker="site.type.kicker" title={say("site.type.title")} intro={say("site.type.intro", { display: DISPLAY, mono: SITE_MONO })}>
        <div className="dt-type">
          <p style={eyebrow}>{say("site.type.eyebrow", { mono: SITE_MONO })}</p>
          <p className="dt-type__title">{say("site.type.pageTitle", { display: DISPLAY })}</p>
          <p className="dt-type__h">{say("site.type.text.5")}</p>
          <p className="dt-type__body">{say("site.type.body", { display: DISPLAY })}</p>
          <p className="dt-type__mono">
            {say("site.type.mono", { date: locale() === "en-US" ? POSTS[0].published : formatDay(POSTS[0].published), count: POSTS.length })}</p>
        </div>
        <Rules
          rows={[
            [say("site.type.row.1.name"), say("site.type.row.1.text")],
            [say("site.type.row.2.name"), say("site.type.row.2.text")],
            [say("site.type.row.3.name"), say("site.type.row.3.text", { display: DISPLAY })],
          ]}
        />
      </Section>

      <Section n={++n} kicker="site.theTab.kicker" title={say("site.theTab.title")} intro={say("site.theTab.intro")}>
        <div className="dt-boxes">
          <div className="dt-card">
            <p className="ih-tab">{say("site.theTab.text.1")}</p>
            <h3>{say("site.theTab.text.2")}</h3>
            <p>{say("site.theTab.text.3")}</p>
          </div>
          <div className="dt-card dt-card--dashed">
            <p className="ih-tab">{say("site.theTab.text.4")}</p>
            <h3>{say("site.theTab.text.5")}</h3>
            <p>{say("site.theTab.text.6")}</p>
          </div>
          <div className="dt-card dt-card--dotted">
            <p className="ih-tab">{say("site.theTab.text.7")}</p>
            <h3>{say("site.theTab.text.8")}</h3>
            <p>{say("site.theTab.text.9")}</p>
          </div>
        </div>
        <Rules
          rows={[
            [say("site.theTab.row.1.name"), say("site.theTab.row.1.text")],
            [say("site.theTab.row.2.name"), say("site.theTab.row.2.text")],
            [say("site.theTab.row.3.name"), say("site.theTab.row.3.text")],
            [say("site.theTab.row.4.name"), say("site.theTab.row.4.text")],
          ]}
        />
      </Section>

      <SiteScale n={++n} />

      <Section n={++n} kicker="site.lines.kicker" title={say("site.lines.title")} intro={say("site.lines.intro")}>
        <div>
          {[
            [say("site.lines.row.1.name"), say("site.lines.row.1.text"), "2px solid var(--b-ink)"],
            [say("site.lines.row.2.name"), say("site.lines.row.2.text"), "2px dashed var(--b-ink)"],
            [say("site.lines.row.3.name"), say("site.lines.row.3.text"), "2px dotted var(--b-ink-2)"],
            [say("site.lines.row.4.name"), say("site.lines.row.4.text"), `2px dashed ${CUT_RED}`],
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

      <Section n={++n} kicker="site.spacing.kicker" title={say("site.spacing.title")} intro={say("site.spacing.intro", { count: inWords(SITE_SPACE.length) })}>
        <div>
          {SITE_SPACE.map((s) => (
            <div key={s.token} className="dt-space" data-token={s.token}>
              <code>
                --{s.token} · {remPx(SITE_TOKENS[s.token])}
              </code>
              <i style={{ width: SITE_TOKENS[s.token] }} />
              <span>{say(s.use)}</span>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            [say("site.spacing.row.1.name"), say("site.spacing.row.1.text")],
            [say("site.spacing.row.2.name"), say("site.spacing.row.2.text")],
            [say("site.spacing.row.3.name"), say("site.spacing.row.3.text")],
          ]}
        />
      </Section>

      <SiteLayout n={++n} />

      <Section n={++n} kicker="site.sheets.kicker" title={say("site.sheets.title")} intro={say("site.sheets.intro")}>
        <div className="dt-sheet">
          <div className="dt-flow">
            <div className="dt-node">
              <p className="ih-tab">{say("site.sheets.text.1")}</p>
              <h3>{say("site.sheets.text.2")}</h3>
              <p>{say("site.sheets.text.3")}</p>
            </div>
            <span className="dt-wire" aria-hidden="true" />
            <div className="dt-node dt-node--d">
              <p className="ih-tab">{say("site.sheets.text.4")}</p>
              <h3>{say("site.sheets.text.5")}</h3>
              <p>{say("site.sheets.text.6")}</p>
            </div>
            <span className="dt-wire" aria-hidden="true" />
            <div className="dt-node">
              <p className="ih-tab">{say("site.sheets.text.7")}</p>
              <h3>{say("site.sheets.text.8")}</h3>
              <p>{say("site.sheets.text.9")}</p>
            </div>
          </div>
          <div className="dt-tb">
            <span>{say("site.sheets.text.10")}<b>{say("site.sheets.text.11")}</b>
            </span>
            <span>{say("site.sheets.text.12")}<b>{say("site.sheets.text.13")}</b>
            </span>
            <span>{say("site.sheets.text.14")}<b>{say("site.sheets.text.15")}</b>
            </span>
          </div>
        </div>
      </Section>

      <Section n={++n} kicker="site.paperThings.kicker" title={say("site.paperThings.title")} intro={say("site.paperThings.intro")}>
        <div className="dt-paper">
          <figure className="dt-print">
            <img src="/images/naji.webp" alt={say("site.paperThings.alt")} width={578} height={778} loading="lazy" />
            <figcaption>
              <span style={eyebrow}>02</span>
              <strong>{say("site.paperThings.text.1")}</strong>
              <span>{say("site.paperThings.text.2")}</span>
            </figcaption>
          </figure>
          <div className="dt-note">
            <strong>{say("site.paperThings.text.3")}</strong>
            <p>{say("site.paperThings.text.4")}</p>
          </div>
          <Rules
            rows={[
              [say("site.paperThings.row.1.name"), say("site.paperThings.row.1.text")],
              [say("site.paperThings.row.2.name"), say("site.paperThings.row.2.text")],
              [say("site.paperThings.row.3.name"), say("site.paperThings.row.3.text")],
            ]}
          />
        </div>
      </Section>

      <Section n={++n} kicker="site.controls.kicker" title={say("site.controls.title")} intro={say("site.controls.intro")}>
        {/* Specimens of the looks, not controls: nothing here does anything. */}
        <div className="dt-controls" aria-label={say("site.controls.label")}>
          <span className="cta cta--ink cta--lg">{say("site.controls.text.1")}</span>
          <span className="cta cta--ink-outline cta--lg">{say("site.controls.text.2")}</span>
          <span className="dt-seg dt-on">{say("site.controls.text.3")}</span>
          <span className="dt-seg">{say("site.controls.text.4")}</span>
          <span className="dt-seg">{say("site.controls.text.5")}</span>
        </div>
        {/* The tiles under /architecture's and this page's headline: .ih-tile. */}
        <div className="ih-tiles dt-tiles-specimen">
          {[
            [say("site.controls.row.1.name"), say("site.controls.row.1.text")],
            [say("site.controls.row.2.name"), say("site.controls.row.2.text")],
            [say("site.controls.row.3.name"), say("site.controls.row.3.text")],
            [say("site.controls.row.4.name"), say("site.controls.row.4.text")],
          ].map(([name, sub], k) => (
            <div key={name} className={k === 0 ? "ih-tile ih-on" : "ih-tile"}>
              <strong>{name}</strong>
              <span>{sub}</span>
            </div>
          ))}
        </div>
        <Rules
          rows={[
            [say("site.controls.row.5.name"), say("site.controls.row.5.text")],
            [say("site.controls.row.6.name"), say("site.controls.row.6.text")],
            [say("site.controls.row.7.name"), say("site.controls.row.7.text")],
          ]}
        />
      </Section>

      <SiteMotion n={++n} />

      <SiteParts n={++n} />

      <Section n={n + 1} kicker="site.inUse.kicker" title={say("site.inUse.title")} intro={say("site.inUse.intro")}>
        <div className="dt-boxes">
          {IN_USE.map((p) => (
            <Link key={p.to} to={p.to} className="dt-card dt-card--link">
              <span className="ih-tab">{say(p.tab)}</span>
              <strong>{say(p.title)}</strong>
              <span>{say(p.text)}</span>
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
    // The path is said, because App routes without the language in it.
    if (next !== tab) navigate({ pathname: pathIn(locale(), "/design-system"), hash: next === "site" ? "#site" : "" }, { replace: true, preventScrollReset: true, state: { keepScroll: true } });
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
        eyebrow={say(o.kicker)}
        title={say(o.title)}
        lede={say(o.lede)}
        tiles={
          <div role="tablist" aria-label={say("page.designSystem.label")} className="ih-tiles">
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
                <strong>{say(t.label)}</strong>
                <span>{say(t.sub)}</span>
              </button>
            ))}
          </div>
        }
        take={
          <TakeAway
            links={[
              ...(FIGMA_FILE ? [{ label: say("take.figma"), href: FIGMA_FILE, away: true }] : []),
              { label: say("take.pdf"), href: "/design-system.pdf", download: "image-horse-design-system.pdf", type: "application/pdf" },
              { label: say(o.doc.label), href: REPO_BLOB + o.doc.path, away: true },
            ]}
            foot={o.foot()}
          />
        }
      />
      <div role="tabpanel" id={`dt-panel-${tab}`} aria-labelledby={`dt-tab-${tab}`} className="dt-panel">
        {tab === "editor" ? <EditorTab /> : <SiteTab />}
      </div>
    </>
  );
}
