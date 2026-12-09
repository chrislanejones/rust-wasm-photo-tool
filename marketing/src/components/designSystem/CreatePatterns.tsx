import { useState } from "react";
import {
  Activity, ArrowLeftRight, ArrowRight, BadgeCheck, Ban, Bold, CaseUpper, ChevronDown, ChevronRight, Circle, Copy,
  Diamond, Droplets, Grid2x2, Hash, Minus, ScanText, Square, Star, Triangle, Type, Waves,
} from "lucide-react";
import { CREATE_HEIGHTS, CREATE_STATUS, CREATE_TILE_DOCS, CREATE_WINDOWS, type CreateTileDoc } from "../../data/designSystem";
import { external } from "../../config";
import { SectionHead, Specimen, source, type Preview } from "./specimen";
import { Btn, Card, Disclosure, Header, InlineRow, Picker } from "./PanelPatterns";
import { Label, Swatches, T } from "./EditPatterns";

/* The Create chapter (UI Refinement Day 3, 12-09-2026).
 *
 * Same rules as the other panel-pattern drawings: static editor markup in the
 * editor's tokens, not the editor. Labels, ranges, order and summaries are
 * the development branch's own; the numbers in the boxes are examples. One
 * tile and one state at a time. The four brushes share one drawing (one
 * cluster, the Stabilizer, a shut "… presets" disclosure), as they share one
 * grammar in the editor. Measured figures come from data/designSystem.ts. */

/** The preset circles, as they sit inside a presets disclosure. */
function Presets({ label, values, unit = "", on }: { label: string; values: readonly number[]; unit?: string; on?: number }) {
  return (
    <span className="ds-pp-presets">
      <span className="ds-t-caption">{label} presets</span>
      <span className="ds-pp-presets__row">
        {values.map((v) => <span key={v} className={v === on ? "is-on" : ""}>{v}{unit}</span>)}
      </span>
    </span>
  );
}

function Stabilizer() {
  return (
    <>
      <Label>Stroke Stabilizer</Label>
      <span className="ds-pp-tiles ds-pp-tiles--four">
        <T icon={Ban} label="Off" on />
        <T icon={Activity} label="Low" />
        <T icon={Waves} label="Med" />
        <T icon={Waves} label="High" />
      </span>
    </>
  );
}

interface BrushSpec { size: string; pct: number; value: string; rows: readonly [string, number, string][]; presets: string; first: readonly [string, readonly number[], string?] }

const BRUSH: Record<string, BrushSpec> = {
  brush: { size: "Brush Size", pct: 30, value: "16", rows: [["Opacity", 100, "100%"], ["Hardness", 75, "75%"]], presets: "Brush presets", first: ["Brush Size", [4, 8, 16, 32]] },
  "clone-stamp": { size: "Brush Size", pct: 20, value: "16", rows: [["Hardness", 50, "50%"], ["Opacity", 100, "100%"]], presets: "Brush presets", first: ["Brush Size", [8, 16, 24, 32]] },
  eraser: { size: "Eraser Size", pct: 30, value: "32", rows: [["Opacity", 100, "100%"], ["Hardness", 75, "75%"]], presets: "Eraser presets", first: ["Eraser Size", [8, 16, 32, 64]] },
  "magic-eraser": { size: "Brush Size", pct: 30, value: "32", rows: [["Hardness", 75, "75%"]], presets: "Brush presets", first: ["Brush Size", [8, 16, 32, 64]] },
};

function BrushPanel({ doc, state }: { doc: CreateTileDoc; state: string }) {
  const b = BRUSH[doc.tileId];
  const open = state === "open";
  return (
    <>
      <Header title={doc.name} />
      {doc.tileId === "brush" && (<><Label>Color</Label><Swatches on={12} /></>)}
      <div className="ds-cluster" style={{ width: "100%" }}>
        <InlineRow label={b.size} pct={b.pct} value={b.value} />
        {b.rows.map(([l, p, v]) => <InlineRow key={l} label={l} pct={p} value={v} />)}
      </div>
      <Stabilizer />
      <Disclosure label={b.presets} summary="" open={open}>
        <Presets label={b.first[0]} values={b.first[1]} on={Number(b.value)} />
        {b.rows.map(([l]) => <Presets key={l} label={l} values={[25, 50, 75, 100]} unit="%" on={l === "Opacity" ? 100 : 75} />)}
      </Disclosure>
    </>
  );
}

