import { useState, type ReactNode } from "react";
import { MapPinOff, ScanEye, TriangleAlert, X } from "lucide-react";
import { BATCH_HEIGHTS, BATCH_PANELS, BATCH_REACH, BATCH_STATUS, type BatchPanelDoc } from "../../data/designSystem";
import { external } from "../../config";
import { SectionHead, Specimen, source, type Preview } from "./specimen";
import { Btn, Card, Disclosure, Header, InlineRow, Picker } from "./PanelPatterns";

/* The Batch chapter (UI Refinement Day 5, 12-09-2026).
 *
 * Same rules as the other panel-pattern drawings (PanelPatterns.tsx): static
 * editor markup in the editor's tokens, not the editor. The labels, choices,
 * order and the scope sentences are the development branch's own (the scope
 * wording is lib/batchScope.ts, word for word); the counts, names and values in
 * the drawings are examples. Nothing here runs anything. */

// ── drawing primitives ───────────────────────────────────────────────────

/** Main | Exceptions, with their counts (BatchGroupToggle). */
function Groups({ main, exceptions, on = "main" }: { main: number; exceptions: number; on?: "main" | "exceptions" }) {
  return (
    <span className="ds-seg-e ds-bt-groups">
      <span className={on === "main" ? "is-on" : ""}>Main<b className="ds-count">{main}</b></span>
      <span className={on === "exceptions" ? "is-on" : ""}>Exceptions<b className="ds-count">{exceptions}</b></span>
    </span>
  );
}

/** A labelled row of text tiles (ToolButtonGroup, compact). */
function Tiles({ label, values, on, cols }: { label?: string; values: readonly string[]; on?: string; cols?: number }) {
  return (
    <div className="ds-pp-field">
      {label && <span className="ds-t-label">{label}</span>}
      <div className="ds-bt-tiles" style={{ gridTemplateColumns: `repeat(${cols ?? values.length}, minmax(0, 1fr))` }}>
        {values.map((v) => <span key={v} className={`ds-tile is-sm${v === on ? " is-on" : ""}`}>{v}</span>)}
      </div>
    </div>
  );
}

/** PlacementGrid, inline: the label on the left, nine 28px dots on the right. */
function Dots({ label, on = 8 }: { label: string; on?: number }) {
  return (
    <div className="ds-bt-place">
      <span className="ds-t-label">{label}</span>
      <span className="ds-bt-dots">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className={i === on ? "is-on" : ""}><i /></span>)}
      </span>
    </div>
  );
}

/** A NumberField with its label at the start and a right-aligned box. */
function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className="ds-bt-field">
      <span className="ds-t-label">{label}</span>
      <span className={`ds-input ds-bt-box${wide ? " is-wide" : ""}`}>{value}</span>
    </div>
  );
}

/** BatchWarning: one muted line with the warning icon. */
function Warn({ children }: { children: ReactNode }) {
  return <span className="ds-bt-warn"><TriangleAlert size={14} />{children}</span>;
}

/** BatchActionRow: the scope line (when there are Exceptions), the reason
 *  (when the action is off), then the one action. */
function Action({ scope, reason, label, off }: { scope?: string | null; reason?: string; label: string; off?: boolean }) {
  return (
    <div className="ds-bt-action">
      {scope && <span className="ds-bt-scope">{scope}</span>}
      {reason && <span className="ds-t-help">{reason}</span>}
      <div className="ds-actions is-wide"><Btn off={off}>{label}</Btn></div>
    </div>
  );
}

/** BatchResultList: a counted summary, then a row per photo. */
function Results({ summary, rows }: { summary: string; rows: readonly [string, string, string?][] }) {
  // rows: [name, value, a muted line under it]
  return (
    <div className="ds-bt-results">
      <span className="ds-bt-summary">{summary}</span>
      <ul>
        {rows.map(([name, value, status]) => (
          <li key={name}><span><span>{name}</span><span>{value}</span></span>{status && <small>{status}</small>}</li>
        ))}
      </ul>
    </div>
  );
}

/** NamePreview: the first names, old → new, then Show all. */
function Names({ rows, more }: { rows: readonly [string, string][]; more?: number }) {
  return (
    <div className="ds-pp-field">
      <span className="ds-t-label">Preview</span>
      <ul className="ds-bt-names">
        {rows.map(([from, to]) => <li key={from}><s>{from}</s><span>→</span><span>{to}</span></li>)}
      </ul>
      {more ? <span className="ds-bt-link">Show all {rows.length + more} ({more} more)</span> : null}
    </div>
  );
}

