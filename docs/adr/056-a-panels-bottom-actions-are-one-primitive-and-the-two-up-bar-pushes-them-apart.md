# ADR-056: A panel's bottom actions are one primitive, and the two-up bar pushes them apart
Date: 2026-09-16   Status: draft

## Context

"The action(s) at the bottom of a settings panel" is one job, and **six panels
were doing it four different ways**: `Button size="large" w-full` (Crop, Color
Picker), a `flex gap-2` of two `Button … flex-1` halves (Canvas Size, Levels),
a segmented Off/On `ToolButtonGroup` (Rulers & Grid), and a bare
`ToolButton className="w-full"` (Remove Object). Chris named the Edit › Crop
"Apply Crop" button as the one he wants, and asked for it to become the shared
vocabulary.

The `Button` primitive was never the drift. `button.tsx`'s own doc comment
already lists **"Apply Crop"** among the canonical `size="large"` uses, and
says width is the caller's business (*"pass `flex-1` for side-by-side, `w-full`
for stacked"*) — which is exactly the axis that fanned out. So the thing that
was missing was a **layout** owner, not a button.

Two further facts were found by measuring, not by looking:

- **The destructive label fails WCAG AA.** "Remove canvas" was
  `text-destructive` on `bg-destructive/15`, which resolves to **3.66:1 light /
  3.98:1 dark** against the 4.5:1 of WCAG 1.4.3 for 12px semibold.
  `lib/styles.ts` already documents the same 3.99:1 dark shortfall for the
  confirm-dialog button that this tint was copied from.
- **The two-up pair does not fit Canvas Size** — see Consequences. That one is
  not settled.

## Decision

A new shared primitive, `app/src/components/ui/panel-action-bar.tsx`:
`PanelActionBar` (the row) + `PanelAction` (the button).

| Choice | What | Why |
|---|---|---|
| Wrapping, not replacing | `PanelAction` renders `Button size="large"`; `button.tsx` is **untouched** | the drift was layout; the button was already right |
| `layout="full"` | one-column `grid` | a grid item stretches to its track, so the action is full-width without carrying `w-full` that `split` would then have to un-set |
| `layout="split"` | `justify-between`, secondary first in source order, each button at its own label width | Chris, 09-16, over two `flex-1` halves |
| Overflow | `flex-wrap` + `[&>*:last-child]:ml-auto` on the row, `whitespace-nowrap shrink-0` on the button | wraps the BUTTON, not the button's text, and the wrapped primary still hugs the right edge |
| Placement | **inline** — last child of panel content, scrolls with it | a sticky footer costs more vertical room than it buys in a 226px sidebar, and needs a second scroll container |
| Icons | **dropped** from Crop, Color Picker, Remove Object; `children` still takes a glyph | three of six carried an icon and three did not; "Apply Crop" does not need a picture of a crop |
| `tone="destructive"` | tint + `text-destructive-strong` | the inline six-class string CanvasResize copied, made a variant |
| `pressed` | lit treatment lifted verbatim from the eyedropper + `aria-pressed` | omitted entirely when unset — `aria-pressed="false"` on a non-toggle is a lie |

Two changes ride with it:

**`ToolButtonOption.active`** in `tool-button-group.tsx` —
`active={opt.active ?? value === opt.id}` and `aria-pressed={opt.active}`, so
the attribute exists only on tiles that opt in. This is what lets an
independent toggle live in a grid that was single-select-only, and it serves
both Guides' **Lock** (three actions + one on/off) and Rulers & Grid.

**`--destructive-strong`** in `styles.css` — `#b91c1c` light (red-700 to
`--destructive`'s red-600), `#ef6a4a` dark (the same hue lifted, because the
tint is the dark thing there). Used for the destructive **label only**; the
tint is unchanged. Both themes now clear at **≈4.9:1** — the CSS comment and
the session's re-measure differ in the second decimal on dark (4.95 vs 4.91),
and both clear 4.5.

## Consequences

