import { useEffect, useState } from "react";
import {
  Aperture, Check, ChevronDown, Contrast, Expand, Eye, EyeOff, FlipHorizontal, FlipVertical, Frame, Grid3x3, ImagePlus,
  Layers, LayoutGrid, Lock, LockOpen, Maximize, Minimize2, Minus, MousePointerClick, Move, RectangleHorizontal,
  RectangleVertical, RotateCcw, RotateCw, Ruler, Scaling, Scan, Scissors, Square, SquareDashed,
  SquareDashedMousePointer, Trash2, X,
} from "lucide-react";
import { EDIT_HEIGHTS, EDIT_STATUS, EDIT_TILE_DOCS, EDIT_WINDOWS, type EditTileDoc } from "../../data/designSystem";
import { external } from "../../config";
import { SectionHead, Specimen, source, type Preview } from "./specimen";
import { Btn, Card, Disclosure, Header, InlineRow, Picker } from "./PanelPatterns";

/* The Edit chapter (UI Refinement Day 4, 12-09-2026).
 *
 * Same rules as the other panel-pattern drawings (PanelPatterns.tsx): static
 * editor markup in the editor's tokens, not the editor. Labels, ranges, order
 * and summaries are the development branch's own; the numbers in the boxes
 * are examples. One tile and one state at a time (two pickers) for the
 * facts, then all ten side by side, each in use, in one theme at a
 * time (its own Light | Dark switch), so the family reads as one. Perspective,
 * Distort and Skew are ONE drawing with the mode's title and gesture line, as
 * they are one panel.
 * Measured figures come from data/designSystem.ts and sit apart. */

type Icon = typeof Check;

/** Minus stood on end: the vertical guide's glyph, as the editor draws it. */
function MinusV({ size }: { size?: number }) {
  return <Minus size={size} style={{ transform: "rotate(90deg)" }} />;
}

export function T({ icon: I, label, on, off, danger }: { icon: Icon | typeof MinusV; label: string; on?: boolean; off?: boolean; danger?: boolean }) {
  return (
    <span className={`ds-pp-tile${on ? " is-on" : ""}${off ? " is-off" : ""}${danger ? " is-danger" : ""}`}>
      <I size={18} />
      {label}
    </span>
  );
}

/** An icon-left tile row (Target, Rulers / Grid, Hide / Reveal). */
export function Row2({ items }: { items: readonly { icon: Icon; label: string; on?: boolean; off?: boolean }[] }) {
  return (
    <span className="ds-pp-row2">
      {items.map(({ icon: I, label, on, off }) => (
        <span key={label} className={`${on ? "is-on" : ""}${off ? " is-off" : ""}`}><I size={14} />{label}</span>
      ))}
    </span>
  );
}

export function Label({ children, value }: { children: string; value?: string }) {
  return <span className="ds-pp-lbl"><span className="ds-t-label">{children}</span>{value && <span className="ds-pp-lbl__v">{value}</span>}</span>;
}

export const SWATCHES = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#8b5a2b", "#6b7280", "#ffffff", "#000000"];

export function Swatches({ on, plus = true, colors = SWATCHES, off }: { on?: number; plus?: boolean; colors?: readonly string[]; off?: boolean }) {
  return (
    <span className={`ds-pp-dots${off ? " is-off" : ""}`}>
      {colors.map((c, i) => <span key={c} className={i === on ? "is-on" : ""} style={{ background: c }} />)}
      {plus && <span className="is-plus">+</span>}
    </span>
  );
}

const RATIOS = [
  { label: "Free", icon: Maximize }, { label: "1:1", icon: Square }, { label: "4:3", icon: RectangleHorizontal },
  { label: "3:2", icon: RectangleHorizontal }, { label: "16:9", icon: RectangleHorizontal }, { label: "9:16", icon: RectangleVertical },
] as const;

const GESTURE: Record<string, string> = {
  perspective: "Drag a corner: its neighbour mirrors it.",
  distort: "Drag any corner anywhere.",
  skew: "Drag an edge: opposite edges stay parallel.",
};

