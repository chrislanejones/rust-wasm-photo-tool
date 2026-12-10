import { useLayoutEffect, useRef, useState } from "react";
import { ADAPTIVE_BANDS, ADAPTIVE_CHAPTERS, ADAPTIVE_HEIGHTS, SELECT_MODE_DOCS } from "../../data/designSystem";
import { Specimen, type Preview } from "./specimen";
import {
  AdjustmentsBody, Histo, LevelsBody, Picker, PresetsBody, ResizeBody, type Density,
} from "./PanelPatterns";
import { SelectBody } from "./SelectPatterns";

/* Adaptive panel density (UI Refinement Day 6), drawn inside the
 * "Short-window layouts" section.
 *
 * The same rules as the other panel drawings: static editor markup in the
 * editor's tokens, not the editor. What is interactive is the window: pick a
 * height and the drawing measures its OWN settings body, picks a band with the
 * editor's thresholds (480 and 720px), and steps down one band when the panel
 * would overflow at it, as the editor does while a panel settles. The figures
 * in the drawing are illustrative; the measured ones are in the table below. */

const REGULAR = 480;
const COMFORTABLE = 720;

/** The editor's band for a body this tall (lib/panelDensity.ts, without the
 *  32px hysteresis: a drawing has no history to keep). */
function bandFor(budget: number): Density {
  return budget >= COMFORTABLE ? "comfortable" : budget >= REGULAR ? "regular" : "compact";
}
const DOWN: Record<Density, Density> = { comfortable: "regular", regular: "compact", compact: "compact" };

const PANELS = [
  { id: "resize", label: "Resize & Compress", histogram: false },
  { id: "adjustments", label: "Adjustments", histogram: true },
  { id: "levels", label: "Levels", histogram: true },
  { id: "presets", label: "Presets", histogram: true },
  { id: "select", label: "Select · Magic Wand", histogram: false },
] as const;
type PanelId = (typeof PANELS)[number]["id"];

const HEIGHTS = ADAPTIVE_HEIGHTS.map((h) => ({ id: String(h), label: String(h) }));

function Body({ panel, d }: { panel: PanelId; d: Density }) {
  switch (panel) {
    case "resize": return <ResizeBody state="closed" d={d} />;
    case "adjustments": return <AdjustmentsBody state="default" />;
    case "levels": return <LevelsBody state="identity" />;
    case "presets": return <PresetsBody state="idle" d={d} />;
    default: return <SelectBody doc={SELECT_MODE_DOCS[0]} state="selected" refineOpen={d !== "compact"} d={d} />;
  }
}

/** The Tools card at true width in a window `height` tall. */
function AdaptiveWindow({ height, panel, d }: { height: number; panel: PanelId; d: Density }) {
  const card = height - 60; // 12px above, the 48px status bar and gap below
  const withHisto = PANELS.find((p) => p.id === panel)!.histogram;
  return (
    <div className="ds-pp-win" style={{ height }}>
      <div className="ds-pp-card ds-pp-card--win" style={{ height: card }}>
        <div className="ds-pp-rail is-two">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <span key={i} className={i === (panel === "select" ? 1 : 0) || i === 5 ? "is-on" : ""} />)}
        </div>
        <div className="ds-pp-body is-scroll is-fill" data-d={d} data-demo-body="">
          <Body panel={panel} d={d} />
        </div>
        {withHisto && <div className="ds-pp-histo-box"><Histo h={144} /></div>}
        <div className="ds-pp-foot">1 of 1 · photo</div>
      </div>
      <div className="ds-pp-win__canvas" />
    </div>
  );
}

