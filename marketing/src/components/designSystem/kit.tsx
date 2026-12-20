import type { CSSProperties, ReactNode } from "react";

/* The pieces every /design-system section is drawn with: a numbered section
 * (kicker, title and intro on the left, the content on the right), mono-label
 * rule rows, and a table in the site's tabbed-ink style. */

export const AMBER = "oklch(44% 0.17 45)";
export const eyebrow: CSSProperties = { font: "500 var(--text-xs) var(--font-outlier)", letterSpacing: ".08em", textTransform: "uppercase", color: AMBER };

export function Section({
  n,
  kicker,
  title,
  intro,
  anchor,
  children,
}: {
  n: number;
  kicker: string;
  title: string;
  intro: ReactNode;
  /** An id a link can name, such as #components. */
  anchor?: string;
  children: ReactNode;
}) {
  const id = `dt-h-${kicker.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section className="ih-pad-2xl dt-sec" aria-labelledby={id} id={anchor}>
      <div className="dt-sec__side">
        <p style={eyebrow}>
          {String(n).padStart(2, "0")} · {kicker}
        </p>
        <h2 id={id}>{title}</h2>
        <p>{intro}</p>
      </div>
      <div className="dt-sec__main">{children}</div>
    </section>
  );
}

/** Label-and-line rows: the mono amber word on the left says what the rule is about. */
export function Rules({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <ul className="dt-rules">
      {rows.map(([k, v], i) => (
        <li key={i}>
          <b>{k}</b>
          <span>{v}</span>
        </li>
      ))}
    </ul>
  );
}

/** A table with an ink header row; each row's first cell names it. It scrolls
 *  inside its own box on a phone rather than widening the page. */
export function Table({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption?: string }) {
  return (
    <div className="dt-scroll">
      <table className="dt-cmp">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest], r) => (
            <tr key={r}>
              <th scope="row">{first}</th>
              {rest.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A small heading inside a section, over a group of boxes or a table. */
export function Sub({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 className="dt-sub" id={id}>
      {children}
    </h3>
  );
}
