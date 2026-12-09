import { useState } from "react";
import {
  ArrowDownFromLine, ArrowUpFromLine, BookOpenCheck, Circle, CircleDot, CopyPlus, Eraser, Feather, GitCompareArrows,
  Grip, Image, LoaderCircle, Maximize2, Mic, Minus, Plus, Redo2, Scissors, Settings, Sparkles, Spline, SquareDashed,
  SquareDashedX, Trash2, Undo2, UserRound, Wrench,
} from "lucide-react";
import {
  SELECT_HEIGHTS, SELECT_MODE_DOCS, SELECT_STATUS, TOP_BAR_FITS, TOP_BAR_ORDER, type SelectModeDoc,
} from "../../data/designSystem";
import { external } from "../../config";
import { SectionHead, Specimen, source, type Preview } from "./specimen";
import { Btn, Card, Disclosure, Header, InlineRow, Picker, type Density } from "./PanelPatterns";

/* The Select chapter and the top bar (UI Refinement Day 2, 12-09-2026).
 *
 * Same rules as the other panel-pattern drawings (PanelPatterns.tsx): static
 * editor markup in the editor's tokens, not the editor. The labels, ranges,
 * order and summaries are the development branch's own; the numbers in the
 * boxes are examples. The pickers are the only interactive part, and each
 * changes the picture beside it. Measured figures come from data/designSystem.ts
 * and are shown apart from the drawings. */

// ── the Select panel ─────────────────────────────────────────────────────

const SELECT_STATES = [
  { id: "none", label: "Nothing selected" },
  { id: "selected", label: "Selected" },
  { id: "refine", label: "Refine open" },
  { id: "preview", label: "Preview, Refine closed" },
  { id: "busy", label: "Refining" },
  { id: "nopm", label: "PatchMatch off" },
  { id: "noimage", label: "No image" },
] as const;
export type SelectState = (typeof SELECT_STATES)[number]["id"];

const ACTIONS = [
  { label: "All", icon: SquareDashed },
  { label: "Deselect", icon: SquareDashedX },
  { label: "Copy", icon: CopyPlus },
  { label: "Cut", icon: Scissors, destructive: true },
  { label: "Delete", icon: Trash2, destructive: true },
  { label: "Remove", icon: Eraser, destructive: true },
] as const;

const OPS = [Grip, CircleDot, Spline, Feather, Maximize2];

/** The Select panel's settings body. `refineOpen` overrides the state's own
 *  Refine (the adaptive drawing opens it at regular and comfortable). */
export function SelectBody({ doc, state, refineOpen, d = "compact" }: {
  doc: SelectModeDoc; state: SelectState; refineOpen?: boolean; d?: Density;
}) {
  const has = state !== "none" && state !== "noimage";
  const off = state === "noimage";
  const coverage = has ? "Selected 9.4% · 94,380 px" : "Nothing selected";
  const summary = state === "busy" ? "Refining…" : state === "preview" ? "Preview not applied" : has ? "" : "Needs a selection";
  const actions = state === "nopm" ? ACTIONS.slice(0, 5) : ACTIONS;
  return (
    <>
      <Header title={doc.name} />
      <span className="ds-pp-cov">{state === "preview" ? "Selected 10.4% · 0.1 MP" : coverage}</span>
      {doc.tolerance ? (
        <div className="ds-cluster">
          <InlineRow label="Tolerance" pct={20} value="24" off={off} />
          {doc.edge && <InlineRow label="Edge threshold" pct={33} value="90" off={off} />}
        </div>
      ) : (
        <span className="ds-t-help">{doc.hint}</span>
      )}
      <div className="ds-pp-tiles ds-pp-acts" data-tile={d}>
        {actions.map(({ label, icon: Icon, ...a }) => (
          <span
            key={label}
            className={`ds-pp-tile${"destructive" in a ? " is-danger" : ""}${off || (!has && label !== "All") ? " is-off" : ""}`}
          >
            <Icon size={20} />
            {label}
          </span>
        ))}
      </div>
      <Disclosure label="Refine" summary={summary} open={refineOpen ?? (state === "refine" || state === "busy")}>
        <span className={`ds-pp-airow ds-pp-cleanup${has ? "" : " is-off"}`}><Sparkles size={14} /> Clean Up</span>
        <span className={`ds-pp-segs${has ? "" : " is-off"}`}>
          {OPS.map((Icon, i) => <span key={i} className={i === 1 ? "is-on" : ""}><Icon size={14} /></span>)}
        </span>
        <div className="ds-cluster"><InlineRow label="Holes" pct={3} value="6 px" off={!has} /></div>
        {!has && <span className="ds-t-help">Select something to refine it.</span>}
        <div className="ds-actions is-wide"><Btn off={!has || state === "busy"}>Apply</Btn></div>
      </Disclosure>
      {state === "busy" && <span className="ds-t-help ds-pp-busy"><LoaderCircle size={12} className="ds-spin" /> Refining selection…</span>}
    </>
  );
}