+ One vocabulary for a panel commit, and five of six panels adopt it. The sixth,
  Rulers & Grid, deliberately took the tile vocabulary instead: those are two
  on/off **settings**, not commits, and commit weight on "is the grid showing"
  would be the same mismatch pointing the other way.
+ Two accessibility holes close that nobody filed: the eyedropper button's name
  changed under a screen-reader user with nothing saying it was on, and the
  destructive label was under AA in both themes.
+ Guides and Wand › Selection are now the same primitive, so the app's two 2×2
  tile grids stop being one hand-rolled grid and one component.
- **The pushed-apart layout does not fit Canvas Size, and this is open.**
  Measured at the real 226px column: secondary **124** + gap **8** + primary
  **114** = **246px**, over by 20 *before* the dynamic `→ 1920×1080` suffix
  appears (which takes it to **325px**). It degrades by wrapping rather than
  overflowing, so it lands as a two-row staircase: **54px → 84px** idle. Still
  better than the `flex-1` pair it replaces (109×**70**, labels broken over
  three lines) but it is ragged. Three options are on the table — leave it, add
  a stacked full-width `layout` for that panel, or drop the redundant dimension
  suffix — and **Chris picks, this ADR does not**.
  **Resolved 09-22-2026 (Chris: "side by side")** — the third option, taken
  further: the suffix is gone AND the visible labels are the verbs, **Remove**
  and **Resize** (80 + 70px, one row, 38px bar, measured in Chromium, with and
  without a pending target). The accessible names keep the object, "Remove
  canvas" / "Resize canvas to W×H".
- **Rulers & Grid changes behavior**, not just looks: 4 buttons (two segmented
  Off/On groups) become 2 toggles, and `onChange` fires unconditionally, so
  **clicking a lit toggle now turns it OFF**. The old "On" was idempotent.
- **Tab order flipped in Canvas Size** — Remove now precedes Resize. That is a
  direct, unavoidable consequence of secondary-left; source order *is* the
  layout in a `justify-between` row.
- Guides ships `columns={4}` (51×71 tiles, one row, 71px) rather than
  `columns={3}`, which reproduces the Wand grid's tile size **exactly** (70×71)
  and strands Lock alone on a row with two dead cells. Tile-size consistency
  lost to row count; a future Guides action makes that the wrong trade.
- A second destructive token now exists. `--destructive` and
  `--destructive-strong` differing only in lightness is the kind of pair that
  gets picked by coin-flip six months out if nothing says which is for ink.

## Amendment, UI Refinement Day 6 (12-09-2026): Resize's immediate pair

Resize & Compress's **Resize Image** and **Compress Image** leave the
`PanelActionBar`. They act at once, so they were never a draft's commit, and
sharing one row with the look of Apply made the one real commit easy to miss.
They are now two `ActionTile compact` tiles, icon above label, from the same
family as Select's actions, in a two-column group named "Quick actions,
applied at once". Apply is its own full-width `Button size="large"`, the last
part of the panel: at the foot of a tall settings body, and reached by
scrolling in a short one. This keeps this ADR's rules ("an immediate action is
never dressed as an Apply"; inline, not sticky; no second scroll region). It
narrows only where the immediate actions live: a panel with a draft keeps its
commit in a bar of its own, and its at-once actions are tiles above it.
Measured and pinned in `e2e/ui-refinement-adaptive.spec.ts`; see
docs/06.1-UI-Consistency.md §12.13.

## Amendment, closeout (12-10-2026): commits sit at the foot when there is room

A tall panel's one commit (Apply, Run) now sits at the bottom of the Tools
settings body when the body is regular or comfortable (480px and up,
docs/06.1-UI-Consistency.md §12.13) and the content fits. In a compact body,
or when the content overflows, it stays inline after the last control and is
reached by scrolling, as before. The marker is `PanelFoot`
(`[data-panel-foot]`) in `panel-action-bar.tsx`; `PanelActionBar foot` wraps
it. The CSS ("Foot-anchored actions" in `styles.css`) applies only inside
`[data-tools-body]` at regular or comfortable density and not when the pinned
histogram is present: the body's child gets `min-height: 100%`, each ancestor
of the foot becomes a `flex: 1 0 auto` column, and the foot takes
`margin-top: auto`. Normal flow only, so this ADR's rules hold: no overlay, no
`fixed` or `sticky`, no second scroll region, no per-tool height numbers, and
the commit is still last in DOM and Tab order.

