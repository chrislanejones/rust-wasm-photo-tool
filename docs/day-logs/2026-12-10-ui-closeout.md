# 2026-12-10 — UI Refinement closeout

**Baseline:** master `aaa30d7` (release v9.97; #594, #596, #597, #599, #600,
#601 all merged; push CI 48486501335 green). The brief assumed #600 and #601
were still open; the owner had already merged and released them, so nothing
was replayed or cherry-picked. #602 (fit window ends on a click) is open and
touches `panel-density.tsx` too; it and this change edit different lines.

**Outcome.** The one unmet owner requirement: a panel's commit on the Tools
card's lower edge in a tall window, inline in a short one. Before this only
Resize & Compress did it (its own `mt-auto`). Now one shared marker
(`PanelActionBar foot`, `PanelFoot`, `BatchActionRow`) and one CSS rule
(styles.css "Commit at the foot") do it for Resize, Levels, Crop,
Perspective / Distort / Skew, Canvas Size and every Batch run. ADR-056
amended; DESIGN.md, docs/06.1 §12.13, the design system and the narrow-windows
post synced.

Two interactions found by measuring, not by reading, both fixed: Batch's
mode panel slides in 12px, which against a panel stretched to the body (a)
made the fit check cap Batch at compact in an 898px body and (b) latched the
"more below" chevron over the run button. The fit check now subtracts the
foot's spare margin; the stretched wrapper clips vertically (4px margin keeps
focus rings whole). Both pinned in `e2e/panel-commit-foot.spec.ts`.

**Measured.** Production build, 13 viewports × 13 tools, Dark (Light at three
sizes, same numbers). Table: docs/06.1 §12.13 "Combined, production build".
Every eligible commit's lower edge is 0px from the body's lower content edge
when there is room; the same DOM node is inline when there isn't. No
horizontal overflow anywhere; Undo visible at every size.

**Known limitations (not fixed tonight).**
- 640×400 docked (200% zoom of 1280×800): the settings body is 37px (Resize,
  Adjustments, Levels, Presets) or 2px (two sub-tool rows). The compact master
  bar's third row (#600) costs 36px here; #601's 73px figure predates it.
- 390×844 is the phone shell: upload and download only, no Tools card.
- Real browser zoom is not available headless; 640×400 CSS px stands in.
- The status bar's hints collide at 640px wide ("Alt+/ shortcUndo"); #595
  carries a fix (`49b6d74d`) that never reached master.
- Nightly regression on `0e8c2a9`: `cargo audit` found 0 vulnerabilities
  (unmaintained/unsound warnings only) but failed creating its issue
  (`Resource not accessible by integration`, a token-permission problem).

## The presets rule (owner request, same day)

**Asked.** One site-wide rule, one source of truth: in a tall panel every
numeric control shows its presets directly above its slider (presets,
slider, presets, slider); in a short one no presets at all, only the slider
and the drag-or-type number, as Adjustments; a control that only had presets
becomes a slider.

**Done.** `usePresetsShown(layout)` (components/ui/panel-density.tsx) decides
it: inside an adaptive Tools frame, shown at regular and comfortable, gone at
compact; outside one, the row's layout decides as before. `SizeSlider` is the
only place a preset row is drawn: one branch for both layouts, the row a slot
before the range, so the range is never remounted when the circles come and
go. No new fit logic: the fit check measures the circles, and a panel they
would overflow steps down to compact, which drops them.

