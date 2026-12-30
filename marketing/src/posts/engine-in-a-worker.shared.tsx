/* The parts of "The engine left the main thread" that are the same in every
 * language: FIG 3's chart and the two code samples. The words in them are
 * props; without any, they are in English. */

import type { CSSProperties } from "react";
import { formatNumber } from "../i18n/words";

/* ── FIG 3's data ─────────────────────────────────────────────────────────
 * Bytes per postMessage, on a log scale, because a linear axis would render
 * the first three rows as nothing at all — a 4096² layer is a million times a
 * pointer event, and the whole point of the figure is that the small ones are
 * budgets and the big ones are pixels.
 *
 * The bar widths are DERIVED from `bytes`, never typed in. Hand-written
 * percentages are a second copy of the data that silently stops agreeing with
 * the first, and this figure's entire claim is the ratio between the rows.
 */
const SCALE_LO = 10; // log2(1 KiB)  — left edge of the axis
const SCALE_HI = 26; // log2(64 MiB) — right edge

interface Payload {
  /** Second line under the label — the shape of the thing, or its time budget. */
  note?: string;
  /** The ONE number. Bar width and the over-budget ratio both derive from it. */
  bytes: number;
  /**
   * A budget row is a reference line, not a thing anyone sends.
   *
   * ⚠️ This field exists because deriving "over budget" from bytes alone got
   * it wrong, and the browser caught it: the 100 KiB interaction budget is ten
   * times the 10 KiB frame budget, so the arithmetic dutifully labelled a
   * REFERENCE LINE "10× over" and painted it as a violation. The ratio was
   * right and the sentence it made was false. Only a payload can exceed a
   * budget; a budget just sits there.
   */
  budget?: true;
}

const FRAME_BUDGET = 10 * 1024;

/** The chart's words. The bytes, and so the bars, are the same in every
 *  language; how a size is written is not. */
interface ChartWords {
  head: string;
  range: string;
  /** Label and size of each row, in the order of PAYLOADS. */
  rows: readonly (readonly [label: string, size: string])[];
  over: (times: string) => string;
  foot: string;
}

const ENGLISH: ChartWords = {
  head: "Bytes per postMessage, log scale",
  range: "1 KiB → 64 MiB",
  rows: [
    ["Pointer event", "~60 B"],
    ["Frame budget", "10 KiB"],
    ["Interaction budget", "100 KiB"],
    ["1920×1080 RGBA frame", "7.9 MiB"],
    ["4096×4096 RGBA layer", "64 MiB"],
  ],
  over: (times) => `${times}× over`,
  foot: "The line sits at the 10\u00a0KiB per-frame budget. Every bar past it is a frame you drop.",
};

const PAYLOADS: Payload[] = [
  { note: "{ tool, x, y, pressure }", bytes: 60 },
  { note: "16 ms", bytes: FRAME_BUDGET, budget: true },
  { note: "100 ms", bytes: 100 * 1024, budget: true },
  { bytes: 1920 * 1080 * 4 },
  { bytes: 4096 * 4096 * 4 },
];

/** Position on the log axis, 0–100. Clamped at the low end: a pointer event is
 *  60 bytes, which sits BELOW the 1 KiB left edge and computes to −25%. It is
 *  drawn as a visible sliver instead of a negative bar, because "smaller than
 *  the axis can show" is the true reading and an invisible bar is not. */
const widthOf = (bytes: number) =>
  Math.max(1.5, ((Math.log2(bytes) - SCALE_LO) / (SCALE_HI - SCALE_LO)) * 100);

/** How many times over the per-frame clone budget, or null if it is not a
 *  payload or it fits. Derived, so the "810×" in the caption and the "810×" in
 *  the row cannot drift apart — and so neither can drift from the byte count
 *  that produced them. Rounded, because 810.0× is false precision here. */
const overBudget = (p: Payload) =>
  !p.budget && p.bytes > FRAME_BUDGET ? Math.round(p.bytes / FRAME_BUDGET) : null;

