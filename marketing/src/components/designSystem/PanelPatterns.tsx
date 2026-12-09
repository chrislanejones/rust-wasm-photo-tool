import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  ChevronDown, Clapperboard, Cloud, CloudRain, Contrast, Eclipse, Eraser, Feather, Flame, KeyRound, Lightbulb,
  LoaderCircle, Lock, Moon, Scissors, Snowflake, Sparkles, Sun, Sunrise, Undo2, Wand2, BroomSparkles,
} from "lucide-react";
import {
  ENHANCE_PANELS, ENHANCE_STATUS, HEIGHT_BUDGET, PANEL_DENSITY, PANEL_HEIGHTS, PANEL_PARTS, PANEL_SIZES,
} from "../../data/designSystem";
import { external } from "../../config";
import { SectionHead, Specimen, source, type Preview } from "./specimen";

/* The /design-system "Panel patterns" group: anatomy, density, short windows
 * and the Enhance chapter (docs/06.1-UI-Consistency.md §8 and §12).
 *
 * Every specimen here is STATIC editor markup drawn with the editor's tokens
 * (`.ds-ed`), not the editor itself: no engine, no stores, no network. The
 * labels, ranges and actions are the development branch's own; the numbers in
 * the boxes are examples. The only interactive parts are the pickers, and each
 * one changes the picture it sits beside. Measured figures live in
 * data/designSystem.ts and are shown apart from the pictures. */

// ── drawing primitives ───────────────────────────────────────────────────

function Track({ pct, off }: { pct: number; off?: boolean }) {
  return (
    <span className={`ds-track${off ? " is-off" : ""}`}>
      <span className="ds-track__fill" style={{ width: `${pct}%` }} />
      <span className="ds-track__thumb" style={{ left: `${pct}%` }} />
    </span>
  );
}

/** A compact row: label · track · (reset slot) value box. */
export function InlineRow({ label, pct, value, edited, focus, off }: {
  label: string; pct: number; value: string; edited?: boolean; focus?: boolean; off?: boolean;
}) {
  return (
    <div className={`ds-crow${off ? " is-off" : ""}`}>
      <span className="ds-crow__label">{label}{edited && <span className="ds-dot" />}</span>
      <Track pct={pct} off={off} />
      <span className="ds-crow__end">
        <span className="ds-crow__reset">{edited ? "↺" : ""}</span>
        <span className={`ds-input ds-crow__value${focus ? " is-focus" : ""}`}>{value}</span>
      </span>
    </div>
  );
}

/** A regular row: label and value over a full-width track. */
function StackedRow({ label, pct, value }: { label: string; pct: number; value: string }) {
  return (
    <div className="ds-ctl">
      <div className="ds-ctl__top"><span className="ds-t-label">{label}</span><span className="ds-t-mono">{value}</span></div>
      <Track pct={pct} />
    </div>
  );
}

export function Header({ title }: { title: string }) {
  return <div className="ds-pp-head"><span>{title}</span><Lightbulb size={14} /></div>;
}

export function Btn({ children, off, primary }: { children: ReactNode; off?: boolean; primary?: boolean }) {
  return <span className={`ds-btn ${primary ? "" : "is-secondary"}${off ? " is-off" : ""}`}>{children}</span>;
}

/** A static histogram drawing: a smooth two-hump curve, the same every render. */
export function Histo({ h = 120 }: { h?: number }) {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const x = i / 47;
    const y = 0.55 * Math.exp(-((x - 0.28) ** 2) / 0.012) + 0.8 * Math.exp(-((x - 0.7) ** 2) / 0.02) + 0.06;
    return `${(x * 100).toFixed(1)},${(100 - y * 90).toFixed(1)}`;
  });
  return (
    <div className="ds-pp-histo" style={{ minHeight: h }}>
      <span className="ds-pp-histo__label">Histogram</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="ds-pp-histo__chart">
        <polygon points={`0,100 ${pts.join(" ")} 100,100`} />
      </svg>
    </div>
  );
}

