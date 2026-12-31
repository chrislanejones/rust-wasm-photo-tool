import type { ReactNode } from "react";
import {
  A11Y_RULES,
  ADAPTIVE_BANDS,
  ASYNC_STATES,
  BATCH_PANELS,
  COLOR_GROUPS,
  COMPONENTS,
  CREATE_TILE_DOCS,
  DOCS,
  EDIT_TILE_DOCS,
  ENHANCE_PANELS,
  KNOWN_GAPS,
  NUMBER_FIELD_STATES,
  PANEL_PARTS,
  PANEL_SIZES,
  REPO_BLOB,
  SELECT_MODE_DOCS,
  SURFACES,
  TOP_BAR_FITS,
  TYPE_SCALE,
  type ComponentCategory,
} from "../../data/designSystem";
import { EDITOR_TOKENS } from "../../data/editorTokens";
import { external } from "../../config";
import { Rules, Section, Sub, Table, say } from "./kit";

/* The editor's reference: every token, part, state and panel, read from
 * data/designSystem.ts (whose paths a test keeps alive) and the generated
 * editorTokens.ts. The theory sections above it say why; these say what. */

const LIGHT = EDITOR_TOKENS.light as Record<string, string>;
const DARK = EDITOR_TOKENS.dark as Record<string, string>;

const src = (path: string, label: ReactNode = <code>{path.split("/").pop()}</code>) => (
  <a href={REPO_BLOB + path} {...external}>
    {label}
  </a>
);

function Swatch({ value }: { value: string | undefined }) {
  if (!value) return <span className="dt-small">—</span>;
  return (
    <span className="dt-tok">
      <i style={{ background: value }} aria-hidden="true" />
      <code>{value}</code>
    </span>
  );
}

/** A tabbed card: what it is on the edge, its name, then its lines. */
function Card({ tab, name, children, dashed }: { tab: string; name: ReactNode; children: ReactNode; dashed?: boolean }) {
  return (
    <article className={`dt-card dt-ref${dashed ? " dt-card--dashed" : ""}`}>
      <p className="ih-tab">{tab}</p>
      <h4>{name}</h4>
      {children}
    </article>
  );
}