// ── the scope sentences (lib/batchScope.ts, with example counts) ─────────

const SHOWN = "Main only: 3 of 5 photos. The 2 in Exceptions are left as they are.";
const BOTH = "One pass: Main 3 and Exceptions 2, each with its own settings.";

// ── the eight panels ─────────────────────────────────────────────────────

export const BATCH_STATES: Record<string, readonly { id: string; label: string }[]> = {
  logo: [{ id: "empty", label: "No logo yet" }, { id: "loaded", label: "Logo loaded" }, { id: "exceptions", label: "With Exceptions" }],
  text: [{ id: "idle", label: "No text yet" }, { id: "background", label: "Background open" }, { id: "exceptions", label: "With Exceptions" }],
  crop: [{ id: "idle", label: "Idle" }, { id: "width", label: "Output width open" }, { id: "exceptions", label: "With Exceptions" }, { id: "running", label: "Running" }],
  rename: [{ id: "idle", label: "Idle" }, { id: "find", label: "Find & Replace open" }, { id: "exceptions", label: "With Exceptions" }],
  "ai-rename": [{ id: "idle", label: "Not scanned" }, { id: "scanned", label: "Scanned" }, { id: "exceptions", label: "With Exceptions" }],
  stripinfo: [{ id: "idle", label: "Idle" }, { id: "confirm", label: "Asking first" }, { id: "results", label: "Results" }, { id: "exceptions", label: "With Exceptions" }],
  resize: [{ id: "idle", label: "Idle" }, { id: "running", label: "Running" }, { id: "results", label: "Results" }, { id: "exceptions", label: "With Exceptions" }],
  redact: [{ id: "none", label: "No boxes yet" }, { id: "boxes", label: "Two boxes" }, { id: "results", label: "Results" }, { id: "exceptions", label: "With Exceptions" }],
};

function Shell({ doc, state, children }: { doc: BatchPanelDoc; state: string; children: ReactNode }) {
  const ex = state === "exceptions";
  return (
    <Card footer="1 of 5 · sky-building">
      <Groups main={ex ? 3 : 5} exceptions={ex ? 2 : 0} />
      <Header title={doc.name} />
      {children}
    </Card>
  );
}

function LogoPanel({ state }: { state: string }) {
  const has = state !== "empty";
  return (
    <>
      {has ? (
        <div className="ds-bt-logo">
          <span className="ds-bt-thumb" />
          <span className="ds-bt-logo__name"><b>brand-mark.png</b><span>512 × 512</span></span>
          <span className="ds-btn is-ghost is-sm">Replace</span>
          <X size={14} />
        </div>
      ) : (
        <div className="ds-bt-drop"><b>Drop a logo or click to pick</b><span>PNG, JPG, WebP, SVG</span></div>
      )}
      <div className="ds-cluster">
        <InlineRow label="Logo size" pct={14} value="15%" />
        <InlineRow label="Opacity" pct={100} value="100%" />
        <InlineRow label="Margin" pct={24} value="24" />
      </div>
      <Dots label="Placement" />
      <Action scope={state === "exceptions" ? SHOWN : null} reason={has ? undefined : "Pick a logo first."} label="Apply Logo to All Images" />
    </>
  );
}

function TextPanel({ state }: { state: string }) {
  const typed = state !== "idle";
  return (
    <>
      <span className={`ds-input ds-bt-area${typed ? "" : " is-empty"}`}>{typed ? "© 2026 Sky Studio" : "Enter overlay text…"}</span>
      <div className="ds-cluster"><InlineRow label="Font size" pct={30} value="32" /></div>
      <Disclosure label="Font Family" summary="Inter · Bold" />
      <Disclosure label="Color" summary="#FFFFFF" />
      <Disclosure label="Background" summary="None" open={state === "background"}>
        <Tiles label="Box" values={["None", "Background"]} on="Background" />
        <div className="ds-cluster">
          <InlineRow label="Padding" pct={20} value="12" />
          <InlineRow label="Opacity" pct={60} value="60%" />
        </div>
      </Disclosure>
      <Dots label="Placement" />
      <Action scope={state === "exceptions" ? SHOWN : null} reason={typed ? undefined : "Type the text first."} label="Apply Text to All Images" off={!typed} />
    </>
  );
}