export function Card({ children, histogram, footer = "1 of 1 · photo", className = "" }: {
  children: ReactNode; histogram?: boolean; footer?: string | null; className?: string;
}) {
  return (
    <div className={`ds-pp-card ${className}`}>
      <div className="ds-pp-body">{children}</div>
      {histogram && <Histo />}
      {footer && <div className="ds-pp-foot">{footer}</div>}
    </div>
  );
}

function Tile({ icon: Icon, label, on, focus }: { icon: typeof Sun; label: string; on?: boolean; focus?: boolean }) {
  return <span className={`ds-pp-tile${on ? " is-on" : ""}${focus ? " is-focus" : ""}`}><Icon size={20} />{label}</span>;
}

export function Disclosure({ label, summary, open, children }: { label: string; summary: string; open?: boolean; children?: ReactNode }) {
  return (
    <div className="ds-pp-disc">
      <div className="ds-pp-disc__bar">
        <span className="ds-t-label">{label}</span>
        <span className="ds-pp-disc__sum">{!open && summary}<ChevronDown size={14} style={open ? { transform: "rotate(180deg)" } : undefined} /></span>
      </div>
      {open && <div className="ds-pp-disc__in">{children}</div>}
    </div>
  );
}

function Chips({ values, on }: { values: readonly (string | number)[]; on?: string | number }) {
  return <div className="ds-pp-chips">{values.map((v) => <span key={v} className={v === on ? "is-on" : ""}>{v}</span>)}</div>;
}

// ── the five panels ──────────────────────────────────────────────────────

export const ENHANCE_STATES: Record<string, readonly { id: string; label: string }[]> = {
  resize: [{ id: "closed", label: "Section closed" }, { id: "open", label: "Section open" }, { id: "avif", label: "AVIF unsupported" }],
  adjustments: [{ id: "default", label: "At default" }, { id: "edited", label: "Edited" }],
  levels: [{ id: "identity", label: "Unchanged" }, { id: "moved", label: "Moved" }],
  presets: [{ id: "idle", label: "Idle" }, { id: "preview", label: "Previewing Vivid" }],
  ai: [{ id: "idle", label: "Idle" }, { id: "masking", label: "Masking" }, { id: "working", label: "Working" }, { id: "error", label: "Error" }],
};

