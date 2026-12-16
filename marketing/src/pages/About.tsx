import type { ReactNode } from "react";
import { Link } from "react-router";
import ClosingAsk from "../components/ClosingAsk";
import NajiArabic from "../components/NajiArabic";
import { PEOPLE, type Person } from "../data/people";
import { EDITOR_URL, external } from "../config";

/* /about — who builds this, and the horse it is named after.
 *
 * One ruled section per person in `data/people.ts`, each with a snapshot
 * print beside the bio. The `id`s (#chris, #naji) are anchors other pages
 * link to, so they stay as the data has them.
 *
 * The horse's name in Arabic is an OUTLINED SVG, not text. See
 * components/NajiArabic.tsx for why: no font on this site covers Arabic.
 */

/** Each print leans a little, alternating, like snapshots pinned to a board. */
const TILT = ["-3deg", "2.5deg"];

/** Turn each `inlineLinks` phrase in a paragraph into an off-site anchor. */
function withLinks(text: string, links: Person["inlineLinks"]): ReactNode {
  const link = links?.find((l) => text.includes(l.text));
  if (!link) return text;
  const at = text.indexOf(link.text);
  return (
    <>
      {text.slice(0, at)}
      <a href={link.href} {...external}>
        {link.text}
      </a>
      {text.slice(at + link.text.length)}
    </>
  );
}

function Name({ person }: { person: Person }) {
  return (
    <>
      {person.name}
      {person.nameNative && (
        <>
          {" "}
          <span className="ab-native">
            <NajiArabic />
          </span>
        </>
      )}
    </>
  );
}

function PersonSection({ person, index }: { person: Person; index: number }) {
  return (
    <section className="ih-pad-2xl ab-person" id={person.id}>
      <figure className="ab-print" style={{ transform: `rotate(${TILT[index % TILT.length]})` }}>
        <img
          src={person.image}
          alt={person.imageAlt}
          width={person.width}
          height={person.height}
          // The first print is near the fold; a lazy image there flashes in.
          loading={index === 0 ? "eager" : "lazy"}
          decoding="async"
          style={{ aspectRatio: `${person.width} / ${person.height}` }}
        />
        <figcaption>
          <span className="ab-role">{person.role}</span>
          <strong>
            <Name person={person} />
          </strong>
        </figcaption>
      </figure>
      <div className="ab-bio">
        <p className="ab-role">{person.role}</p>
        <h2>
          <Name person={person} />
        </h2>
        {person.bio.map((para) => (
          <p key={para}>{withLinks(para, person.inlineLinks)}</p>
        ))}
        {person.links && (
          <ul className="ab-links">
            {person.links.map((link) => (
              <li key={link.href}>
                {link.href.startsWith("/") ? (
                  <Link className="ab-pill" to={link.href}>
                    {link.label} &#8599;
                  </Link>
                ) : (
                  <a className="ab-pill" href={link.href} {...external}>
                    {link.label} &#8599;
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function About() {
  return (
    <>
      <header
        className="ih-opening"
        style={{
          padding: "var(--space-xl) var(--page-gutter) var(--space-lg)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="ab-eyebrow">About &middot; one person, one horse</p>
          <h1 className="ih-h1 ab-h1">Named after a horse. The horse is real.</h1>
        </div>
        <p className="ab-lede">
          Image Horse is one person&rsquo;s project. It started as a way to crop and compress a photo
          without handing it to somebody else&rsquo;s server, and the browser turned out to be capable
          of far more than that. The idea hasn&rsquo;t changed: editing that is simple enough to start in
          a tab and private enough to keep your pictures on your own device while you work.{" "}
          <a href={EDITOR_URL}>Try it in the editor</a>
        </p>
      </header>

      {PEOPLE.map((person, i) => (
        <PersonSection key={person.id} person={person} index={i} />
      ))}

      <ClosingAsk
        line="The editor is free and needs no account."
        sub="It runs on your own machine. Nothing you open is uploaded to edit it."
      >
        <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
          Open the editor
        </a>
      </ClosingAsk>
    </>
  );
}