Users: Resize & Compress's Apply, Levels (`split`), Crop's Apply Crop,
Perspective / Distort / Skew's Apply–Reset–Cancel group, Canvas Size
(`halves`), and the Batch Run rows of Logo, Text, Crop, Resize, Rename, Redact
and Strip Info through `BatchActionRow foot`
(`app/src/features/tools/settings/BatchParts.tsx`). `BatchActionRow lead`
puts Redact's and Strip Info's warning inside the row so it moves with Run.
Inline on purpose: Select's Apply refine (it belongs to Refine), AI Rename
(its Run sits with its results), Adjustments (no commit, edits apply live),
and Levels with the pinned histogram, which already takes the floor.

One coupling fixed: `usePanelBudget` in `panel-density.tsx` now subtracts the
foot's auto margin before calling a panel overflowing. Without it a stretched
panel touched the floor exactly, a sliding-in panel's transform poked a few
px past, and Batch panels stepped down to compact even at 1080×1920. Pinned
by the unit test "FIT: a foot-anchored commit's auto margin is room it took,
not overflow" and by e2e geometry at the closeout matrix (§12.14).
`PerPhotoRegion`'s `fill` prop is gone; Resize's old `mt-auto` + `min-h-full`
stretch was its only user.

Pre-mortem: the warning sign is a panel adding a fixed height, `sticky`, or
its own `mt-auto` / `min-h-full` stretch instead of `foot`.

## Alternatives rejected

1. **Change the `Button` primitive** — add a `panelFooter` size or fix width
   there. `size="large"` is already correct and used outside panels (Export,
   Delete All); the fan-out was in how callers arranged it.
2. **Two equal `flex-1` halves** (the pre-existing shape). Canvas Size's primary
   label grows, and under `flex-1` it wrapped to three lines and dragged its
   sibling to the same height — **54px → 70px for both buttons** the moment the
   dimensions changed.
3. **A sticky/pinned footer.** Needs a scroll container the sidebar does not
   have, and takes permanent vertical space from short panels.
4. **Canonize the failing tint as a shared `destructive` variant.** It would
   have made **3.66:1** the app-wide standard for destructive panel text. The
   opposite of the point of a shared primitive.
5. **A solid destructive fill**, like `CONFIRM_DESTRUCTIVE`. That is a dialog's
   final "yes, delete it"; this is a panel control you can hit by accident, and
   it should not carry the same weight.

## Pre-mortem

It is six months later and this was a mistake. Most likely reason: **the Canvas
Size raggedness was never resolved**, because it looks tolerable and nothing
fails on it. A shared primitive that one of its five callers has to live around
stops being a vocabulary and becomes a suggestion — the next panel with a wide
pair quietly reaches for `flex-1` again with a comment saying "doesn't fit the
bar", and the four constructs start growing back one exception at a time.
**The warning sign is a `className` on a `PanelAction` that changes its width**
(`flex-1`, `w-full`, `min-w-*`) — that is the drift this file exists to end,
re-entering through the escape hatch.

Second most likely: `ToolButtonOption.active` is used as a general-purpose
override rather than for genuine toggles, giving a plain action a lit state and
an `aria-pressed` it has no business carrying. The warning sign is `active:`
set on an option whose handler does not flip a boolean.

## Pre-existing findings this work surfaced but did not cause

- **A lit `ToolButton`'s label measures 2.24:1 on the light theme.** That is
  every lit tile in the app, not anything introduced here. `lib/styles.ts`
  logs the **2.67:1** *non-text* version of this shortfall as "KNOWN,
  ACCEPTED" and traces it to `--accent` itself; the worse **text** shortfall
  appears nowhere in that note. Same root cause, same fix (a darker light-mode
  accent, applied once at the source), and it is not this ADR's to make.