function CropPanel({ state }: { state: string }) {
  const running = state === "running";
  return (
    <>
      <Tiles label="Ratio" values={["1:1", "4:5", "3:4", "4:3", "3:2", "16:9", "9:16"]} on="1:1" />
      <Disclosure label="Output width" summary="1080×1080" open={state === "width"}>
        <Tiles values={["Keep", "1080px", "1440px"]} on="1080px" />
        <span className="ds-t-help">Every crop comes out 1080×1080.</span>
      </Disclosure>
      <Dots label="Keep" on={4} />
      <Action
        scope={state === "exceptions" ? `${BOTH} Main 1:1 1080×1080, Exceptions 16:9 at their own size.` : null}
        label={running ? "Processing 2/5…" : state === "exceptions" ? "Crop 3 to 1:1 · 2 to 16:9" : "Crop All Images to 1:1"}
        off={running}
      />
    </>
  );
}

function RenamePanel({ state }: { state: string }) {
  return (
    <>
      <div className="ds-pp-field"><span className="ds-t-label">Name pattern</span><span className="ds-input ds-bt-wide ds-bt-mono">{"{name}-{n}"}</span></div>
      <Field label="Start #" value="1" />
      <Field label="Pad digits" value="2" />
      <Disclosure label="Find & Replace" summary={state === "find" ? "" : "Off"} open={state === "find"}>
        <div className="ds-pp-field"><span className="ds-t-label">Find</span><span className="ds-input ds-bt-wide">IMG_</span></div>
        <div className="ds-pp-field"><span className="ds-t-label">Replace</span><span className="ds-input ds-bt-wide">sky-</span></div>
      </Disclosure>
      <Names rows={[["IMG_0412", "sky-0412-01"], ["IMG_0413", "sky-0413-02"], ["IMG_0418", "sky-0418-03"], ["IMG_0420", "sky-0420-04"]]} more={1} />
      <Action scope={state === "exceptions" ? SHOWN : null} label={state === "exceptions" ? "Rename 3 images" : "Rename 5 images"} />
    </>
  );
}

function AiRenamePanel({ state }: { state: string }) {
  const scanned = state !== "idle";
  return (
    <>
      <span className="ds-btn is-secondary ds-bt-scan"><ScanEye size={14} />{scanned ? "Rescan 5 images" : "Scan 5 images"}<span className="ds-bt-local">Local</span></span>
      {scanned && (
        <>
          <div className="ds-pp-field"><span className="ds-t-label">Name pattern</span><span className="ds-input ds-bt-wide ds-bt-mono">{"{desc}-{n}"}</span></div>
          <Field label="Start #" value="1" />
          <Field label="Pad digits" value="2" />
          <Names rows={[["IMG_0412", "city-skyline-01"], ["IMG_0413", "harbor-boats-02"], ["IMG_0418", "red-door-03"]]} more={2} />
          <Action scope={state === "exceptions" ? SHOWN : null} label={state === "exceptions" ? "Rename 3 images" : "Rename 5 images"} />
        </>
      )}
    </>
  );
}

function StripPanel({ state }: { state: string }) {
  return (
    <>
      <Tiles label="Camera info" values={["Remove location", "Remove all", "Leave as is"]} on="Remove location" cols={3} />
      <Warn>Replaces the stored files, with no undo. Asks before it removes anything.</Warn>
      <Action
        scope={state === "exceptions" ? `${BOTH} Exceptions is on Leave as is.` : null}
        label={state === "exceptions" ? "Remove location: 3 · Leave as is: 2" : "Remove location from All Images"}
      />
      {state === "confirm" && (
        <div className="ds-bt-dialog">
          <b><MapPinOff size={14} /> Remove camera info?</b>
          <span>This removes location from 5 photos. It can't be undone. The stored files are replaced; the pictures do not change, and a turned photo keeps its orientation tag.</span>
          <div className="ds-actions is-split"><Btn>Cancel</Btn><span className="ds-btn is-danger">Remove</span></div>
        </div>
      )}
      {state === "results" && (
        <Results summary="4 removed · 1 had nothing to remove" rows={[["IMG_0412.jpg", "removed"], ["IMG_0413.jpg", "removed"], ["scan-03.png", "nothing to remove"]]} />
      )}
    </>
  );
}

