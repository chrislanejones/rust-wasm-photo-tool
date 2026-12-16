# ink-3 on paper-3: before and after (12-14)

The marketing site's open menu sheet at 390×844, device scale 2, built from
master `2f8f1dd2` (before) and `fix/marketing-ink3-contrast` (after). The
site is dark only (`color-scheme: dark`, no light theme), so there is one
theme to show.

| | ink-3 | Section counts (Main 3, Tools 9, Learn 8) on paper-3 |
| --- | --- | --- |
| [before](menu-sheet-390-before.png) | `oklch(60% 0.015 50)` | **4.39:1** (under AA) |
| [after](menu-sheet-390-after.png) | `oklch(61% 0.015 50)` | **4.57:1** |

Measured in the browser from computed colors (QC 12-12's Q8 method). The
same pass crawled every internal page at 1280×800: **31 pages, 190 visible
ink-3 text nodes, none under 4.5:1**, before and after.
