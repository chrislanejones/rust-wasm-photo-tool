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
import { Rules, Section, Sub, Table } from "./kit";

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
      kicker="Tokens"
      title="Every color, in both themes"
      intro="The eight swatches above are the ones you notice. These are all of them, grouped by job, with the value each theme gives the same name."
    >
      {COLOR_GROUPS.map((g) => (
        <div key={g.title} className="dt-stack">
          <Sub>{g.title}</Sub>
          <Table
            caption={`${g.title}: light and dark values`}
            head={["Token", "Light", "Dark"]}
            rows={g.tokens.map((t) => [<code key={t}>--{t}</code>, <Swatch key="l" value={LIGHT[t]} />, <Swatch key="d" value={DARK[t]} />])}
          />
          {g.note && <p className="dt-small">{g.note}</p>}
        </div>
      ))}
    </Section>
  );
}

export function EditorScale({ n }: { n: number }) {
  return (
    <Section n={n} anchor="type-scale" kicker="Scale" title="Four sizes, three surfaces" intro="The type ladder the panels are set in, and the three shapes the editor takes as the window narrows.">
      <Table
        caption="Editor type scale"
        head={["Class", "Size", "Used for"]}
        rows={TYPE_SCALE.map((t) => [<code key={t.cls}>{t.cls}</code>, t.px, t.use])}
      />
      <div className="dt-boxes dt-grid">
        {SURFACES.map((s) => (
          <Card key={s.name} tab={s.width} name={s.name}>
            <p>{s.what}</p>
          </Card>
        ))}
      </div>
    </Section>
  );
}

const CATEGORIES: ComponentCategory[] = ["Actions", "Controls", "Feedback", "Surfaces"];