function ResizePanel({ state }: { state: string }) {
  return (
    <>
      <Tiles label="Fit" values={["Width", "Long edge"]} on="Width" />
      <Tiles label="Size" values={["Keep", "1080", "1600", "2048"]} on="1600" />
      <Field label="Custom size (px)" value="1600" wide />
      <Tiles label="Format" values={["Keep", "JPEG", "WebP", "AVIF", "PNG"]} on="WebP" />
      <div className="ds-cluster"><InlineRow label="Quality" pct={78} value="80%" /></div>
      <Field label="Under (KiB, optional)" value="" wide />
      <Action
        scope={state === "exceptions" ? BOTH : null}
        label={state === "running" ? "Resizing 3 of 5…" : state === "exceptions" ? "Resize 3 to 1600 WEBP · 2 to 1080" : "Resize All Images to 1600 WEBP"}
        off={state === "running"}
      />
      {state === "results" && (
        <Results
          summary="4 resized · 1 kept (would have grown) · 6,512 KB smaller in all"
          rows={[["IMG_0412.jpg", "1,840 KB → 214 KB", "1600×1067 WEBP"], ["IMG_0413.jpg", "1,622 KB → 188 KB", "1600×900 WEBP"], ["icon.png", "12 KB kept"]]}
        />
      )}
    </>
  );
}

function RedactPanel({ state }: { state: string }) {
  const boxes = state !== "none";
  return (
    <>
      <Tiles label="Style" values={["Pixelate", "Blur", "Solid"]} on="Pixelate" />
      <div className="ds-cluster"><InlineRow label="Block Size" pct={12} value="16" /></div>
      <Disclosure label="Position" summary="Same spot" />
      <div className="ds-bt-count">
        <span className="ds-t-help">{boxes ? "2 of 10 boxes" : "No boxes yet — drag on the photo."}</span>
        {boxes && <span className="ds-btn is-ghost is-sm">Clear boxes</span>}
      </div>
      {boxes && (
        <Warn>
          Redact can't be undone on photos that aren't open ({state === "exceptions" ? 2 : 4} here). Their stored files
          are replaced. The open photo is one undo step.
        </Warn>
      )}
      <Action
        scope={state === "exceptions" ? `${BOTH} Exceptions has no boxes and is skipped.` : null}
        label={!boxes ? "Draw a box on the photo first" : state === "exceptions" ? "Pixelate 2 boxes on 3" : "Pixelate 2 boxes on All Images"}
        off={!boxes}
      />
      {state === "results" && (
        <Results summary="5 redacted" rows={[["IMG_0412.jpg", "redacted"], ["IMG_0413.jpg", "redacted"]]} />
      )}
    </>
  );
}

function BatchPanel({ doc, state }: { doc: BatchPanelDoc; state: string }) {
  const body = (() => {
    switch (doc.id) {
      case "logo": return <LogoPanel state={state} />;
      case "text": return <TextPanel state={state} />;
      case "crop": return <CropPanel state={state} />;
      case "rename": return <RenamePanel state={state} />;
      case "ai-rename": return <AiRenamePanel state={state} />;
      case "stripinfo": return <StripPanel state={state} />;
      case "resize": return <ResizePanel state={state} />;
      default: return <RedactPanel state={state} />;
    }
  })();
  return <Shell doc={doc} state={state}>{body}</Shell>;
}

// ── 12 Batch chapter ─────────────────────────────────────────────────────