/** Perspective, Distort and Skew: one drawing. */
function WarpPanel({ doc, state }: { doc: EditTileDoc; state: string }) {
  const object = state === "object";
  const status =
    state === "dismissed" ? "No box on the canvas — place one to start"
    : state === "crossed" ? "The corners cross — untangle them or Reset"
    : object ? "Warping Square — stays editable"
    : "Warping layer Background — text & shapes stay editable";
  const ok = object;
  return (
    <>
      <Header title={doc.name} />
      <Label>Target</Label>
      <Row2 items={[{ icon: Layers, label: "Layer", on: !object }, { icon: MousePointerClick, label: "Object", on: object }]} />
      <span className="ds-pp-status"><span className={ok ? "is-ok" : "is-warn"} />{status}</span>
      <span className="ds-t-help">{GESTURE[doc.tileId]}</span>
      {state === "dismissed" ? (
        <span className="ds-pp-tiles is-one"><T icon={Scan} label="Place box" /></span>
      ) : (
        <span className="ds-pp-tiles ds-pp-acts">
          <T icon={Check} label="Apply" off={state !== "object"} />
          <T icon={RotateCcw} label="Reset" off={state === "layer"} />
          <T icon={X} label="Cancel" />
        </span>
      )}
    </>
  );
}

function LayersPanel({ state }: { state: string }) {
  const masked = state === "painting" || state === "idle";
  const tinted = state === "overlay";
  const entry = `Background${masked ? " · masked" : ""}${tinted ? " · tinted" : ""}`;
  return (
    <>
      {state === "paste" && (
        <div className="ds-pp-sect">
          <Header title="Pasted image · 2400 × 1600" />
          <span className="ds-pp-tiles ds-pp-acts">
            <T icon={Minimize2} label="Resize & Compress" on />
            <T icon={Expand} label="Fill" />
            <T icon={ImagePlus} label="New image" />
          </span>
        </div>
      )}
      <Header title="Layers" />
      <span className="ds-pp-inline"><span className="ds-t-label">Layer</span><span className="ds-input ds-pp-select">{entry}<ChevronDown size={12} /></span></span>
      <span className="ds-pp-tiles ds-pp-acts">
        <T icon={Move} label="Move" />
        <T icon={Scaling} label="Resize" />
        <T icon={Aperture} label={masked ? (state === "painting" ? "Painting mask" : "Paint mask") : "Add mask"} on={state === "painting" || state === "add"} />
      </span>
      {state === "add" && (
        <div className="ds-pp-sect">
          <Header title="Add mask" />
          <span className="ds-pp-tiles ds-pp-acts is-two">
            <T icon={Eye} label="Show entire layer" />
            <T icon={EyeOff} label="Hide entire layer" />
            <T icon={SquareDashedMousePointer} label="Reveal selection" off />
            <T icon={SquareDashed} label="Hide selection" off />
          </span>
          <span className="ds-t-help">The selection choices need a selection (Select tool).</span>
          <span className="ds-pp-row1"><Scissors size={14} />Select subject…</span>
        </div>
      )}
      {masked && (
        <div className="ds-pp-sect">
          <div className="ds-pp-head"><span>Layer Mask</span><span className="ds-pp-lbl__v">{state === "painting" ? "Painting" : "Not painting"}</span></div>
          {state === "painting" && (
            <>
              <Label>Brush paints</Label>
              <Row2 items={[{ icon: EyeOff, label: "Hide", on: true }, { icon: Eye, label: "Reveal" }]} />
              <span className="ds-t-help"><kbd className="ds-kbd">X</kbd> swaps · <kbd className="ds-kbd">Ctrl</kbd> <kbd className="ds-kbd">[</kbd> / <kbd className="ds-kbd">]</kbd> size</span>
              <div className="ds-cluster">
                <InlineRow label="Size" pct={22} value="48 px" />
                <InlineRow label="Feather" pct={30} value="30 %" />
              </div>
            </>
          )}
          <span className="ds-pp-tiles ds-pp-acts">
            <T icon={Contrast} label="Invert" />
            <T icon={Check} label="Apply" danger />
            <T icon={X} label="Remove" />
          </span>
        </div>
      )}
      <Disclosure label="Color Overlay" summary={tinted ? "■ 60%" : "Off"} open={tinted}>
        <span className="ds-t-label">Overlay Color</span>
        <Swatches on={0} />
        <div className="ds-cluster"><InlineRow label="Strength" pct={60} value="60 %" /></div>
        <span className="ds-pp-tiles ds-pp-acts is-two"><T icon={Check} label="Apply" /><T icon={X} label="Remove" /></span>
      </Disclosure>
    </>
  );
}