function PenPanel({ state }: { state: string }) {
  return (
    <>
      <Header title="Pen" />
      <Label>Stroke Color</Label>
      <Swatches on={12} />
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Stroke Width" pct={8} value="4" /></div>
      <Label value="None">Background</Label>
      <Stabilizer />
      <Disclosure label="Stroke presets" summary="" open={state === "open"}>
        <Presets label="Stroke Width" values={[2, 4, 8, 16]} on={4} />
      </Disclosure>
    </>
  );
}

function BlurPanel({ state }: { state: string }) {
  return (
    <>
      <Header title="Blur Brush" />
      <span className="ds-pp-tiles">
        <T icon={Droplets} label="Blur" on={state === "gaussian"} />
        <T icon={Grid2x2} label="Pixelate" on={state === "pixelate"} />
        <T icon={Square} label="Solid" on={state === "solid"} />
      </span>
      <div className="ds-cluster" style={{ width: "100%" }}>
        <InlineRow label="Brush Size" pct={25} value="32" />
        {state === "gaussian" && <InlineRow label="Blur Intensity" pct={45} value="10px" />}
        {state === "pixelate" && <InlineRow label="Block Size" pct={20} value="16px" />}
      </div>
      {state === "solid" && (<><Label>Color</Label><Swatches on={12} plus={false} /></>)}
      <Stabilizer />
      <Disclosure label="Brush presets" summary="" />
    </>
  );
}

function TextPanel({ state }: { state: string }) {
  const open = state === "open";
  return (
    <>
      <Header title="Text" />
      <Label>Text Color</Label>
      <Swatches on={12} />
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Font Size" pct={25} value="32" /></div>
      <span className="ds-pp-inline"><span className="ds-t-label">Font Family</span><span className="ds-input ds-pp-select">Sans<ChevronDown size={12} /></span></span>
      <span className="ds-pp-tiles is-two"><T icon={Type} label="Normal" on /><T icon={Bold} label="Bold" /></span>
      <Disclosure label="Font Size presets" summary="" />
      <Disclosure label="Background" summary="Text BG" open={open}>
        <div className="ds-cluster" style={{ width: "100%" }}>
          <InlineRow label="Padding" pct={20} value="8px" />
        </div>
        <div className="ds-cluster" style={{ width: "100%" }}>
          <InlineRow label="Opacity" pct={100} value="100%" />
          <InlineRow label="Border" pct={0} value="0px" />
        </div>
      </Disclosure>
      <Disclosure label="Stroke" summary="Off" />
      <Disclosure label="Drop Shadow" summary="Off" />
      <Disclosure label="Text in Box" summary="Top left" />
      <Disclosure label="Placement" summary="" />
    </>
  );
}

function OcrPanel({ state }: { state: string }) {
  return (
    <>
      <Header title="OCR" />
      <Btn primary><ScanText size={14} /> Extract Text</Btn>
      {state === "none"
        ? <span className="ds-t-help">No text detected.</span>
        : <span className="ds-t-help">Reads the text out of the image (Pro).</span>}
      {state === "ready" && <Btn><Copy size={14} /> Copy</Btn>}
    </>
  );
}

