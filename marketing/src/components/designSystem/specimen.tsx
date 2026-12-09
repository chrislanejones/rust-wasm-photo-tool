import type { CSSProperties, ReactNode } from "react";
import { EDITOR_TOKENS } from "../../data/editorTokens";
import { REPO_BLOB } from "../../data/designSystem";

/* Shared by the /design-system page and its panel-pattern sections.
 *
 * An editor specimen is STATIC markup styled from the editor's real color
 * tokens (data/editorTokens.ts, generated from app/src/styles.css). It is a
 * picture of a component, hidden from assistive tech and described in words
 * beside it. */

export type Theme = "light" | "dark";
export type Preview = Theme | "both";

/** The editor tokens as `--e-*` custom properties for one theme. */
export function themeVars(theme: Theme): CSSProperties {
  const t = EDITOR_TOKENS[theme] as Record<string, string>;
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(t)) vars[`--e-${k}`] = v;
  vars["--e-radius-sm"] = EDITOR_TOKENS.radius.sm;
  vars["--e-radius-md"] = EDITOR_TOKENS.radius.md;
  vars["--e-radius-lg"] = EDITOR_TOKENS.radius.lg;
  return vars as CSSProperties;
}

export function source(path: string) {
  return `${REPO_BLOB}${path}`;
}

/** One editor-themed specimen, once per theme the preview shows. */
export function Specimen({ preview, children, label }: { preview: Preview; children: ReactNode; label: string }) {
  const themes: Theme[] = preview === "both" ? ["light", "dark"] : [preview];
  return (
    <div className={`ds-spec${themes.length > 1 ? " ds-spec--pair" : ""}`}>
      {themes.map((t) => (
        <figure key={t} className="ds-ed" data-theme={t} style={themeVars(t)}>
          <div className="ds-ed__body" aria-hidden="true">{children}</div>
          <figcaption className="ds-ed__cap">{label} · {t}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function SectionHead({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="ds-sec__head">
      <p className="ds-sec__eyebrow">{eyebrow}</p>
      <h2 className="ds-sec__title" id={`${id}-h`}>{title}</h2>
      {children && <p className="ds-sec__deck">{children}</p>}
    </header>
  );
}