export function AdaptiveDensityDemo({ preview }: { preview: Preview }) {
  const [h, setH] = useState("900");
  const [panel, setPanel] = useState<PanelId>("resize");
  const wrap = useRef<HTMLDivElement>(null);
  // The band the body's height asks for, and the one the drawing settled on
  // after the fit check. Both are read from the drawing, never typed in.
  // A new window or panel (its key) starts again from its height's own band.
  const key = `${h}:${panel}:${preview}`;
  const [state, setFit] = useState<{ key: string; budget: number; asked: Density; d: Density; content: number } | null>(null);
  const fit = state?.key === key ? state : null;

  useLayoutEffect(() => {
    const body = wrap.current?.querySelector<HTMLElement>("[data-demo-body]");
    if (!body) return;
    const budget = body.clientHeight;
    if (!fit) { const asked = bandFor(budget); setFit({ key, budget, asked, d: asked, content: body.scrollHeight }); return; }
    const over = body.scrollHeight > body.clientHeight + 1;
    if (over && fit.d !== "compact") setFit({ ...fit, d: DOWN[fit.d] });
    else if (fit.content !== body.scrollHeight) setFit({ ...fit, content: body.scrollHeight });
  }, [fit, key]);

  const d = fit?.d ?? "compact";
  const label = PANELS.find((p) => p.id === panel)!.label;
  return (
    <div className="ds-demo" ref={wrap}>
      <div className="ds-demo__ctl ds-pp-pickers">
        <Picker label="Window height (CSS px)" value={h} options={HEIGHTS} onChange={setH} />
        <Picker label="Panel" value={panel} options={PANELS.map((p) => ({ id: p.id, label: p.label }))} onChange={setPanel} />
      </div>
      <p className="ds-note" role="status">
        {fit
          ? `In this drawing: a ${fit.budget}px settings body asks for ${fit.asked}${fit.d !== fit.asked ? `, but ${fit.asked} would overflow, so it steps down to ${fit.d}` : ""}. ${fit.content > fit.budget + 1 ? `${fit.content}px of settings: the last ${fit.content - fit.budget}px scroll.` : "Everything fits."}`
          : "Measuring the drawing…"}
      </p>
      <Specimen preview={preview} label={`${label} · ${d} · ${h}px window · illustrative`}>
        <AdaptiveWindow height={Number(h)} panel={panel} d={d} />
      </Specimen>
      <p className="ds-t-caption">
        An interactive illustration at the editor's real card width, its real rule for card height and its real
        thresholds. It is not the editor: the photo, the values and the body heights are the drawing's own. The
        editor's measured bands are in the tables below.
      </p>
    </div>
  );
}

/** The three bands, and the measured matrix across every chapter. */
export function AdaptiveDensityFacts() {
  return (
    <>
      <div className="ds-table-scroll">
        <table className="ds-table">
          <caption className="visually-hidden">The three adaptive densities</caption>
          <thead><tr><th scope="col">Aspect</th><th scope="col">Compact</th><th scope="col">Regular</th><th scope="col">Comfortable</th></tr></thead>
          <tbody>
            {ADAPTIVE_BANDS.map((b) => (
              <tr key={b.aspect}><th scope="row">{b.aspect}</th><td>{b.compact}</td><td>{b.regular}</td><td>{b.comfortable}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h4 className="ds-h3">Measured in the editor, every chapter</h4>
      <p className="ds-note">
        Scripted Chromium against the development branch, 1440px wide, the same 2000×1198 photo, each tile opened from
        the rail, in the Light theme (Dark screenshots at 650 and 1080 showed the same bands). “Body” is the settings
        body's height; the band is what the panel settled on.
      </p>
      <div className="ds-table-scroll">
        <table className="ds-table ds-table--num">
          <caption className="visually-hidden">Adaptive density measured per chapter at 600 and 1080px tall</caption>
          <thead><tr><th scope="col">Chapter</th><th scope="col">Body at 600</th><th scope="col">Band at 600</th><th scope="col">Body at 1080</th><th scope="col">Band at 1080</th></tr></thead>
          <tbody>
            {ADAPTIVE_CHAPTERS.map((r) => (
              <tr key={r.chapter}><th scope="row">{r.chapter}</th><td>{r.short}</td><td>{r.shortBand}</td><td>{r.tall}</td><td>{r.tallBand}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