function SelectPanel({ doc, state }: { doc: SelectModeDoc; state: SelectState }) {
  return <Card><SelectBody doc={doc} state={state} /></Card>;
}

export function SelectChapter({ preview }: { preview: Preview }) {
  const [tool, setTool] = useState(SELECT_MODE_DOCS[0].id);
  const [state, setState] = useState<SelectState>("selected");
  const doc = SELECT_MODE_DOCS.find((m) => m.id === tool)!;
  return (
    <section className="ds-sec" id="select-panels" aria-labelledby="select-panels-h">
      <SectionHead id="select-panels" eyebrow="11" title="Select chapter">
        The six Select tiles share one compact panel: the tile's name, how much is selected, only the setting that mode
        uses, six actions, and Refine behind one disclosure. Pick a tile, then a state.
      </SectionHead>
      <p className="ds-status">{SELECT_STATUS}</p>
      <p className="ds-note">
        What is what on this page: the drawings are <b>simulated examples</b>, static markup you can switch between with
        the pickers, with example numbers. The table under them is <b>measured</b> in the editor's development branch.
        Nothing here is a screenshot, and none of it is in a release until the status above says so.
      </p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Select tile" value={tool} options={SELECT_MODE_DOCS.map((m) => ({ id: m.id, label: m.name }))} onChange={setTool} />
        <Picker label="Select state" value={state} options={SELECT_STATES} onChange={setState} />
      </div>
      <div className="ds-pp-gallery">
        <Specimen preview={preview} label={`${doc.name} · ${SELECT_STATES.find((s) => s.id === state)!.label} · example values`}>
          <SelectPanel doc={doc} state={state} />
        </Specimen>
        <div className="ds-pp-facts">
          <h3 className="ds-h3">{doc.name}</h3>
          <dl>
            <dt>Tile id</dt><dd><code>select/{doc.tileId}</code>, the same in the URL, the command palette and the right-click menu</dd>
            <dt>Gesture</dt><dd>{doc.gesture}</dd>
            <dt>Its setting</dt><dd>{doc.controls}</dd>
            <dt>Shared by all six</dt><dd>The selection readout, the six actions and Refine</dd>
          </dl>
          <a className="ds-comp__src" href={source("app/src/features/tools/settings/SelectSettings.tsx")} {...external}>
            features/tools/settings/SelectSettings.tsx<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
          </a>
        </div>
      </div>

      <h3 className="ds-h3">Top to bottom</h3>
      <ol className="ds-pp-key-list">
        <li><b>Title and lightbulb.</b> The tile's own name. The one lightbulb holds the mode, the gesture, the selection shortcuts and where Combine lives.</li>
        <li><b>How much is selected.</b> Always there, “Nothing selected” included, announced politely as it changes. It reads the engine's count, not the drawing. It sits above the mode's controls, so switching tiles moves neither it nor the title.</li>
        <li><b>The mode's own setting.</b> Tolerance (0–120) for Magic Wand and Color Range; Tolerance and Edge threshold (10–255) for Edge-aware, as inline rows with a box you can type into. The lasso and the marquees have no setting, so they show one line on how to make the gesture instead of two switched-off sliders.</li>
        <li><b>Six actions, three across.</b> All, Deselect, Copy keep the pixels; Cut, Delete, Remove change them and carry the destructive ink on their icon. All works with nothing selected; the rest wait for a selection. Remove is only there while PatchMatch is on.</li>
        <li><b>Refine.</b> Closed by default, and while closed it says what matters: a preview not yet applied, a refinement running, or that it needs a selection.</li>
      </ol>

      <h3 className="ds-h3">Refine: one action, one choice, one value</h3>
      <p className="ds-note">
        Clean Up is an <b>action</b>: one press runs the preset (specks under 4 px out, pinholes under 6 px filled, the
        edge smoothed and pulled in 1 px) as one undo step. The five operations are a <b>choice</b>: Islands (0–200),
        Holes (0–200), Smooth (0–8), Feather (0–8) and Expand (−10–10) are one radio group, icon-only with their names on
        hover and to a screen reader, and the row under them edits the one you picked. Moving it previews the result on
        the selection; Apply commits it as one step. Feather is different: it softens a <i>mask</i> made from the
        selection (Layers → Add mask), not the selection, so a Feather-only change leaves Apply off. Closing Refine hides
        the controls without cancelling a preview; leaving the tool or switching photos ends it.
      </p>

      <h3 className="ds-h3">Combine lives in Review</h3>
      <p className="ds-note">
        How a new selection meets the one you have (New, Add, Subtract, Intersect) is not on this panel. It is Combine,
        in the Review panel (<kbd className="ds-kbd">Alt</kbd> <kbd className="ds-kbd">R</kbd>), and the same control is
        the first row of the right-click menu on any Select tile, followed by this panel's own actions. Holding{" "}
        <kbd className="ds-kbd">Shift</kbd> adds and <kbd className="ds-kbd">Alt</kbd> subtracts for one gesture,
        whatever Combine says.
      </p>

      <h3 className="ds-h3">Measured</h3>
      <p className="ds-note">
        The height the panel's settings need, in CSS px, Magic Wand with a selection on the same 1200×800 photo; Dark and
        Light measured the same. Before, Refine was always open; after, it is shown closed (the default) and open. The
        body is what the Tools card gives the settings at that window height; “actions in view” counts the six actions
        you can press without scrolling. With Refine closed the panel is 65% shorter, 39% with it open; Edge-aware, one
        row taller, is 60% shorter.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Select panel height before and after, measured</caption>
          <thead>
            <tr>
              <th scope="col">Window</th><th scope="col">Body</th><th scope="col">Before</th>
              <th scope="col">After, closed</th><th scope="col">After, open</th>
              <th scope="col">Scroll before → closed / open</th><th scope="col">Actions in view</th>
            </tr>
          </thead>
          <tbody>
            {SELECT_HEIGHTS.map((r) => (
              <tr key={r.viewport}>
                <th scope="row">{r.viewport}</th><td>{r.body}</td><td>{r.before}</td><td>{r.closed}</td><td>{r.open ?? "—"}</td>
                <td>{r.scrollBefore} → {r.scrollClosed} / {r.scrollOpen ?? "—"}</td><td>{r.reach}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ds-t-caption">
        At 200% zoom the docked card leaves the settings a 49px window, before and after; the title and the selection
        readout now fill it, where before it showed the title and the start of a slider. “—”: not measured.
      </p>
    </section>
  );
}

// ── the top bar ──────────────────────────────────────────────────────────

const WIDTHS = [{ id: "labeled", label: "Labeled (bar 980px or wider)" }, { id: "compact", label: "Compact (narrower)" }] as const;

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="ds-tb__pill">{children}</span>;
}
function I({ icon: Icon, label }: { icon: typeof Undo2; label?: string }) {
  return <span className={`ds-tb__btn${label ? " has-label" : ""}`}><Icon size={14} />{label}</span>;
}

function TopBarDrawing({ compact }: { compact: boolean }) {
  return (
    <div className={`ds-tb${compact ? " is-compact" : ""}`}>
      <span className="ds-tb__side">
        <Pill><I icon={Undo2} /><I icon={Redo2} /></Pill>
        <Pill><I icon={Minus} />{!compact && <span className="ds-tb__pct">100%</span>}<I icon={Plus} /></Pill>
      </span>
      <span className="ds-tb__mid">
        {!compact && <span className="ds-tb__rule" />}
        <Pill>
          <I icon={Mic} label={compact ? undefined : "Voice"} />
          <I icon={Wrench} label={compact ? undefined : "Tools"} />
          <I icon={Image} label={compact ? undefined : "Gallery"} />
          <I icon={BookOpenCheck} label={compact ? undefined : "Review"} />
        </Pill>
        {!compact && <span className="ds-tb__rule" />}
      </span>
      <span className="ds-tb__side is-end">
        <Pill><I icon={ArrowUpFromLine} /><I icon={Circle} /><I icon={GitCompareArrows} /><I icon={ArrowDownFromLine} /></Pill>
        {!compact && <span className="ds-tb__rule" />}
        <Pill><I icon={Settings} /><I icon={UserRound} /></Pill>
      </span>
    </div>
  );
}

export function TopBarSection({ preview }: { preview: Preview }) {
  const [w, setW] = useState<(typeof WIDTHS)[number]["id"]>("labeled");
  return (
    <section className="ds-sec" id="top-bar" aria-labelledby="top-bar-h">
      <SectionHead id="top-bar" eyebrow="16" title="Top bar">
        One row over the canvas. The controls that act on the whole document come first, then the panels, then the file.
      </SectionHead>
      <p className="ds-status">History and Zoom side by side: {SELECT_STATUS}</p>
      <ol className="ds-pp-key-list">
        {TOP_BAR_ORDER.map((g) => <li key={g.group}><b>{g.group}.</b> {g.what}</li>)}
      </ol>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Bar width" value={w} options={WIDTHS} onChange={setW} />
      </div>
      <div className="ds-tb-spec">
        <Specimen preview={preview} label={`Top bar · ${w === "compact" ? "compact, icons only, no zoom percent" : "labeled"}`}>
          <TopBarDrawing compact={w === "compact"} />
        </Specimen>
      </div>
      <p className="ds-t-caption">
        A simulated drawing of the bar's order and grouping, not the editor. Voice is drawn as the button it is in the
        panel group; its own pop-up is documented with Voice.
      </p>
      <h3 className="ds-h3">When it goes compact</h3>
      <p className="ds-note">
        The bar decides by its own width (the window less the side panels it clears), not by the window's. Under 980px it
        drops the labels and the zoom percent and spreads the buttons across the row; every button stays, Undo and Redo
        included, and nothing wraps to a second row. At 1000px or less the whole bar gives way to the dock's master bar,
        which keeps its own two rows of panels and file actions; History and Zoom are not forced into it: there they are
        the right-click menu's App-wide row and the shortcuts (<kbd className="ds-kbd">Ctrl</kbd>{" "}
        <kbd className="ds-kbd">Z</kbd>, <kbd className="ds-kbd">Alt</kbd> <kbd className="ds-kbd">=</kbd>,{" "}
        <kbd className="ds-kbd">Alt</kbd> <kbd className="ds-kbd">−</kbd>). The right-click menu's own row keeps History
        on the left and Zoom on the right: a menu row, a different pattern.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table">
          <caption className="visually-hidden">Top bar layout by window and panels, measured</caption>
          <thead><tr><th scope="col">Window</th><th scope="col">Panels open</th><th scope="col">Bar width</th><th scope="col">Layout</th></tr></thead>
          <tbody>{TOP_BAR_FITS.map((r) => <tr key={`${r.window}-${r.panels}`}><th scope="row">{r.window}</th><td>{r.panels}</td><td>{r.bar}</td><td>{r.layout}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="ds-note">
        Keyboard order is the screen's order: Undo, Redo, Zoom out, Zoom in, Voice, Tools, Gallery, Review, New, Compare,
        Compare two photos, Export, Settings, the account. A disabled button (Undo with no history, Zoom in at 3200%)
        keeps its place and is skipped by Tab.
      </p>
      <a className="ds-comp__src" href={source("app/src/components/TopBar/TopBar.tsx")} {...external}>
        components/TopBar/TopBar.tsx<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
      </a>
    </section>
  );
}