function ResizePanel({ state }: { state: string }) {
  const avif = state === "avif";
  return (
    <Card>
      <Header title="Resize & Compress" />
      <div className="ds-pp-wh">
        <span className="ds-pp-wh__l">W</span><span className="ds-input ds-pp-num">2000</span>
        <span className="ds-pp-wh__l">H</span><span className="ds-input ds-pp-num">1198</span>
        <span className="ds-pp-lock"><Lock size={14} /></span>
      </div>
      <div className="ds-cluster">
        <InlineRow label="Scale" pct={100} value="100%" />
        <InlineRow label="Quality" pct={78} value="80" />
      </div>
      <Disclosure label="Method & presets" summary="Lanczos3" open={state === "open"}>
        <div className="ds-pp-field"><span className="ds-t-label">Method</span><span className="ds-input ds-pp-select">Lanczos3<ChevronDown size={12} /></span></div>
        <div className="ds-pp-field"><span className="ds-t-label">Scale presets</span><Chips values={[10, 25, 50, 75, 100]} on={100} /></div>
        <div className="ds-pp-field"><span className="ds-t-label">Quality presets</span><Chips values={[50, 70, 80, 90]} on={80} /></div>
      </Disclosure>
      <div className="ds-pp-field">
        <span className="ds-t-label">Format preview</span>
        <div className="ds-pp-formats">
          {["WebP", "JPEG", "PNG", "AVIF"].map((f) => (
            <span key={f} className={`ds-tile is-sm${(avif ? f === "AVIF" : f === "WebP") ? " is-on" : ""}${avif && f === "AVIF" ? " is-disabled" : ""}`}>{f}</span>
          ))}
        </div>
        {avif && <span className="ds-t-help">This browser can't encode AVIF — it would save as PNG.</span>}
      </div>
      <div className="ds-pp-weight">
        <div className="ds-ctl__top"><span className="ds-t-label">Image weight</span><span className="ds-t-mono">{avif ? "≈ 412 KB" : "183 KB"} / 394 KB · {avif ? "Over" : "Pass"}</span></div>
        <span className="ds-pp-meter"><span style={{ width: avif ? "100%" : "46%" }} className={avif ? "is-over" : ""} /></span>
        <div className="ds-ctl__top"><span className="ds-t-help">Than upload</span><span className="ds-t-mono">{avif ? "≈ 12% bigger" : "74% smaller"}</span></div>
      </div>
      <div className="ds-actions is-wide"><Btn off>Resize Image</Btn><Btn>Compress Image</Btn></div>
      <div className="ds-actions is-wide"><Btn primary off>Apply</Btn></div>
    </Card>
  );
}

const ADJUST = [
  ["Brightness", 50, "0"], ["Contrast", 33, "100"], ["Saturation", 33, "100"], ["Shadows", 50, "0"], ["Highlights", 50, "0"],
] as const;

function AdjustmentsPanel({ state }: { state: string }) {
  const edited = state === "edited";
  return (
    <Card histogram>
      <Header title="Adjustments" />
      <div className="ds-cluster">
        {ADJUST.map(([l, p, v]) => (
          <InlineRow key={l} label={l} pct={edited && l === "Contrast" ? 41 : p} value={edited && l === "Contrast" ? "125" : v} edited={edited && l === "Contrast"} />
        ))}
        <span className="ds-cluster__gap" />
        <InlineRow label="Blur" pct={0} value="0%" />
        <InlineRow label="Sharpen" pct={edited ? 20 : 0} value={edited ? "20%" : "0%"} edited={edited} />
      </div>
      <div className="ds-actions is-wide"><Btn off={!edited}>Reset</Btn><Btn>Auto</Btn></div>
    </Card>
  );
}

function LevelsPanel({ state }: { state: string }) {
  const moved = state === "moved";
  return (
    <Card histogram>
      <Header title="Levels" />
      <div className="ds-cluster">
        <InlineRow label="Black point" pct={moved ? 5 : 0} value={moved ? "12" : "0"} edited={moved} />
        <InlineRow label="Midtones" pct={moved ? 23 : 18} value={moved ? "1.15" : "1.00"} edited={moved} />
        <InlineRow label="White point" pct={moved ? 94 : 100} value={moved ? "240" : "255"} edited={moved} />
      </div>
      <div className="ds-actions is-split"><Btn off={!moved}>Reset</Btn><Btn off={!moved}>Apply</Btn></div>
    </Card>
  );
}

export const PRESET_TILES = [
  ["Enhance", Wand2], ["Vivid", Flame], ["Fade", Cloud], ["Dark", Moon], ["Warm", Sun], ["Cool", Snowflake],
  ["Mono", Contrast], ["Noir", Clapperboard], ["Airy", Feather], ["Moody", CloudRain], ["Recover", Eclipse], ["Lift", Sunrise],
] as const;

function PresetsPanel({ state }: { state: string }) {
  return (
    <Card histogram>
      <Header title="Presets" />
      <div className="ds-pp-tiles">
        {PRESET_TILES.map(([l, Icon]) => <Tile key={l} icon={Icon} label={l} focus={state === "preview" && l === "Vivid"} />)}
      </div>
      <p className="ds-t-help">{state === "preview" ? "Previewing Vivid. Click to keep it." : "Hover a preset to try it on your photo."}</p>
    </Card>
  );
}

function AiRow({ icon: Icon, label, busy }: { icon: typeof Sun; label: string; busy?: boolean }) {
  return (
    <span className="ds-pp-airow">
      {busy ? <LoaderCircle size={14} className="ds-spin" /> : <Icon size={14} />}
      {label}
      <KeyRound size={12} className="ds-pp-key" />
    </span>
  );
}

function AiPanel({ state }: { state: string }) {
  if (state === "masking") {
    return (
      <Card>
        <Header title="AI" />
        <p className="ds-t-help ds-pp-lead"><b>Remove Object · </b>Paint over the object on the canvas, then choose Remove Object. Press <kbd className="ds-kbd">Esc</kbd> to cancel.</p>
        <div className="ds-cluster"><InlineRow label="Brush Size" pct={28} value="40" /></div>
        <div className="ds-actions is-wide"><Btn><Undo2 size={14} /> Undo Stroke</Btn><Btn><Eraser size={14} /> Clear Mask</Btn></div>
        <div className="ds-actions is-wide"><Btn>Cancel</Btn><Btn primary>Remove Object</Btn></div>
      </Card>
    );
  }
  return (
    <Card>
      <Header title="AI" />
      <div className="ds-pp-airows">
        <AiRow icon={Scissors} label={state === "working" ? "Removing..." : "Remove Background"} busy={state === "working"} />
        <AiRow icon={BroomSparkles} label="Remove Object" />
      </div>
      {state === "error" && (
        <div className="ds-pp-err">
          <span>Example: the model didn't answer in time.</span>
          <span className="ds-btn is-secondary is-sm">Try again</span>
        </div>
      )}
    </Card>
  );
}

export function EnhancePanelSpecimen({ id, state }: { id: string; state: string }) {
  switch (id) {
    case "resize": return <ResizePanel state={state} />;
    case "adjustments": return <AdjustmentsPanel state={state} />;
    case "levels": return <LevelsPanel state={state} />;
    case "presets": return <PresetsPanel state={state} />;
    default: return <AiPanel state={state} />;
  }
}

// ── a small accessible picker (radio group, roving focus) ─────────────────

export function Picker<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + options.length) % options.length;
    onChange(options[next].id);
    refs.current[next]?.focus();
  };
  const labelId = `ds-pick-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="ds-preview ds-picker">
      <span className="ds-preview__label" id={labelId}>{label}</span>
      <div role="radiogroup" aria-labelledby={labelId} className="ds-seg">
        {options.map((o, i) => (
          <button
            key={o.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            tabIndex={value === o.id ? 0 : -1}
            className="ds-seg__opt"
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── 07 Panel anatomy ─────────────────────────────────────────────────────

const ANATOMY_KEY = [
  "Shell: 260px floating card, no outer border; its surface and shadow separate it from the canvas",
  "Chapter and tool rail",
  "SectionHeader: the tool's name and one hint",
  "The settings body: the card's only scroll region (dashed here)",
  "ControlCluster: label · flexible track · value, one grid for every row",
  "PanelActionBar: Reset on the left, the commit on the right",
  "HistogramFooter: outside the scroll, a third of the card, at least 144px; it joins the scroll when the settings would get less",
  "PhotoFooter: which photo the values belong to",
];

export function PanelAnatomy({ preview }: { preview: Preview }) {
  return (
    <section className="ds-sec" id="panel-anatomy" aria-labelledby="panel-anatomy-h">
      <SectionHead id="panel-anatomy" eyebrow="07" title="Panel anatomy">
        Every tool panel is built from the same parts, top to bottom, and each part has one owner. Not every tool has
        every part.
      </SectionHead>
      <table className="ds-table">
        <caption className="visually-hidden">The parts of a tool panel and who owns them</caption>
        <thead><tr><th scope="col">Part</th><th scope="col">Owner</th><th scope="col">Rule</th></tr></thead>
        <tbody>{PANEL_PARTS.map((p) => <tr key={p.part}><th scope="row">{p.part}</th><td><code>{p.owner}</code></td><td>{p.rule}</td></tr>)}</tbody>
      </table>
      <h3 className="ds-h3">The parts, drawn</h3>
      <div className="ds-pp-anat">
        <Specimen preview={preview} label="Levels, compact, at true width">
          <div className="ds-pp-card ds-pp-card--anat">
            <span className="ds-pp-n" style={{ top: 4, right: 4 }}>1</span>
            <div className="ds-pp-rail">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={i === 0 ? "is-on" : ""} />)}
              <span className="ds-pp-n" style={{ top: 10, left: -8 }}>2</span>
            </div>
            <div className="ds-pp-body is-scroll">
              <span className="ds-pp-n" style={{ top: 34, left: -8 }}>4</span>
              <div style={{ position: "relative" }}><Header title="Levels" /><span className="ds-pp-n" style={{ top: -2, left: -26 }}>3</span></div>
              <div className="ds-cluster" style={{ position: "relative" }}>
                <InlineRow label="Black point" pct={5} value="12" edited />
                <InlineRow label="Midtones" pct={23} value="1.15" />
                <InlineRow label="White point" pct={100} value="255" />
                <span className="ds-pp-n" style={{ top: 30, right: -10 }}>5</span>
              </div>
              <div className="ds-actions is-split" style={{ position: "relative" }}><Btn>Reset</Btn><Btn>Apply</Btn><span className="ds-pp-n" style={{ top: 6, left: "45%" }}>6</span></div>
            </div>
            <div style={{ position: "relative" }}><Histo h={144} /><span className="ds-pp-n" style={{ top: 6, right: 8 }}>7</span></div>
            <div className="ds-pp-foot" style={{ position: "relative" }}>1 of 1 · photo<span className="ds-pp-n" style={{ top: 4, right: 8 }}>8</span></div>
          </div>
        </Specimen>
        <ol className="ds-pp-key-list">{ANATOMY_KEY.map((k) => <li key={k}>{k}</li>)}</ol>
      </div>
      <h3 className="ds-h3">The Batch pattern</h3>
      <p className="ds-note">
        A Batch panel is the same card with three additions, all in the settings body: Main | Exceptions above the
        title, picking whose settings you are editing; one line right above the action, when there are Exceptions,
        saying which photos the run takes; and, after a run, a counted summary and a row per photo. A tool that cannot
        undo says so in a warning line beside the action, not only in its hint. See the <a href="#batch-panels">Batch
        chapter</a>.
      </p>
      <h3 className="ds-h3">States a panel can be in</h3>
      <p className="ds-note">
        Each state has its own channel, so no two look alike: the lit tile's ring, the neutral dashed focus ring, the
        edited dot and its ↺, a skeleton in the exact size of what it replaces, a dimmed control with its reason in
        words. Value boxes are the <a href="#number-fields">number field</a>: click to type, drag sideways, Escape puts
        the value back, arrow keys step the slider beside it. Hover changes how a box looks, never its value. Precision
        sliders (Alt) belong to the right-click menu, not the panel.
      </p>
      <Specimen preview={preview} label="Selected, focus, edited, loading, disabled, disclosure">
        <div className="ds-pp-states">
          <div><span className="ds-t-2xs">Selected tile</span><div className="ds-pp-formats"><span className="ds-tile is-sm is-on">WebP</span><span className="ds-tile is-sm">JPEG</span></div></div>
          <div><span className="ds-t-2xs">Keyboard focus</span><div className="ds-cluster"><InlineRow label="Quality" pct={78} value="80" focus /></div></div>
          <div><span className="ds-t-2xs">Edited, with its reset</span><div className="ds-cluster"><InlineRow label="Contrast" pct={41} value="125" edited /></div></div>
          <div><span className="ds-t-2xs">Loading a photo</span><div className="ds-cluster"><div className="ds-crow"><span className="ds-skel" style={{ width: 52, height: 10 }} /><span className="ds-skel" style={{ height: 4 }} /><span className="ds-crow__end"><span className="ds-crow__reset" /><span className="ds-skel" style={{ width: 48, height: 26 }} /></span></div></div></div>
          <div><span className="ds-t-2xs">Disabled, with a reason</span><div className="ds-cluster"><InlineRow label="Feather" pct={0} value="0" off /></div><span className="ds-t-help">Make a selection first.</span></div>
          <div><span className="ds-t-2xs">Disclosure closed, then open</span><Disclosure label="Method & presets" summary="Lanczos3" /><Disclosure label="Method & presets" summary="Lanczos3" open><div className="ds-pp-field"><span className="ds-t-label">Method</span><span className="ds-input ds-pp-select">Lanczos3<ChevronDown size={12} /></span></div></Disclosure></div>
        </div>
      </Specimen>
    </section>
  );
}

// ── 08 Density and sizing ────────────────────────────────────────────────

export function PanelDensity({ preview }: { preview: Preview }) {
  return (
    <section className="ds-sec" id="panel-density" aria-labelledby="panel-density-h">
      <SectionHead id="panel-density" eyebrow="08" title="Density and sizing">
        Density is a layout decision, not a smaller font. Regular is every panel's default; compact is opt-in for
        panels of many numbers, and keeps every target, label and hint.
      </SectionHead>
      <p className="ds-status">Compact: {ENHANCE_STATUS}</p>
      <table className="ds-table">
        <caption className="visually-hidden">Regular and compact density compared</caption>
        <thead><tr><th scope="col">Aspect</th><th scope="col">Regular</th><th scope="col">Compact</th></tr></thead>
        <tbody>{PANEL_DENSITY.map((d) => <tr key={d.aspect}><th scope="row">{d.aspect}</th><td>{d.regular}</td><td>{d.compact}</td></tr>)}</tbody>
      </table>
      <h3 className="ds-h3">One value, two densities</h3>
      <p className="ds-note">
        Regular stacks the label and value over the track. Compact puts all three on one line and makes the value a box
        you can drag or type into. Both are the same slider, with the same name and keys.
      </p>
      <Specimen preview={preview} label="Contrast: regular, then compact">
        <div className="ds-panel is-mini">
          <StackedRow label="Contrast" pct={41} value="125" />
          <div className="ds-cluster"><InlineRow label="Contrast" pct={41} value="125" edited /></div>
        </div>
      </Specimen>
      <h3 className="ds-h3">Too narrow for one line</h3>
      <p className="ds-note">
        The cluster measures its own width, not the window's. Under 200px a row keeps label and value on top and gives
        the track its own line, so a five-digit value or a long label never squeezes the track away.
      </p>
      <Specimen preview={preview} label="The same rows in a 180px box">
        <div className="ds-cluster is-narrow" style={{ width: 180 }}>
          <InlineRow label="Brightness" pct={50} value="0" />
          <InlineRow label="Width" pct={80} value="12000" />
        </div>
      </Specimen>
      <h3 className="ds-h3">The sizes</h3>
      <table className="ds-table">
        <caption className="visually-hidden">Panel sizes, measured in the editor</caption>
        <thead><tr><th scope="col">Measure</th><th scope="col">Value</th></tr></thead>
        <tbody>{PANEL_SIZES.map((r) => <tr key={r.what}><th scope="row">{r.what}</th><td>{r.value}</td></tr>)}</tbody>
      </table>
      <h3 className="ds-h3">Measured: settings content height</h3>
      <p className="ds-note">
        The height the settings would need with nothing cut off, before and after compact, at 1280×800 CSS px with the
        same 2000×1198 photo. Light and Dark measured the same. Measured in the development branch with a DOM probe;
        the histogram footer is not part of these figures.
      </p>
      <table className="ds-table">
        <caption className="visually-hidden">Settings content height before and after</caption>
        <thead><tr><th scope="col">Panel</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Change</th></tr></thead>
        <tbody>{PANEL_HEIGHTS.map((r) => <tr key={r.panel}><th scope="row">{r.panel}</th><td>{r.before}px</td><td>{r.after}px</td><td>{r.note}</td></tr>)}</tbody>
      </table>
    </section>
  );
}

// ── 09 Short-window layouts ──────────────────────────────────────────────

const HEIGHTS = [
  { id: "600", label: "600" }, { id: "650", label: "650" }, { id: "768", label: "768" }, { id: "900", label: "900" },
] as const;
const DENSITIES = [{ id: "regular", label: "Regular" }, { id: "compact", label: "Compact" }] as const;
const ADJUST_ALL = [...ADJUST, ["Blur", 0, "0%"], ["Sharpen", 0, "0%"]] as const;

/** The Tools card at true width, `height` tall, with Adjustments inside. */
function WindowDemo({ height, density }: { height: number; density: "regular" | "compact" }) {
  // The floating card is the window less 60px (12px above it, the 48px
  // status bar and gap below), the editor's own geometry.
  const card = height - 60;
  return (
    <div className="ds-pp-win" style={{ height }}>
      <div className="ds-pp-card ds-pp-card--win" style={{ height: card }}>
        <div className="ds-pp-rail is-two">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <span key={i} className={i === 1 || i === 6 ? "is-on" : ""} />)}
        </div>
        <div className="ds-pp-body is-scroll is-fill" data-demo-body="">
          <Header title="Adjustments" />
          {density === "compact" ? (
            <div className="ds-cluster">
              {ADJUST_ALL.slice(0, 5).map(([l, p, v]) => <InlineRow key={l} label={l} pct={p} value={v} />)}
              <span className="ds-cluster__gap" />
              {ADJUST_ALL.slice(5).map(([l, p, v]) => <InlineRow key={l} label={l} pct={p} value={v} />)}
            </div>
          ) : (
            ADJUST_ALL.map(([l, p, v]) => <StackedRow key={l} label={l} pct={p} value={v} />)
          )}
          <div className="ds-actions is-wide"><Btn off>Reset</Btn><Btn>Auto</Btn></div>
        </div>
        <div className="ds-pp-histo-box"><Histo h={144} /></div>
        <div className="ds-pp-foot">1 of 1 · photo</div>
      </div>
      <div className="ds-pp-win__canvas"><Sparkles size={18} /></div>
    </div>
  );
}

export function ShortWindows({ preview }: { preview: Preview }) {
  const [h, setH] = useState<(typeof HEIGHTS)[number]["id"]>("650");
  const [d, setD] = useState<(typeof DENSITIES)[number]["id"]>("compact");
  const wrap = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ body: number; content: number } | null>(null);
  // Reads the DRAWING, after it lays out: how tall its body is and how much
  // it would need. It describes the illustration, not the editor.
  useEffect(() => {
    const body = wrap.current?.querySelector<HTMLElement>("[data-demo-body]");
    if (!body) return;
    const read = () => setFit({ body: body.clientHeight, content: body.scrollHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(body);
    return () => ro.disconnect();
  }, [h, d, preview]);
  return (
    <section className="ds-sec" id="short-window-layouts" aria-labelledby="short-window-layouts-h">
      <SectionHead id="short-window-layouts" eyebrow="09" title="Short-window layouts">
        A short window is not a narrow one. Browser tabs, the address bar and the OS take height before the editor gets
        any, so a 1080p screen can still give the page 650px. Width rules alone don't help there.
      </SectionHead>
      <h3 className="ds-h3">The height budget</h3>
      <p className="ds-note">
        Top to bottom the Tools card spends its height on the rail, the panel's title, the settings body, the histogram
        (on Adjustments, Levels and Presets) and the photo footer. Only the settings body scrolls, and it is the only
        part that gives way: the card never scales, never clips a control, and never draws a chart at zero size.
      </p>
      <div className="ds-demo" ref={wrap}>
        <div className="ds-demo__ctl ds-pp-pickers">
          <Picker label="Window height (CSS px)" value={h} options={HEIGHTS} onChange={setH} />
          <Picker label="Density" value={d} options={DENSITIES} onChange={setD} />
        </div>
        <p className="ds-note" role="status">
          {fit
            ? `In this drawing: a ${fit.body}px settings body for ${fit.content}px of settings — ${fit.content > fit.body + 1 ? `the last ${fit.content - fit.body}px scroll` : "everything fits"}.`
            : "Pick a height."}
        </p>
        <Specimen preview={preview} label={`Adjustments · ${d} · ${h}px window`}>
          <WindowDemo height={Number(h)} density={d} />
        </Specimen>
        <p className="ds-t-caption">
          An interactive layout illustration at the editor's real card width and its real rule for card height. It is
          not the editor, and its readout measures the drawing, not the app. The measured figures are below.
        </p>
      </div>
      <h3 className="ds-h3">Measured in the editor</h3>
      <p className="ds-note">
        Every row is a real measurement of the development branch (and of the release before it, for “before”): the
        same 2000×1198 photo, Dark theme (Light measured the same), each panel's disclosure closed, Chromium with the
        viewport set to the size shown. At 1000px wide or less the editor docks the card under its top bar. “Content” is the
        height the settings need; “body” is what the card gives them.
      </p>
      <p className="ds-note">
        One near miss, reported as measured: at 1280×650 Resize &amp; Compress needs 419px and gets 418px, so Apply sits
        1px under the fold. No height was tuned to hide it.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Height budget at each test viewport</caption>
          <thead>
            <tr><th scope="col">Viewport</th><th scope="col">Card</th><th scope="col">Panel</th><th scope="col">Body</th><th scope="col">Histogram</th><th scope="col">Content before → after</th><th scope="col">Its action in view without scrolling, before → after</th></tr>
          </thead>
          <tbody>
            {HEIGHT_BUDGET.map((r) => (
              <tr key={`${r.viewport}-${r.panel}`}>
                <th scope="row">{r.viewport}{r.docked ? " (docked)" : ""}</th>
                <td>{r.card}</td><td>{r.panel}</td><td>{r.body}</td><td>{r.histogram || "—"}</td>
                <td>{r.before} → {r.after}</td><td>{r.reach}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="ds-h3">What stays reachable</h3>
      <p className="ds-note">
        Everything stays reachable at every height: the body scrolls, and Tab scrolls a focused control into view. What
        changes is what fits without scrolling, shown in the last column. Settings most people never change (Resize's
        method and preset values) sit behind one disclosure that says its value while closed, so the closed panel is
        the short one. Nothing is hidden behind hover, and no control is dropped to make a panel fit.
      </p>
    </section>
  );
}

// ── 10 Enhance chapter ───────────────────────────────────────────────────

export function EnhanceChapter({ preview }: { preview: Preview }) {
  const [tool, setTool] = useState(ENHANCE_PANELS[0].id);
  const [stateBy, setStateBy] = useState<Record<string, string>>({});
  const doc = ENHANCE_PANELS.find((p) => p.id === tool)!;
  const states = ENHANCE_STATES[tool];
  const state = stateBy[tool] ?? states[0].id;
  return (
    <section className="ds-sec" id="enhance-panels" aria-labelledby="enhance-panels-h">
      <SectionHead id="enhance-panels" eyebrow="10" title="Enhance chapter">
        The five Enhance panels on the compact density: what each holds, how it commits, and what its right-click menu
        offers. Pick a tool, then a state.
      </SectionHead>
      <p className="ds-status">{ENHANCE_STATUS}</p>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Tool" value={tool} options={ENHANCE_PANELS.map((p) => ({ id: p.id, label: p.name }))} onChange={setTool} />
        <Picker label="State" value={state} options={states} onChange={(s) => setStateBy((m) => ({ ...m, [tool]: s }))} />
      </div>
      <div className="ds-pp-gallery">
        <Specimen preview={preview} label={`${doc.name} · ${states.find((s) => s.id === state)!.label} · example values`}>
          <EnhancePanelSpecimen id={tool} state={state} />
        </Specimen>
        <div className="ds-pp-facts">
          <h3 className="ds-h3">{doc.name}</h3>
          <dl>
            <dt>Commits</dt><dd>{doc.commits}</dd>
            <dt>Controls</dt><dd><ul>{doc.controls.map((c) => <li key={c}>{c}</li>)}</ul></dd>
            <dt>States</dt><dd><ul>{doc.states.map((c) => <li key={c}>{c}</li>)}</ul></dd>
            <dt>Right-click menu</dt><dd>Status line “{doc.status}”, then {doc.menu.join(", ")}, then Open {doc.name} settings while the Tools panel is shut.</dd>
          </dl>
          <a className="ds-comp__src" href={source(doc.source)} {...external}>
            {doc.source.replace("app/src/", "")}<span className="visually-hidden"> (source on GitHub, opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
