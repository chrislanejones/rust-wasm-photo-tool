# Figma import kit

`export.mjs` makes the kit that brings the Figma file ("Image Horse — Design
System") up to the compact Enhance panels. The design system page lists that
file as a known gap, and the kit is the input for closing it. It writes:

- the five compact Enhance panels (Resize & Compress, Adjustments, Levels,
  Presets, AI), in both themes, as editable SVG plus 2× PNG references;
- Resize again in a 1280×650 window, with its sticky Apply bar;
- the editor's tokens as W3C design-token (DTCG) files that Figma can import
  as variables;
- a contact sheet, and a `README.md` for whoever imports the kit
  (`kit-readme.md`, filled in).

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/gate/e2e-server.mjs 4311
```

```bash
node scripts/figma-kit/export.mjs --out ~/image-horse-figma-kit
```

Start the server first; it is the production build that e2e uses. The
exporter's options:

| Option | Default |
| --- | --- |
| `--url` | `http://localhost:4311/` |
| `--photo` | `e2e/fixtures/sky-building.png` |
| `--out` | `image-horse-figma-kit` in the OS temp dir |

Set `PW_CHROMIUM_PATH` to use a Chromium that Playwright did not install, as
for e2e. A run takes about 50 seconds. The pages it opens reach only
localhost.

## How it works

- **`dom2svg.js`** runs in the page and turns the Tool options card into
  SVG. Boxes become rects, text becomes `<text>` and icons become groups. The
  histogram becomes an embedded image, and sliders are drawn from
  `styles.css`. Layer ids are the UI's names, because Figma names layers
  from `id`.
- **`export.mjs`** opens each panel at 1280×800 and 1280×650 in both themes.
  It writes the PNG and the SVG for each, then renders every SVG back and
  compares the two.
- **The check** compares mean colour over 4px blocks. The run fails when more
  than 1.5% of a frame's blocks are off by more than 24 levels. A faithful
  export peaks at 1.2%. Removing the fills, icons or text from `dom2svg.js`
  fails most frames. Removing the slider thumbs fails only one, so a small
  loss can still pass: look at `check/` as well.

## Keeping it current

- **Colours** come from `marketing/src/data/editorTokens.ts`. That file is
  generated from `app/src/styles.css` and drift-tested, so nothing to do here.
- **Panel measurements** in `editor-base.tokens.json` are written into
  `export.mjs` from docs/06.1 §12. Update them when §12 changes.
- **Panels:** a new compact panel needs a line in `PANELS`. When a part
  draws something `dom2svg.js` does not know, the check fails; teach
  `dom2svg.js` before handing the kit to anyone.