export function BatchChapter({ preview }: { preview: Preview }) {
  const [tool, setTool] = useState(BATCH_PANELS[0].id);
  const [stateBy, setStateBy] = useState<Record<string, string>>({});
  const doc = BATCH_PANELS.find((p) => p.id === tool)!;
  const states = BATCH_STATES[tool];
  const state = stateBy[tool] ?? states[0].id;
  return (
    <section className="ds-sec" id="batch-panels" aria-labelledby="batch-panels-h">
      <SectionHead id="batch-panels" eyebrow="14" title="Batch chapter">
        Eight tools that change many photos at once, on the same compact panel as the rest of the editor. What sets them
        apart is said in words beside the action: which photos the run takes, and what it cannot undo.
      </SectionHead>
      <p className="ds-status">{BATCH_STATUS}</p>
      <p className="ds-note">
        What is what on this page: the drawings are <b>simulated examples</b>, static markup with example names, counts and
        values; the scope sentences are the editor's own wording. The tables under them are <b>measured</b> in the
        editor's development branch. Nothing here is a screenshot, and nothing here runs.
      </p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Batch tile" value={tool} options={BATCH_PANELS.map((p) => ({ id: p.id, label: p.name }))} onChange={setTool} />
        <Picker label="Batch state" value={state} options={states} onChange={(s) => setStateBy((m) => ({ ...m, [tool]: s }))} />
      </div>
      <div className="ds-pp-gallery">
        <Specimen preview={preview} label={`${doc.name} · ${states.find((s) => s.id === state)!.label} · example values`}>
          <BatchPanel doc={doc} state={state} />
        </Specimen>
        <div className="ds-pp-facts">
          <h3 className="ds-h3">{doc.name}</h3>
          <dl>
            <dt>Tile id</dt><dd><code>batch/{doc.id}</code></dd>
            <dt>Runs on</dt><dd>{doc.scope === "shown" ? "The group on screen, Main or Exceptions. The other is left as it is." : "Main and Exceptions in one pass, each with its own settings."}</dd>
            <dt>Controls</dt><dd><ul>{doc.controls.map((c) => <li key={c}>{c}</li>)}</ul></dd>
            <dt>The run</dt><dd>{doc.run}</dd>
            <dt>Afterwards</dt><dd>{doc.after}</dd>
            <dt>Right-click menu</dt><dd>Status line “5 photos · runs from the Batch panel”, then Open {doc.name} settings. Never the run itself.</dd>
          </dl>
          <a className="ds-comp__src" href={source(doc.source)} {...external}>
            {doc.source.replace("app/src/", "")}<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
          </a>
        </div>
      </div>

      <h3 className="ds-h3">Main, Exceptions and the scope line</h3>
      <p className="ds-note">
        Main and Exceptions split the gallery so a few photos can get different settings. Each tool keeps a draft per
        group. Four tools run on the group you are looking at; four run on both in one pass. With no Exceptions the two
        are the same and the action's own label (“… to All Images”) says so; with Exceptions a line right above the
        action says which photos the run takes, in words, before you press it.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table">
          <caption className="visually-hidden">Which photos each Batch tool runs on</caption>
          <thead><tr><th scope="col">Runs on</th><th scope="col">Tools</th><th scope="col">Its line, with Exceptions (example counts)</th></tr></thead>
          <tbody>
            <tr><th scope="row">The group on screen</th><td>{BATCH_PANELS.filter((p) => p.scope === "shown").map((p) => p.name).join(", ")}</td><td>“{SHOWN}”</td></tr>
            <tr><th scope="row">Both, one pass</th><td>{BATCH_PANELS.filter((p) => p.scope === "both").map((p) => p.name).join(", ")}</td><td>“{BOTH}”, then what the tool adds: each group's crop, or a group it skips</td></tr>
          </tbody>
        </table>
      </div>

      <h3 className="ds-h3">Progress, results, warnings and asking first</h3>
      <ol className="ds-pp-key-list">
        <li><b>Progress.</b> The action becomes its own progress (“Resizing 3 of 5…”) and is off until the run ends. Nothing else on the panel moves.</li>
        <li><b>Results.</b> After a run, one counted line (“4 resized · 1 kept”) that a screen reader hears, then a row per photo with its outcome. A photo that is skipped or kept says why.</li>
        <li><b>Warnings.</b> Strip info and Redact replace stored files with no undo. One line with the warning icon says so on the panel, not only in the hint: always on Strip info, and on Redact as soon as there are boxes, with how many photos it covers.</li>
        <li><b>Asking first.</b> Strip info asks before it removes anything, naming how many photos lose what. The other tools run on the press, with their scope already in view.</li>
        <li><b>Nothing from a right-click.</b> The menu on a Batch tile says how many photos there are and opens the panel. A run always starts from the panel, where its scope is in view.</li>
      </ol>

      <h3 className="ds-h3">Measured</h3>
      <p className="ds-note">
        The height each panel's settings need, in CSS px, idle with two photos, against the panels before this pass. Dark
        and Light measured the same, and the height does not depend on the window. With Exceptions each panel is about
        40px taller: the scope line.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Batch panel height before and after, measured</caption>
          <thead><tr><th scope="col">Panel</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Note</th></tr></thead>
          <tbody>{BATCH_HEIGHTS.map((r) => <tr key={r.panel}><th scope="row">{r.panel}</th><td>{r.before}px</td><td>{r.after}px</td><td>{r.note}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Batch actions in view without scrolling, measured</caption>
          <thead><tr><th scope="col">Window</th><th scope="col">Body</th><th scope="col">Actions in view, before → after (of 8)</th></tr></thead>
          <tbody>{BATCH_REACH.map((r) => <tr key={r.viewport}><th scope="row">{r.viewport}</th><td>{r.body}px</td><td>{r.before} → {r.after}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="ds-t-caption">
        Logo, Text, Rename and Resize still scroll at 650px and under: every control they hold is used on most runs, so none was
        hidden to make them fit.
      </p>
    </section>
  );
}
