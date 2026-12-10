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