export function EditorCatalog({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="components"
      kicker="Catalog"
      title={`${COMPONENTS.length} components`}
      intro="Every primitive in components/ui and the panel pieces built on them, by what they do. Each name opens its source."
    >
      {CATEGORIES.map((cat) => (
        <div key={cat} className="dt-stack">
          <Sub>{cat}</Sub>
          <div className="dt-boxes dt-grid">
            {COMPONENTS.filter((c) => c.category === cat).map((c) => (
              <Card key={c.name} tab={cat} name={src(c.source, <code>{c.name}</code>)}>
                <p>{c.what}</p>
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
      kicker="States"
      title="Loading, working, failing"
      intro="Anything that waits is in one of five states, and says which. The one editable number has six looks, and hover is only a look."
    >
      <Sub>Anything that waits</Sub>
      <Table
        caption="Async states"
        head={["State", "Means", "Shows"]}
        rows={ASYNC_STATES.map((s) => [s.state, s.means, s.shows])}
      />
      <Sub id="number-fields">Number fields</Sub>
      <Table
        caption="Number field states"
        head={["State", "Looks", "Does"]}
        rows={NUMBER_FIELD_STATES.map((s) => [s.state, s.looks, s.does])}
      />
      <Rules
        rows={[
          ["Skeleton", "Something that exists hasn’t arrived yet. A thumbnail is either a skeleton or the real photo, never a gray half-loaded one."],
          ["Progress", "Something new is being made. The source stays visible and can’t be touched until it’s done."],
          ["Failure", "It didn’t work. The error replaces the progress, says what failed, and offers Try again."],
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
      kicker="Panel anatomy"
      title="Every panel, the same parts"
      intro="Top to bottom, the parts a Tools panel is built from, who owns each one, and the rule it keeps."
    >
      <Table
        caption="Panel parts"
        head={["Part", "Owner", "Rule"]}
        rows={PANEL_PARTS.map((p) => [p.part, <code key="o">{p.owner}</code>, p.rule])}
      />
      <Sub>Measured sizes</Sub>
      <Table caption="Measured panel sizes" head={["Measure", "Value"]} rows={PANEL_SIZES.map((s) => [s.what, s.value])} />
      <Sub id="adaptive-density">The three bands, side by side</Sub>
      <Table
        caption="Adaptive density bands"
        head={["", "Compact", "Regular", "Comfortable"]}
        rows={ADAPTIVE_BANDS.map((b) => [b.aspect, b.compact, b.regular, b.comfortable])}
      />
    </Section>
  );
}

export function EnhanceChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="enhance-panels"
      kicker="Enhance"
      title="Five panels that change the whole photo"
      intro="What each panel shows, how it commits, and what it hands the right-click menu."
    >
      <div className="dt-boxes dt-grid">
        {ENHANCE_PANELS.map((p) => (
          <Card key={p.id} tab="Enhance" name={src(p.source, p.name)}>
            <p>{p.status}</p>
            <ul className="dt-ul">
              {p.controls.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <Lines
              rows={[
                ["Commits", p.commits],
                ["Menu", p.menu.length ? p.menu.join(" · ") : "—"],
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
      kicker="Select"
      title="Six ways to pick pixels"
      intro="A tile with settings shows them; a tile with none shows the gesture instead, so the panel is never empty."
    >
      <Table
        caption="Select tiles"
        head={["Tile", "Gesture", "Settings"]}
        rows={SELECT_MODE_DOCS.map((m) => [m.name, m.gesture, m.controls])}
      />
    </Section>
  );
}

export function CreateChapter({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="create-panels"
      kicker="Create"
      title="Things you add to the picture"
      intro="Top to bottom, what each panel shows; what the right-click menu offers; and what only the panel has, and why."
    >
      <div className="dt-boxes dt-grid">
        {CREATE_TILE_DOCS.map((t) => (
          <Card key={t.tileId} tab="Create" name={src(t.source, t.name)}>
            <p>{t.parts}</p>
            <Lines
              rows={[
                ["Menu", t.menu],
                ["Panel only", t.panelOnly],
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
      kicker="Edit"
      title="Changing the frame"
      intro="Crop, transform and the rest of the Edit chapter. The menu repeats a panel’s own buttons; the panel keeps what needs room."
    >
      <div className="dt-boxes dt-grid">
        {EDIT_TILE_DOCS.map((t) => (
          <Card key={t.tileId} tab="Edit" name={src(t.source, t.name)}>
            <p>{t.parts}</p>
            <Lines
              rows={[
                ["Menu", t.menu],
                ["Panel only", t.panelOnly],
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
      kicker="Batch"
      title="Many photos, one action"
      intro="Each panel says which photos the run takes, in words, right above its one action. A dashed box runs Main and Exceptions in one pass."
    >
      <div className="dt-boxes dt-grid">
        {BATCH_PANELS.map((p) => (
          <Card key={p.id} tab={p.scope === "both" ? "Batch · both groups" : "Batch · shown group"} name={src(p.source, p.name)} dashed={p.scope === "both"}>
            <ul className="dt-ul">
              {p.controls.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <Lines
              rows={[
                ["Run", p.run],
                ["After", p.after],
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
      <Sub>Measured: what fits where</Sub>
      <Table
        caption="Top bar layout by window"
        head={["Window", "Panels open", "Bar", "Layout"]}
        rows={TOP_BAR_FITS.map((r) => [r.window, r.panels, r.bar, r.layout])}
      />
    </>
  );
}

export function A11yCards() {
  return (
    <div className="dt-boxes dt-grid">
      {A11Y_RULES.map((r) => (
        <Card key={r.title} tab="Rule" name={r.title}>
          <p>{r.body}</p>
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
      kicker="Source"
      title="Read the source, and what it still gets wrong"
      intro="The documents behind every section here, and the gaps found while measuring them. Each gap is open; none is hidden."
    >
      <div className="dt-boxes dt-grid">
        {DOCS.map((d) => (
          <a key={d.path} href={REPO_BLOB + d.path} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{d.path.split("/").pop()}</span>
            <strong>{d.label}</strong>
            <span>{d.what}</span>
          </a>
        ))}
      </div>
      <Sub id="known-gaps">Known gaps</Sub>
      <Table caption="Known gaps" head={["Where", "What is wrong"]} rows={KNOWN_GAPS.map((g) => [g.what, g.detail])} />
    </Section>
  );
}