function Lines({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="dt-dl">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EditorTokens({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="tokens"
      kicker="editor.tokens.kicker"
      title={say("editor.tokens.title")}
      intro={say("editor.tokens.intro")}
    >
      {COLOR_GROUPS.map((g) => (
        <div key={g.title} className="dt-stack">
          <Sub>{say(g.title)}</Sub>
          <Table
            caption={say("editor.tokens.caption", { group: say(g.title) })}
            head={[say("head.token"), say("head.light"), say("head.dark")]}
            rows={g.tokens.map((t) => [<code key={t}>--{t}</code>, <Swatch key="l" value={LIGHT[t]} />, <Swatch key="d" value={DARK[t]} />])}
          />
          {g.note && <p className="dt-small">{say(g.note)}</p>}
        </div>
      ))}
    </Section>
  );
}

export function EditorScale({ n }: { n: number }) {
  return (
    <Section n={n} anchor="type-scale" kicker="editor.scale.kicker" title={say("editor.scale.title")} intro={say("editor.scale.intro")}>
      <Table
        caption={say("editor.scale.caption")}
        head={[say("head.class"), say("head.size"), say("head.usedFor")]}
        rows={TYPE_SCALE.map((t) => [<code key={t.cls}>{t.cls}</code>, t.px, say(t.use)])}
      />
      <div className="dt-boxes dt-grid">
        {SURFACES.map((s) => (
          <Card key={s.name} tab={say(s.width)} name={say(s.name)}>
            <p>{say(s.what)}</p>
          </Card>
        ))}
      </div>
    </Section>
  );
}

const CATEGORIES: ComponentCategory[] = ["Actions", "Controls", "Feedback", "Surfaces"];
const CATEGORY = { Actions: "category.actions", Controls: "category.controls", Feedback: "category.feedback", Surfaces: "category.surfaces" } as const;

export function EditorCatalog({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="components"
      kicker="editor.catalog.kicker"
      title={say("editor.catalog.title", { count: COMPONENTS.length })}
      intro={say("editor.catalog.intro")}
    >
      {CATEGORIES.map((cat) => (
        <div key={cat} className="dt-stack">
          <Sub>{say(CATEGORY[cat])}</Sub>
          <div className="dt-boxes dt-grid">
            {COMPONENTS.filter((c) => c.category === cat).map((c) => (
              <Card key={c.name} tab={say(CATEGORY[cat])} name={src(c.source, <code>{c.name}</code>)}>
                <p>{say(c.what)}</p>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </Section>
  );
}

export function EditorStates({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="states"
      kicker="editor.states.kicker"
      title={say("editor.states.title")}
      intro={say("editor.states.intro")}
    >
      <Sub>{say("editor.states.text.1")}</Sub>
      <Table
        caption={say("editor.states.caption")}
        head={[say("head.state"), say("head.means"), say("head.shows")]}
        rows={ASYNC_STATES.map((s) => [say(s.state), say(s.means), say(s.shows)])}
      />
      <Sub id="number-fields">{say("editor.states.text.2")}</Sub>
      <Table
        caption={say("editor.states.caption.2")}
        head={[say("head.state"), say("head.looks"), say("head.does")]}
        rows={NUMBER_FIELD_STATES.map((s) => [say(s.state), say(s.looks), say(s.does)])}
      />
      <Rules
        rows={[
          [say("editor.states.row.1.name"), say("editor.states.row.1.text")],
          [say("editor.states.row.2.name"), say("editor.states.row.2.text")],
          [say("editor.states.row.3.name"), say("editor.states.row.3.text")],
        ]}
      />
    </Section>
  );
}

export function EditorAnatomy({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="panel-anatomy"
      kicker="editor.panelAnatomy.kicker"
      title={say("editor.panelAnatomy.title")}
      intro={say("editor.panelAnatomy.intro")}
    >
      <Table
        caption={say("editor.panelAnatomy.caption")}
        head={[say("head.part"), say("head.owner"), say("head.rule")]}
        rows={PANEL_PARTS.map((p) => [say(p.part), <code key="o">{p.place ? `${p.owner} · ${say(p.place)}` : p.owner}</code>, say(p.rule)])}
      />
      <Sub>{say("editor.panelAnatomy.text.1")}</Sub>
      <Table caption={say("editor.panelAnatomy.caption.2")} head={[say("head.measure"), say("head.value")]} rows={PANEL_SIZES.map((s) => [say(s.what), say(s.value)])} />
      <Sub id="adaptive-density">{say("editor.panelAnatomy.text.2")}</Sub>
      <Table
        caption={say("editor.panelAnatomy.caption.3")}
        head={["", say("head.compact"), say("head.regular"), say("head.comfortable")]}
        rows={ADAPTIVE_BANDS.map((b) => [say(b.aspect), say(b.compact), say(b.regular), say(b.comfortable)])}
      />
    </Section>
  );
}

export function EnhanceChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="enhance-panels"
      kicker="editor.enhance.kicker"
      title={say("editor.enhance.title")}
      intro={say("editor.enhance.intro")}
    >
      <div className="dt-boxes dt-grid">
        {ENHANCE_PANELS.map((p) => (
          <Card key={p.id} tab={say("editor.enhance.tab")} name={src(p.source, say(p.name))}>
            <p>{say(p.status)}</p>
            <ul className="dt-ul">
              {p.controls.map((c) => (
                <li key={c}>{say(c)}</li>
              ))}
            </ul>
            <Lines
              rows={[
                [say("editor.enhance.row.1.name"), say(p.commits)],
                [say("editor.enhance.row.2.name"), p.menu.length ? p.menu.map((m) => say(m)).join(" · ") : "—"],
              ]}
            />
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function SelectChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="select-panels"
      kicker="editor.select.kicker"
      title={say("editor.select.title")}
      intro={say("editor.select.intro")}
    >
      <Table
        caption={say("editor.select.caption")}
        head={[say("head.tile"), say("head.gesture"), say("head.settings")]}
        rows={SELECT_MODE_DOCS.map((m) => [say(m.name), say(m.gesture), say(m.controls)])}
      />
    </Section>
  );
}

export function CreateChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="create-panels"
      kicker="editor.create.kicker"
      title={say("editor.create.title")}
      intro={say("editor.create.intro")}
    >
      <div className="dt-boxes dt-grid">
        {CREATE_TILE_DOCS.map((t) => (
          <Card key={t.tileId} tab={say("editor.create.tab")} name={src(t.source, say(t.name))}>
            <p>{say(t.parts)}</p>
            <Lines
              rows={[
                [say("editor.create.row.1.name"), say(t.menu)],
                [say("editor.create.row.2.name"), say(t.panelOnly)],
              ]}
            />
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function EditChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="edit-panels"
      kicker="editor.edit.kicker"
      title={say("editor.edit.title")}
      intro={say("editor.edit.intro")}
    >
      <div className="dt-boxes dt-grid">
        {EDIT_TILE_DOCS.map((t) => (
          <Card key={t.tileId} tab={say("editor.edit.tab")} name={src(t.source, say(t.name))}>
            <p>{say(t.parts)}</p>
            <Lines
              rows={[
                [say("editor.edit.row.1.name"), say(t.menu)],
                [say("editor.edit.row.2.name"), say(t.panelOnly)],
              ]}
            />
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function BatchChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="batch-panels"
      kicker="editor.batch.kicker"
      title={say("editor.batch.title")}
      intro={say("editor.batch.intro")}
    >
      <div className="dt-boxes dt-grid">
        {BATCH_PANELS.map((p) => (
          <Card key={p.id} tab={say(p.scope === "both" ? "batch.scope.both" : "batch.scope.shown")} name={src(p.source, say(p.name))} dashed={p.scope === "both"}>
            <ul className="dt-ul">
              {p.controls.map((c) => (
                <li key={c}>{say(c)}</li>
              ))}
            </ul>
            <Lines
              rows={[
                [say("editor.batch.row.1.name"), say(p.run)],
                [say("editor.batch.row.2.name"), say(p.after)],
              ]}
            />
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function TopBarFits() {
  return (
    <>
      <Sub>{say("editor.topBarFits.text.1")}</Sub>
      <Table
        caption={say("editor.topBarFits.caption")}
        head={[say("head.window"), say("head.panelsOpen"), say("head.bar"), say("head.layout")]}
        rows={TOP_BAR_FITS.map((r) => [say(r.window), say(r.panels), r.bar, say(r.layout)])}
      />
    </>
  );
}

export function A11yCards() {
  return (
    <div className="dt-boxes dt-grid">
      {A11Y_RULES.map((r) => (
        <Card key={r.title} tab={say("editor.a11yCards.tab")} name={say(r.title)}>
          <p>{say(r.body)}</p>
        </Card>
      ))}
    </div>
  );
}

export function EditorSource({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="source"
      kicker="editor.source.kicker"
      title={say("editor.source.title")}
      intro={say("editor.source.intro")}
    >
      <div className="dt-boxes dt-grid">
        {DOCS.map((d) => (
          <a key={d.path} href={REPO_BLOB + d.path} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{d.path.split("/").pop()}</span>
            <strong>{say(d.label)}</strong>
            <span>{say(d.what)}</span>
          </a>
        ))}
      </div>
      <Sub id="known-gaps">{say("editor.source.text.1")}</Sub>
      <Table caption={say("editor.source.caption")} head={[say("head.where"), say("head.whatIsWrong")]} rows={KNOWN_GAPS.map((g) => [say(g.what), say(g.detail)])} />
    </Section>
  );
}