export function PayloadChart({ say = ENGLISH }: { say?: ChartWords }) {
  // The dashed budget rule is positioned from the SAME formula the bars use,
  // handed to CSS as a custom property. It was a literal 20.76% in the
  // stylesheet first, which is the formula's answer copied by hand into a
  // second place that could not be recomputed.
  return (
    <div
      className="scale"
      style={{ "--budget-at": `${widthOf(FRAME_BUDGET).toFixed(2)}%` } as CSSProperties}
    >
      <p className="scale__head">
        <span>{say.head}</span>
        <span className="scale__range">{say.range}</span>
      </p>

      {/* A table, not a stack of divs. Each row is a label, a magnitude and
          a value — that is tabular data, and a screen reader should get the
          numbers rather than a wall of unlabeled bars. The bar itself is
          decorative and the figure it depicts is in the next cell as text. */}
      {/* Roles stated explicitly: the phone layout (styles.css) changes
          these elements' `display`, which drops implicit table semantics
          in some screen readers. */}
      <table className="scale__grid" role="table">
        <tbody role="rowgroup">
          {PAYLOADS.map((p, i) => {
            const [label, size] = say.rows[i]!;
            const over = overBudget(p);
            return (
              <tr
                key={label}
                role="row"
                className={[
                  "scale__row",
                  p.budget && "scale__row--budget",
                  over && "scale__row--over",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <th scope="row" role="rowheader" className="scale__label">
                  {label}
                  {p.note && <span className="scale__note">{p.note}</span>}
                </th>
                <td role="cell" className="scale__track">
                  <span
                    className="scale__bar"
                    style={{ width: `${widthOf(p.bytes).toFixed(2)}%` }}
                    aria-hidden="true"
                  />
                </td>
                <td role="cell" className="scale__value">
                  <span className="fig">{size}</span>
                  {over !== null && (
                    <span className="scale__over">{say.over(formatNumber(over))}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="scale__foot">{say.foot}</p>
    </div>
  );
}

export function BlitCode({
  file = "engine.worker.ts: fire-and-forget, not routed through the queue",
  copy = "copy once, worker-side",
}: {
  file?: string;
  copy?: string;
}) {
  return (
    <pre className="post__code">
      <code>
        <span className="tok-c">{`// ${file}`}</span>
        {"\n"}
        <span className="tok-k">function</span>
        {" blit() {\n  "}
        <span className="tok-k">if</span>
        {" (!tool || !surface) "}
        <span className="tok-k">return</span>
        {";\n  tool.recomposite();\n  "}
        <span className="tok-k">const</span>
        {" view = "}
        <span className="tok-k">new</span>
        {" Uint8ClampedArray(wasmMemory.buffer, tool.data_ptr(), tool.data_len());\n  backbuffer.data.set(view);          "}
        <span className="tok-c">{`// ${copy}`}</span>
        {"\n  surface.getContext("}
        <span className="tok-s">"2d"</span>
        {").putImageData(backbuffer, 0, 0);\n}"}
      </code>
    </pre>
  );
}

export function CloneCode({
  why = "structuredClone uses the same transfer machinery as postMessage",
  copied = "copied silently, byteLength still",
  threw = "threw:",
}: {
  why?: string;
  copied?: string;
  threw?: string;
}) {
  return (
    <pre className="post__code">
      <code>
        <span className="tok-k">const</span>
        {" m = "}
        <span className="tok-k">new</span>
        {" WebAssembly.Memory({ initial: 1 });\n"}
        <span className="tok-k">try</span>
        {" {\n  "}
        <span className="tok-c">{`// ${why}`}</span>
        {"\n  structuredClone(m.buffer, { transfer: [m.buffer] });\n  console.log("}
        <span className="tok-s">{`"${copied}"`}</span>
        {", m.buffer.byteLength);\n} "}
        <span className="tok-k">catch</span>
        {" (e) {\n  console.log("}
        <span className="tok-s">{`"${threw}"`}</span>
        {", e.constructor.name, e.message);\n}"}
      </code>
    </pre>
  );
}