function ShapesPanel({ state }: { state: string }) {
  const star = state === "star";
  return (
    <>
      <Header title="Shapes" />
      <span className="ds-pp-tiles">
        <T icon={Square} label="Rectangle" on={!star} /><T icon={Circle} label="Circle" /><T icon={Minus} label="Line" />
        <T icon={Diamond} label="Diamond" /><T icon={Star} label="Star" on={star} /><T icon={Triangle} label="Triangle" />
      </span>
      <Label>Fill Color</Label>
      <Swatches on={1} />
      {star && <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Points" pct={30} value="5" /></div>}
      <Label value="0px">Corner Radius</Label>
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Sloppiness" pct={0} value="0%" /></div>
      <Disclosure label="Stroke" summary="None" />
      <Disclosure label="Shape presets" summary="" open={star}>
        {star && <Presets label="Points" values={[3, 5, 8, 12]} on={5} />}
        <Presets label="Sloppiness" values={[0, 25, 50, 100]} unit="%" on={0} />
      </Disclosure>
      <Disclosure label="Placement" summary="" />
    </>
  );
}

function PinsPanel() {
  return (
    <>
      <Header title="Pins" />
      <span className="ds-pp-tiles"><T icon={Hash} label="Numbers" on /><T icon={Type} label="Letters" /><T icon={CaseUpper} label="Roman" /></span>
      <Label value="1">Next</Label>
      <Label>Color</Label>
      <Swatches on={0} />
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Size" pct={30} value="4" /></div>
      <Disclosure label="Size presets" summary="" />
      <Disclosure label="Placement" summary="" />
    </>
  );
}

function ArrowsPanel() {
  return (
    <>
      <Header title="Arrows & Diagram Shapes" />
      <Label>Stroke Color</Label>
      <Swatches on={12} />
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Stroke Width" pct={30} value="4" /></div>
      <Label>Arrows</Label>
      <span className="ds-pp-tiles is-two"><T icon={ArrowRight} label="Single" on /><T icon={ArrowLeftRight} label="Double" /></span>
      <Label>Flowchart</Label>
      <span className="ds-pp-tiles"><T icon={Square} label="Terminator" /><T icon={Square} label="Data" /><T icon={Square} label="Document" /></span>
      <Label>Basic</Label>
      <span className="ds-pp-tiles"><T icon={Square} label="Pentagon" /><T icon={Square} label="Octagon" /><T icon={Square} label="Cloud" /></span>
      <Label>Block arrows</Label>
      <span className="ds-pp-tiles"><T icon={ArrowRight} label="Block Arrow" /><T icon={ArrowLeftRight} label="Double" /><T icon={ChevronRight} label="Chevron" /></span>
      <Disclosure label="Stroke presets" summary="" />
      <Disclosure label="Placement" summary="" />
    </>
  );
}

function EmojiPanel({ state }: { state: string }) {
  const picked = state === "picked";
  return (
    <>
      <Header title="Emoji" />
      <span className="ds-pp-emoji">{["😀", "😂", "😍", "👍", "🔥", "🎉", "⭐", "❤️"].map((e, i) => <span key={e} className={picked && i === 4 ? "is-on" : ""}>{e}</span>)}</span>
      <span className="ds-t-help" role="presentation">{picked ? "🔥 Selected · click the canvas to place it" : "Pick an emoji, then click the canvas"}</span>
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Size" pct={45} value="64" /></div>
      <Disclosure label="Size presets" summary="" />
    </>
  );
}

function StampsPanel() {
  return (
    <>
      <Header title="Stamps" />
      <Label>Color</Label>
      <Swatches on={0} plus={false} />
      <Label>Stamp</Label>
      <span className="ds-pp-tiles"><T icon={BadgeCheck} label="APPROVED" on /><T icon={BadgeCheck} label="REJECTED" /><T icon={BadgeCheck} label="DRAFT" /></span>
      <span className="ds-pp-inline"><span className="ds-t-label">Word</span><span className="ds-input ds-pp-select">APPROVED</span></span>
      <div className="ds-cluster" style={{ width: "100%" }}><InlineRow label="Size" pct={25} value="48" /></div>
      <Disclosure label="Size presets" summary="" />
      <Disclosure label="Placement" summary="" />
    </>
  );
}


function CreatePanel({ doc, state }: { doc: CreateTileDoc; state: string }) {
  switch (doc.tileId) {
    case "brush": case "clone-stamp": case "eraser": case "magic-eraser": return <BrushPanel doc={doc} state={state} />;
    case "pen": return <PenPanel state={state} />;
    case "blur-brush": return <BlurPanel state={state} />;
    case "text": return <TextPanel state={state} />;
    case "ocr": return <OcrPanel state={state} />;
    case "shapes": return <ShapesPanel state={state} />;
    case "pins": return <PinsPanel />;
    case "arrow": return <ArrowsPanel />;
    case "emoji": return <EmojiPanel state={state} />;
    case "stamps": return <StampsPanel />;
    case "select-objects": return <Header title="Select objects" />;
    default: return null;
  }
}

const YN = (c: string) => (c === "y" ? "✓" : c === "n" ? "✗" : "—");

export function CreateChapter({ preview }: { preview: Preview }) {
  const [tile, setTile] = useState(CREATE_TILE_DOCS[0].tileId);
  const doc = CREATE_TILE_DOCS.find((d) => d.tileId === tile)!;
  const [states, setStates] = useState<Record<string, string>>({});
  const state = states[tile] ?? doc.states[0].id;
  const stateLabel = doc.states.find((s) => s.id === state)!.label;
  return (
    <section className="ds-sec" id="create-panels" aria-labelledby="create-panels-h">
      <SectionHead id="create-panels" eyebrow="12" title="Create chapter">
        The Create tiles on the compact density: what the tool lays down, the numbers that shape it in one cluster, and the
        preset circles in a shut, named disclosure. Pick a tile, then a state.
      </SectionHead>
      <p className="ds-status">{CREATE_STATUS}</p>
      <p className="ds-note">
        What is what on this page: the drawings are <b>simulated examples</b>, static markup you can switch between with
        the pickers, with example values. The tables under them are <b>measured</b> in the editor's development branch.
        Nothing here is a screenshot, and none of it is in a release until the status above says so.
      </p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Create tile" value={tile} options={CREATE_TILE_DOCS.map((d) => ({ id: d.tileId, label: d.name }))} onChange={setTile} />
        <Picker label="Create state" value={state} options={doc.states} onChange={(s) => setStates((m) => ({ ...m, [tile]: s }))} />
      </div>
      <div className="ds-pp-gallery">
        <Specimen preview={preview} label={`${doc.name} · ${stateLabel} · example values`}>
          <Card><CreatePanel doc={doc} state={state} /></Card>
        </Specimen>
        <div className="ds-pp-facts">
          <h3 className="ds-h3">{doc.name}</h3>
          <dl>
            <dt>Tile id</dt><dd><code>create/{doc.tileId}</code>, the same in the URL, the command palette and the right-click menu</dd>
            <dt>Top to bottom</dt><dd>{doc.parts}</dd>
            <dt>Right-click menu</dt><dd>{doc.menu}</dd>
            <dt>Panel only</dt><dd>{doc.panelOnly}</dd>
          </dl>
          <a className="ds-comp__src" href={source(doc.source)} {...external}>
            {doc.source.replace(/^app\/src\//, "")}<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
          </a>
        </div>
      </div>

      <h3 className="ds-h3">One grammar for the brushes</h3>
      <p className="ds-note">
        Brush, Clone Stamp, Eraser and Magic Eraser are one layout: every number of the brush in one cluster of inline rows
        (label, track, value box), so the tracks line up and a value can be typed; the Stroke Stabilizer as four compact
        tiles; and the preset circles in a disclosure named for what they set (“Brush presets”, “Eraser presets”), shut
        by default. The circles keep their names (“Brush Size 16”) and set the same value they set over the track. Text
        and Shapes keep their sections as compact disclosures that name their value while shut. A row already inside a
        disclosure (Text's and Shapes' Stroke Width) keeps its circles right under it: no second disclosure.
      </p>

      <h3 className="ds-h3">Measured</h3>
      <p className="ds-note">
        The height each state's settings need, in CSS px, on the same 1200×800 photo, measured in Light; Dark has the
        same layout, checked by screenshot. Before is the Day 4 tip; after is this change. The brushes lose a third or
        more (Clone Stamp and Eraser 42%, Brush 37%); Text and Shapes about a tenth, because their sections were already
        disclosures. With every section open, Text and Shapes barely change: the presets they gained are counted there.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Create panel heights before and after, measured</caption>
          <thead><tr><th scope="col">State</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {CREATE_HEIGHTS.map((r) => (
              <tr key={r.state}>
                <th scope="row">{r.state}</th><td>{r.before}</td><td>{r.after}</td>
                <td>{r.after <= r.before ? "−" : "+"}{Math.abs(Math.round(((r.after - r.before) / r.before) * 100))}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="ds-h3" id="create-short-windows">Short windows</h3>
      <p className="ds-note">
        Whether the whole panel is in view without scrolling, before → after, at each window; the body is what the Tools
        card leaves the settings there (Create's rail holds thirteen tiles, so its body is shorter than Edit's). Nothing
        is pinned: a taller panel scrolls, and Tab brings each focused control into view.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table">
          <caption className="visually-hidden">Whole panel in view, by window, before and after, measured</caption>
          <thead>
            <tr>
              <th scope="col">State</th>
              {CREATE_WINDOWS.map((w) => <th scope="col" key={w.window}>{w.window} <span className="ds-t-caption">({w.body})</span></th>)}
            </tr>
          </thead>
          <tbody>
            {CREATE_HEIGHTS.map((r) => (
              <tr key={r.state}>
                <th scope="row">{r.state}</th>
                {CREATE_WINDOWS.map((w, i) => <td key={w.window}>{YN(r.fitsBefore[i])} → {YN(r.fitsAfter[i])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ds-t-caption">✓ the whole panel in view, ✗ it scrolls. Docked: at 1000px wide or less the card docks under the top bar at 252px.</p>
    </section>
  );
}