function EditPanel({ doc, state }: { doc: EditTileDoc; state: string }) {
  switch (doc.tileId) {
    case "crop": {
      const off = state === "noimage";
      const locked = state === "locked";
      return (
        <>
          <Header title="Crop" />
          <Label value={locked ? "4:3 · locked" : "Free"}>Ratio</Label>
          <span className="ds-pp-tiles ds-pp-acts">
            {RATIOS.map((r) => <T key={r.label} icon={r.icon} label={r.label} on={locked ? r.label === "4:3" : r.label === "Free"} off={off} />)}
          </span>
          <div className="ds-actions is-wide"><Btn off={!locked}>Apply Crop</Btn></div>
          {!locked && <span className="ds-t-help">{off ? "Open an image to crop it." : "Drag a crop box on the canvas, or pick a ratio."}</span>}
        </>
      );
    }
    case "transform": {
      const off = state === "noimage";
      return (
        <>
          <Header title="Transform" />
          <span className="ds-pp-tiles ds-pp-acts is-two">
            <T icon={FlipHorizontal} label="Flip H" off={off} />
            <T icon={FlipVertical} label="Flip V" off={off} />
            <T icon={RotateCw} label="Rotate 90°" off={off} />
            <T icon={RotateCcw} label="Rotate −90°" off={off} />
          </span>
        </>
      );
    }
    case "perspective":
    case "distort":
    case "skew":
      return <WarpPanel doc={doc} state={state} />;
    case "color-picker": {
      const picking = state === "picking" || state === "history";
      return (
        <>
          <Header title="Color Picker" />
          <div className="ds-actions is-wide"><Btn primary={picking}>{picking ? "Click image to pick" : "Activate Eyedropper"}</Btn></div>
          <span className="ds-pp-picked">
            <span style={{ background: "#786e69" }} />
            <span><b>#786E69</b><small>{picking ? "Hover to magnify · click to pick" : "brush & text color"}</small></span>
          </span>
          {state === "history" && (
            <>
              <span className="ds-pp-lbl"><span className="ds-t-label">Recent Colors</span><span className="ds-pp-lbl__v">Clear</span></span>
              <span className="ds-pp-hist">
                {["#786E69", "#465A3C", "#507DD5"].map((h, i) => <span key={h} className={i === 0 ? "is-on" : ""}><i style={{ background: h }} />{h}</span>)}
              </span>
            </>
          )}
        </>
      );
    }
    case "resize-layer":
      return <LayersPanel state={state} />;
    case "canvas-size": {
      const pending = state === "pending";
      return (
        <>
          <Header title="Canvas Size" />
          <div className="ds-pp-wh">
            <span className="ds-pp-wh__l">W</span><span className="ds-input ds-pp-num">{pending ? "1400" : "1200"}</span>
            <span className="ds-pp-wh__l">H</span><span className="ds-input ds-pp-num">{pending ? "933" : "800"}</span>
            <span className="ds-pp-lock"><Lock size={14} /></span>
          </div>
          <span className="ds-pp-lbl"><span className="ds-t-label">Scale</span><span className="ds-pp-lbl__v">{pending ? "↺ 117%" : "100%"}</span></span>
          <span className="ds-pp-chips">{[10, 25, 50, 75, 100].map((n) => <span key={n} className={!pending && n === 100 ? "is-on" : ""}>{n}</span>)}</span>
          <div className="ds-actions is-wide ds-pp-halves"><Btn off>Remove</Btn><Btn off={!pending}>Resize</Btn></div>
        </>
      );
    }
    case "guides": {
      const locked = state === "locked";
      return (
        <>
          <div className="ds-pp-head"><span>Guides</span>{locked && <span className="ds-pp-lbl__v">Locked</span>}</div>
          <span className="ds-pp-tiles ds-pp-acts is-two">
            <T icon={Minus} label="H" />
            <T icon={MinusV} label="V" />
            <T icon={Trash2} label="Clear" off={!locked} />
            <T icon={locked ? Lock : LockOpen} label="Lock" on={locked} />
          </span>
          <span className="ds-t-label">Guide Color</span>
          <Swatches on={5} />
          {locked && (
            <>
              <span className="ds-t-label">Guides · 3</span>
              <span className="ds-pp-hist">{["H · 267px", "V · 600px", "H · 533px"].map((g, i) => <span key={g} className={i === 2 ? "is-on" : ""}>{g}</span>)}</span>
            </>
          )}
        </>
      );
    }
    case "rulers": {
      const grid = state !== "off";
      return (
        <>
          <Header title="Rulers and Grid" />
          <Row2 items={[{ icon: Ruler, label: "Rulers", on: grid }, { icon: Grid3x3, label: "Grid", on: grid }]} />
          {grid && (
            <>
              <Label>Units</Label>
              <Row2 items={[{ icon: Ruler, label: "Pixels", on: true }, { icon: Ruler, label: "Inches" }, { icon: Ruler, label: "Cm" }]} />
              <div className="ds-pp-sect">
                <Header title="Layout" />
                <span className="ds-pp-tiles ds-pp-acts">
                  <T icon={Grid3x3} label="Square" on={state === "square"} />
                  <T icon={Frame} label="Golden" on={state === "golden"} />
                  <T icon={LayoutGrid} label="Grid" on={state === "grid"} />
                </span>
                <div className="ds-cluster">
                  {state === "square" && <InlineRow label="Spacing" pct={22} value="50 px" />}
                  {state === "grid" && <InlineRow label="Columns" pct={20} value="4" />}
                  {state === "grid" && <InlineRow label="Rows" pct={13} value="3" />}
                  <InlineRow label="Opacity" pct={37} value="40 %" />
                </div>
                <span className="ds-t-label">Color</span>
                <Swatches on={0} plus={false} colors={["#ffffff", "#000000", "#ef4444", "#22c55e", "#06b6d4", "#eab308", "#f97316", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#8b5a2b", "#6b7280", "#d4d4d4"]} />
              </div>
            </>
          )}
        </>
      );
    }
    default:
      return null;
  }
}

const YN = (c: string) => (c === "y" ? "✓" : c === "n" ? "✗" : "—");

const THEMES = [{ id: "light", label: "Light" }, { id: "dark", label: "Dark" }] as const;

/** The state each panel shows in the family grid: the one with the most of
 *  the panel in use, so the ten read as working panels, not empty ones. */
const SHOWCASE: Record<string, string> = {
  crop: "locked", "color-picker": "history", "resize-layer": "painting", "canvas-size": "pending", guides: "locked", rulers: "square",
};

/** All ten Edit panels at once, each in use, in one theme. */
function EditFamily({ preview }: { preview: Preview }) {
  const [theme, setTheme] = useState<"light" | "dark">(preview === "light" ? "light" : "dark");
  // Follow the page's preview picker when it names one theme; its own picker
  // chooses while the page shows both (it used to ignore later page picks).
  useEffect(() => {
    if (preview !== "both") setTheme(preview);
  }, [preview]);
  return (
    <>
      <h3 className="ds-h3" id="edit-family">All ten at a glance</h3>
      <p className="ds-note">
        The same drawings, side by side, so the family reads as one: one title, one hint, the thing each acts on, then
        its actions. Each is shown in use (a ratio locked, a mask being painted, a grid on) with example values.
      </p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Theme" value={theme} options={THEMES} onChange={setTheme} />
      </div>
      <div className="ds-pp-family">
        {EDIT_TILE_DOCS.map((doc, i) => {
          const st = doc.states.find((x) => x.id === SHOWCASE[doc.tileId]) ?? doc.states[0];
          return (
            <Specimen key={doc.tileId} preview={theme} label={`${String(i + 1).padStart(2, "0")} — ${doc.name} · ${st.label}`}>
              <Card><EditPanel doc={doc} state={st.id} /></Card>
            </Specimen>
          );
        })}
      </div>
    </>
  );
}

export function EditChapter({ preview }: { preview: Preview }) {
  const [tile, setTile] = useState(EDIT_TILE_DOCS[0].tileId);
  const doc = EDIT_TILE_DOCS.find((d) => d.tileId === tile)!;
  const [states, setStates] = useState<Record<string, string>>({});
  const state = states[tile] ?? doc.states[0].id;
  const stateLabel = doc.states.find((s) => s.id === state)!.label;
  return (
    <section className="ds-sec" id="edit-panels" aria-labelledby="edit-panels-h">
      <SectionHead id="edit-panels" eyebrow="13" title="Edit chapter">
        The ten Edit tiles on the compact density: the tile's name, the one thing it acts on, the controls it needs and its
        actions, 12px apart. Perspective, Distort and Skew are one panel. Pick a tile, then a state.
      </SectionHead>
      <p className="ds-status">{EDIT_STATUS}</p>
      <p className="ds-note">
        What is what on this page: the drawings are <b>simulated examples</b>, static markup you can switch between with
        the pickers, with example values. The tables under them are <b>measured</b> in the editor's development branch.
        Nothing here is a screenshot, and none of it is in a release until the status above says so.
      </p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Edit tile" value={tile} options={EDIT_TILE_DOCS.map((d) => ({ id: d.tileId, label: d.name }))} onChange={setTile} />
        <Picker label="Edit state" value={state} options={doc.states} onChange={(s) => setStates((m) => ({ ...m, [tile]: s }))} />
      </div>
      <div className="ds-pp-gallery">
        <Specimen preview={preview} label={`${doc.name} · ${stateLabel} · example values`}>
          <Card><EditPanel doc={doc} state={state} /></Card>
        </Specimen>
        <div className="ds-pp-facts">
          <h3 className="ds-h3">{doc.name}</h3>
          <dl>
            <dt>Tile id</dt><dd><code>edit/{doc.tileId}</code>, the same in the URL, the command palette and the right-click menu</dd>
            <dt>Top to bottom</dt><dd>{doc.parts}</dd>
            <dt>Right-click menu</dt><dd>{doc.menu}</dd>
            <dt>Panel only</dt><dd>{doc.panelOnly}</dd>
          </dl>
          <a className="ds-comp__src" href={source(doc.source)} {...external}>
            {doc.source.replace(/^app\/src\//, "")}<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
          </a>
        </div>
      </div>
      <EditFamily preview={preview} />

      <h3 className="ds-h3">One layout for the three warps</h3>
      <p className="ds-note">
        Perspective (a corner and its neighbour move together, a keystone), Distort (any corner, alone) and Skew (an edge
        slides along itself, opposite edges stay parallel) are one four-corner box with three drag rules. Their panel is
        one panel: the title, the lightbulb and the gesture line change with the tile; Target, the status line and the
        actions stay where they are, so switching tiles moves nothing. Target comes before the status, so a long layer
        name, cut with an ellipsis, never pushes it down. Layer moves everything on the active layer as one (the pixels
        are resampled, text and shapes stay editable); Object moves one text or shape. With crossed corners Apply stays
        off and the status says so; Reset and Cancel still work. Esc takes the box off the canvas and leaves Place box.
      </p>

      <h3 className="ds-h3">Layers: what is never hidden</h3>
      <p className="ds-note">
        The layer it acts on is always the first control. While a mask is painted its brush is on screen: Hide or Reveal,
        Size (4–200 px) and Feather (0–100%), with <kbd className="ds-kbd">X</kbd> and the bracket keys said in one line;
        the header says “Painting” or “Not painting”. Apply bakes the mask in and deletes what it hides, so it carries the
        destructive ink; Remove throws the mask away and changes no pixel, so it does not. Color Overlay is a named
        disclosure: shut, it says “Off” or the overlay's color and strength, and it opens by itself on a layer that has
        one. A pending paste puts its own actions first. Add mask keeps its four starting points; the two from the
        selection say why they are off, and Select subject opens Background Removal without sending anything.
      </p>

      <h3 className="ds-h3">Measured</h3>
      <p className="ds-note">
        The height each state's settings need, in CSS px, on the same 1200×800 photo, measured in Light; Dark has the same layout, checked by screenshot.
        Before is the Day 2 tip; after is this change. Layers, the biggest panel, is 42% shorter with no mask and 38%
        shorter while a mask is painted; the warps 21%, Crop 13% (23% with a ratio locked). Rulers and Grid with both
        switched off is 4px taller: its one row now sits 12px under the title, the compact rhythm, where it sat 8px.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Edit panel heights before and after, measured</caption>
          <thead><tr><th scope="col">State</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {EDIT_HEIGHTS.map((r) => (
              <tr key={r.state}>
                <th scope="row">{r.state}</th><td>{r.before}</td><td>{r.after}</td>
                <td>{r.after <= r.before ? "−" : "+"}{Math.abs(Math.round(((r.after - r.before) / r.before) * 100))}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="ds-h3" id="edit-short-windows">Short windows</h3>
      <p className="ds-note">
        Whether the state's last action is in view without scrolling, before → after, at each window; the body is what
        the Tools card leaves the settings there. Nothing is pinned: when a state is taller than the body, the body
        scrolls, and Tab brings each focused control into view.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table">
          <caption className="visually-hidden">Last action in view, by window, before and after, measured</caption>
          <thead>
            <tr>
              <th scope="col">State</th><th scope="col">Last action</th>
              {EDIT_WINDOWS.map((w) => <th scope="col" key={w.window}>{w.window} <span className="ds-t-caption">({w.body})</span></th>)}
            </tr>
          </thead>
          <tbody>
            {EDIT_HEIGHTS.filter((r) => r.fitsAfter !== "------").map((r) => (
              <tr key={r.state}>
                <th scope="row">{r.state}</th><td>{r.action}</td>
                {EDIT_WINDOWS.map((w, i) => <td key={w.window}>{YN(r.fitsBefore[i])} → {YN(r.fitsAfter[i])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ds-t-caption">✓ in view, ✗ one scroll away. Docked: at 1000px wide or less the card docks under the top bar at 252px.</p>
    </section>
  );
}