- The twelve "… presets" disclosures (Paint ×3, Erase ×2, Stamp ×2, Stamps,
  Shapes ×3, Text) and the two standalone "Stroke Width presets" rows (Text,
  Shapes' Stroke) are gone; each glyph variant (`opacity`, `hardness`,
  `erase`, `blur`, `soft-dots`, `stroke` with its corner, `type-size`,
  `numbers`, Emoji's growing glyphs) moved onto its slider.
  `PresetsDisclosure.tsx` deleted.
- Resize: Scale's and Quality's presets ride on their sliders; "Method &
  presets" is now **Resampling** and holds Method only.
- Preset-only controls are sliders: Text's and Batch › Text's box Corner
  Radius (0 · 16 · 64 · Pill; any radius is safe, the engine keeps the
  bubble's tail clear of the corners, `src/layer.rs` `rad_eff`, no engine
  change); Batch › Resize & Compress › Size and Batch › Crop › Output width
  (one `KeepOrWidthSlider`: Keep at the track's left end, any width in the
  box, 0 is Keep). Batch Crop's width id widened to `"keep" | ${number}`
  (session store, not persisted).
- Shapes › Corner Radius keeps its stacked layout (the Alt corner tiles need
  the width) and gains the number box.
- Named choices stay tiles (Stabilizer, Font Weight, Fit, Format, Blur mode).

**Measured** (`e2e/presets-rule.spec.ts`, every tile at 1440×600 and
1440×1200): at 600 every panel is compact and draws no preset row; at 1200
every roomy panel draws each slider's presets directly over its track, and
none anywhere else. Arrows & Diagram Shapes stays compact at 1200 (its 30
shape tiles overflow), so it shows none there: the fit check doing its job.

docs/06.1 §12.14 (new), §12.10 and §12.13 notes, DESIGN.md, docs/04-Features
and the design system synced.

## Addendum: presets are optional, editing modes are not

**Asked.** Separate the optional preset row from the essential alternate
form; keep Alt per-corner editing at every density; one track mapping that
reaches the whole legal range with the circles at their real positions;
Keep-or-width sliders with no dead gap; Pill only when it is a pill.

**Done.**

- `SizeSlider`: the alternate form (`presetsSlot`, Corner Radius's corner
  tiles) now shows at every density, in the same slot over the same range;
  only the ordinary preset row follows the presets rule. The fit check stays
  as it was: a compact panel that grows with the tiles scrolls.
- One track path for every preset slider: 0–1000 over the legal min, the
  presets and the legal max (`trackStops`). The legal ends are reachable by
  drag, arrows and typing; `PresetRow positions` draws each circle at its
  stop; the mapping is the same with or without circles.
- A focused circle is not pulled away when the panel turns compact: it stays
  until focus leaves it. Found and fixed while testing: focus in the Alt
  tiles counted as "a circle has focus", so closing pinned tiles at compact
  brought the ordinary circles back. Only the ordinary row counts now.
- `KeepOrWidthSlider`: announces "Keep" (`valueText`), labels "· Keep",
  stores null; steps Keep ↔ 16 directly (`keepOrWidth`); widths past the last
  shortcut reachable. Crop bounded 16–3072 (9:16 at 3072 wide is ~16.8 MP,
  inside the tested 24 MP); Resize keeps 16–16384.
- Box Corner Radius: "· Pill" and the lit Pill preset only at 999; the old
  `PILL_FROM = 200` bucketing is gone. No engine change.
- Audited, unchanged: `useAltOverRow` (no stuck Alt: keyup anywhere, window
  blur or leaving the row lets go; no global hijack), Fill Color's "Opacity ·
  Alt" and "Tints & Shades · Ctrl" (swatch-row modes, present at compact).

**Checked.** Unit: size-slider (track stops, alternate form at compact, focus
deferral and its clearing), CornerRadiusControl (500 is not a pill; Alt and
pin at compact), BatchParts.keepOrWidth (new). E2e `presets-rule.spec.ts`:
Corner Radius Alt and pin at 1440×600 (compact), 1440×1080 and 1440×1200
(comfortable), 960×1080 (regular) and 1000×640 (compact), light and dark,
the track node unchanged through each; Batch Size announces Keep and steps
Keep ↔ 16. Browser zoom was not exercised separately (the five windows cover
the heights zoom produces). No release claim.

## Marketing pass (12-11-2026)

**Asked.** Put today's and yesterday's work on the Trail Log, and do what more
helps the marketing site.

**Trail Log.** A **v9.98** entry drafted at the top of
`marketing/src/data/releases.ts` (presets rule, preset-only controls as
sliders, Corner Radius's one-corner mode at every size, the full slider
range, Keep-or-width, commit at the foot, the Batch fixes, "Resampling").
Marked as drafted on the branch: it goes live only when v9.98 is cut and
deployed, and the release routine still sets the real date and regenerates
`commits.ts` and `celebrationStats.ts` from master (`gen-trail-data.mjs`).

**Features page** (`features.ts`): Tools panel density, Shapes' Corner Radius,
Batch Crop's output width and Batch Resize's size now describe the presets
rule and the sliders, not the old disclosures and tiles.

**Site health, measured on the production build** (all 26 pages + 5 posts):
titles, descriptions, one h1 each, no broken images, all 33 internal links
resolve. Fixed:

- **/openraster widened a phone's page by 208px:** the compatibility table's
  screen-reader-only "Yes" labels (position: absolute) escaped its scroll box.
  `.ora-table-wrap` is now their containing block.
- **/design-system at 320px:** long source paths (`…TransformCropSettings.tsx`)
  did not wrap; `.ds-comp__src` breaks anywhere. Now no page scrolls sideways
  at 320, 390, 768 or 1024px.
- **axe (WCAG 2.1 AA), every page clean** except /design-system's drawings of
  disabled editor controls (aria-hidden, exempt):
  - the nav was `role="menubar"` without menubar keys; now a list of links
    with Tools and Learn as disclosure buttons;
  - `--color-ink-3` 58% → 60% (was 4.46:1 on the paper, 178 labels) and the
    cream sections' `--b-accent` 55% → 52% (4.1–4.4:1);
  - Architecture's "planned" labels on the raised card; the ORA demo's hidden
    layer keeps a faded thumbnail and its eye, not faded (unreadable) words;
  - the Naji bar sits in a labelled `<aside>` landmark.
- **Design system:** the five chapters said "In development" or v9.97 apart;
  one `CHAPTER_STATUS` now ("Shipped in v9.97 · drawn with v9.98's presets
  rule"). "All ten at a glance" ignored the page's Light/Dark picker; it
  follows it now.
- **`marketing/e2e/design-system.spec.ts`** (not part of `pnpm gate`): 5 of 35
  were already red on master, stale against the Day 6 redesign; with this
  branch's specimens, 7. All updated to the page as it is: 34 pass, 1
  opt-in screenshot test skipped.

## The owner's laptop check (12-11-2026)

Looking at v9.98 on a laptop, the owner sent Adjustments ("correct - my
laptop is not the tallest") and then Eraser and Pen ("not correct"): both
drew their preset circles, bunched toward the middle of the line, while
Adjustments, which has none, showed the slider and number alone. Two
changes, both in the one place each is decided:

- `usePresetsShown` shows presets at **comfortable only** (a Tools body of
  720 px or more). A laptop's Tools body is about 600 px, regular, so it
  draws none. Measured at 1440×900: Eraser, Pen and Brush regular, no preset
  rows; at 1440×1200 comfortable, presets over every track.
- The circles span the line: `PresetRow` is `justify-between` with no inset,
  and while it is drawn `SizeSlider`'s track stops are the presets
  themselves, so the first preset is the line's start, the last its end, and
  the thumb sits under the circle it matches. A value past the first or last
  preset is typed or scrubbed (the arrows still step the whole legal range);
  without the circles the legal ends rejoin the stops and the whole range
  drags.

Pinned by `size-slider.inline.test.tsx` (comfortable draws, regular and
compact don't; 80 of 50 · 70 · 80 · 90 sits at 667/1000 with the circles,
600/1000 without) and `e2e/presets-rule.spec.ts` (every tile at 600, 900 and
1200 px tall; Brush's three rows end to end with the thumb under each pick).
