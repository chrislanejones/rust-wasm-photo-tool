# Image Horse — compact Enhance panels, Figma import kit

For the editor's Figma file, "Image Horse — Design System", which predates
the compact Enhance panels (the design-system page lists this as a known
gap). Everything here was captured from a production build of
{{SOURCE}}, in Chromium, with `{{PHOTO}}` loaded, at 1280×800 (and 1280×650
for the sticky Apply). Made by `scripts/figma-kit/export.mjs`; run it again
after the panels change.

## What's inside

| Folder | What | Use it for |
| --- | --- | --- |
| `svg/` | 12 frames: Resize & Compress, Adjustments, Levels, Presets and AI, each Light and Dark, plus Resize at 1280×650 with its sticky Apply bar | Drag into Figma. Each becomes a frame of editable layers |
| `png/` | The same 12 frames as 2× screenshots | Reference to check against. Drop one under its SVG at 50% opacity |
| `tokens/` | `editor-color.light.tokens.json`, `editor-color.dark.tokens.json` ({{COLORS}} colors each), `editor-base.tokens.json` (radius, type and panel dimensions) | Figma variables |
| `check/` | Each SVG rendered back in Chromium, and `report.json` comparing it with its PNG | Trusting the SVGs |
| `preview-contact-sheet.png` | All 12 frames on one page | A quick look |

## The SVGs

They are vectors read from the live layout, not traced pictures:

- **Text** is live text in DM Sans and JetBrains Mono. Both are Google
  fonts that Figma has. Text in the scroll body is clipped where the panel
  clips it.
- **Icons** are the Lucide paths the app draws, as groups named
  `icon-<name>` (for example `icon-lightbulb`).
- **Layers are named** after the UI. Buttons are `Button-<label>`
  (`Button-Levels`) and radios are `Option-<label>` (`Option-Luma`). Toolbars
  and groups are named too (`Enhance-sub-tools`, `Histogram-channels`), as are
  the panel's parts: `tool-panel`, `control-cluster`, `control-row`,
  `row-label`, `slider-track`, `slider-thumb`, `value`.
- **Sliders** are drawn from the stylesheet's values. The track is 4px
  `--bg-tertiary` with 2px radius; the thumb is 16px (20px on gradient
  sliders) `--accent`, placed by the slider's value.
- **Colors** are the sRGB the browser paints. The Tailwind `oklab()` and
  `color-mix()` values are resolved.

Each SVG was rendered back in Chromium and compared with its PNG
(`check/report.json`). {{DIFF}} of pixels differ by more than 40 levels in
a channel: text anti-aliasing and sub-pixel edges, plus what is listed below.

**Not reproduced:**
- soft shadows: the card's elevation and the thumb's glow;
- the scroll body's fade mask ("more below");
- hover and focus states;
- the histogram, which is an embedded bitmap of the chart as drawn (layer
  `histogram-bitmap`), not vectors.

The SVGs give you the layout and the values. To make components, rebuild
each part from them rather than detaching the import: control row, value
box, segmented row, tile, sticky commit bar.

## The tokens

The files use the W3C Design Tokens (DTCG) format, with colors in its
`srgb` object form plus a `hex` field. Import them with Figma's variable
import, or with any DTCG plugin:

- **Colors:** one collection, "Editor color", with two modes. Import
  `editor-color.light.tokens.json` as **Light** and
  `editor-color.dark.tokens.json` as **Dark**. Groups: `surface`, `text`,
  `accent`, `line`, `status`.
- **Base:** `editor-base.tokens.json` is one mode. It holds radius (4 / 6 /
  10), font families and sizes (10 / 12 / 14 / 16), and the `panel`
  measurements below.

The colors come from `app/src/styles.css` by way of
`marketing/src/data/editorTokens.ts`, which a test keeps in step with the
stylesheet. The panel measurements are written into the exporter from
docs/06.1 §12, so update both together.

## The rules the frames follow (docs/06.1-UI-Consistency.md §12)

- **Card:** 260px floating, or 252px docked at 1000px wide or less. The
  floating card is the window height less 60px.
- **Compact rhythm:** 12px between parts in the five Enhance panels, and
  16px everywhere else. Every panel edge is 16px.
- **Inline row:** label, then a track that flexes, then a 48px value box.
  The rows of a cluster share one track start, one track end and one
  value edge, with 8px between rows. Under 200px of content width the
  track drops to a second line.
- **Targets:** tiles and action rows stay at least 44px tall. Compact never
  shrinks a target.
- **Disclosure:** settings most people skip sit behind a disclosure. It is
  named for what it holds and shows its value while closed ("Method &
  presets · Lanczos3").
- **Height floor:** the settings body and the histogram share a 144px (9rem)
  floor. The histogram takes a third of the card, less 13px, and never
  less than 144px. It stays pinned only while the body keeps 144px;
  otherwise it moves to the end of the scroll.
- **Sticky Apply:** Resize's Apply bar sticks to the bottom of the body
  while the panel overflows, and sits in its own place where the panel
  fits. Apply is 6px off the edge either way. It sticks only while the body
  keeps 144px without the bar.
- **Card footer:** 36px, reading "1 of 1 · name".
