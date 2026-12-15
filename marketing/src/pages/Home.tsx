import { useState } from "react";
import { Link } from "react-router";
import Footer from "../components/Footer";
import ShotTimeline from "../components/ShotTimeline";
import ButtonSet from "../components/ButtonSet";
import CubeLetters from "../components/CubeLetters";
import { CpuIcon, ListIcon, ServerIcon } from "../components/Icons";
import { SHOTS } from "../data/shots";
import { POSTS, fmtPostDate, postPath } from "../data/posts";
import { GROUPS } from "../data/comingSoon";
import { EDITOR_URL, GITHUB_URL, external } from "../config";
import { NETWORK_PATHS } from "../../../shared/networkPaths";

type Where = "all" | "local" | "server";

/* "Being built now", straight from the /in-the-works register. Beta entries
 * first: they are the ones you can switch on today, and the GPU blur — the
 * row directly above — is one of them. */
const BUILDING = [...(GROUPS.find((g) => g.key === "building")?.items ?? [])].sort(
  (a, b) => Number(!!b.beta) - Number(!!a.beta),
);

interface Op {
  op: React.ReactNode;
  where: Exclude<Where, "all">;
  detail: React.ReactNode;
}

/* The table's copy for each server row. Kept here, in the page's own voice,
 * because it is marketing text — but WHICH rows exist comes from the registry
 * (shared/networkPaths.ts), so a new network path cannot ship without a row.
 * A row with no entry here still appears, carrying the registry's own `sends`
 * line — visible and plain rather than missing. */
const SERVER_ROW_DETAIL: Record<string, string> = {
  "Remove background, remove object, read text": "AI models that don't fit in a browser — sign in first",
  "Sync and share links": "Optional. Local editing needs no upload",
};

/** One server row per distinct `homeRow` in the registry, in registry order. */
function SERVER_ROWS(): Op[] {
  const seen = new Map<string, string>();
  for (const p of NETWORK_PATHS) {
    if (p.homeRow && !seen.has(p.homeRow)) seen.set(p.homeRow, p.sends);
  }
  return [...seen].map(([row, sends]) => ({
    op: row,
    where: "server" as const,
    detail: SERVER_ROW_DETAIL[row] ?? sends,
  }));
}

/* Every operation, and the machine it runs on.
 *
 * The table is the page's proof, not its decoration: "your photos stay on your
 * computer" is a claim every editor makes, and this is the row-by-row version
 * that can be checked. The two server rows stay in it for the same reason —
 * a list of only the flattering half is an advertisement. */
const OPS: Op[] = [
  { op: "Crop, resize, filters, presets", where: "local", detail: "Your processor does the maths, in the page" },
  { op: "Arrows, pins, text, blur and redaction", where: "local", detail: "Real layers, so you can move or undo any of it" },
  { op: "Shrinking to PNG · JPEG · WebP · AVIF", where: "local", detail: "One click to resize, one to compress" },
  {
    op: "Your originals and edit history",
    where: "local",
    detail: (
      <>
        Kept in this browser, undo to <span className="fig">1000</span> steps
      </>
    ),
  },
  { op: "Camera data (location, device)", where: "local", detail: "Keep it, strip it, or drop just the GPS" },
  ...SERVER_ROWS(),
];

const FILTERS = [
  { key: "all", label: "Everything", Icon: ListIcon },
  { key: "local", label: "Your computer", Icon: CpuIcon },
  { key: "server", label: "A server, if you opt in", Icon: ServerIcon },
] as const;

/* The three jobs people most often bring, each with a real example and the
 * tool page that shows it. Numbered rather than iconed: these are tasks, and
 * an icon for "you run a shop" is a stock illustration pretending to be
 * information. The privacy case is not a row of its own any more: it applies
 * to all three, so it sits in the hero and in the table further down. */
const AUDIENCES = [
  {
    n: "01",
    who: "Support walkthrough",
    title: "Number the steps on a screenshot.",
    body: "Drop an arrow on the button to press, a numbered pin on each step and a short label beside it. Blur the email address in the corner, then export it straight into the help article.",
    tags: ["Arrows", "Numbered pins", "Text labels", "Blur"],
    link: { to: "/annotate-image", label: "See annotation tools" },
  },
  {
    n: "02",
    who: "Photo cleanup",
    title: "Crop it, brighten it, erase the stray sign.",
    body: "Crop to the shape you need, press Auto for a starting point, then paint over the bin in the background and the Magic Eraser fills it in from the pixels around it.",
    tags: ["Crop", "Auto tone", "Magic Eraser", "Presets"],
    link: { to: "/photo-editor", label: "See the photo editor" },
  },
  {
    n: "03",
    who: "Batch resize",
    title: "Forty product photos, one pass.",
    body: "Resize and compress a whole folder at once, crop them all to one shape, stamp your logo on every frame and export to WebP or AVIF for a faster page.",
    tags: ["Batch resize", "Logo stamp", "WebP · AVIF"],
    link: { to: "/batch-image-editor", label: "See the batch editor" },
  },
];

const CAPTION_BASE = "Every operation, and the machine it runs on.";

export default function Home() {
  const [where, setWhere] = useState<Where>("all");

  // The caption's tally is counted off the table, never typed. A caption that
  // says "5" over four rows is worse than no caption at all.
  const shown = OPS.filter((o) => where === "all" || o.where === where);
  const caption =
    where === "all"
      ? CAPTION_BASE
      : where === "local"
        ? `${shown.length} of ${OPS.length} things happen on your own computer.`
        : `${shown.length} of ${OPS.length} things reach a server, and only once you sign in or switch online features on.`;

  // Cursor spotlight — scoped to the hero, never page-wide, and only where
  // there's a real pointer to follow.
  const spotlight = (e: React.PointerEvent<HTMLElement>) => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <>
      <main id="main" className="home">
        {/* The headline sells the four things people actually come here to do,
            in the order they do them, and the highlighter band lands on the
            one that is hardest to do elsewhere without uploading. The marker
            is this product's own vocabulary: it is an annotation tool. */}
        <header className="hero" id="hero" onPointerMove={spotlight}>
          <div className="hero__spotlight" aria-hidden="true" />

          <div className="hero__grid">
            <div className="hero__lead">
              <p className="hero__eyebrow">Browser-based image annotation and photo editing</p>
              <h1 className="hero__display">
                Circle it. Crop it. <mark className="mark">Shrink it.</mark> Send it.
              </h1>
            </div>
            <div className="hero__aside">
              <p className="hero__deck">
                Point out a problem with an arrow, number the steps in a screenshot or resize a whole
                set of photos. Edit right in your browser without uploading your images or creating
                an account.
              </p>
              <div className="hero__actions">
                <a className="cta cta--fill" href={EDITOR_URL} {...external}>
                  Open the editor
                </a>
                <Link className="cta cta--outline" to="/annotate-image">
                  See annotation tools
                </Link>
              </div>
              <p className="hero__privacy">
                <Link to="/privacy-policy">How local editing works</Link>
              </p>
              <p className="hero__trust">
                <span>$0, forever</span>
                <span>No signup</span>
                <span>Keeps working if the network drops</span>
                <span>No upload to edit</span>
              </p>
            </div>
          </div>

          {/* A real browser capture, not a redrawn frame. It is still the LCP
              and still loads eagerly; the rail underneath only reaches for an
              older frame once someone drags it. */}
          <ShotTimeline shots={SHOTS} />
        </header>

        {/* ── Cream ── Who it is for, before what it contains. */}
        <section className="board board--cream" id="made-for">
          <header className="board__head">
            <h2 className="board__title">Made for the jobs in between.</h2>
            <p className="board__deck">
              Not a darkroom. Not a design suite. Image Horse is for the five-minute picture job
              that keeps landing on your desk. Here are three, start to finish.
            </p>
          </header>

          <ol className="made">
            {AUDIENCES.map((a) => (
              <li className="made__item" key={a.n}>
                <span className="made__eyebrow">
                  {a.n} &mdash; {a.who}
                </span>
                <h3 className="made__title">{a.title}</h3>
                <p className="made__body">{a.body}</p>
                <p className="made__link">
                  <Link to={a.link.to}>
                    {a.link.label} <span aria-hidden="true">&rarr;</span>
                  </Link>
                </p>
                <div className="made__tags">
                  {a.tags.map((t) => (
                    <span className="made__tag" key={t}>
                      {t}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          {/* The first row, done for real. Both images came out of the released
              editor (edit.imagehorse.app, v10.0): a fictional help-desk page,
              two Callout pins, an arrow and a third pin, then Export › WebP.
              The left one is a screenshot of the editor with the marks still
              editable; the right one is the downloaded file, byte for byte.
              Fictional data only: no customer, product or person is real. */}
          <figure className="walk" aria-labelledby="walk-cap">
            <div className="walk__pair">
              <div className="walk__frame">
                <img
                  src="/examples/annotate-support-editor.webp"
                  width={1440}
                  height={665}
                  loading="lazy"
                  decoding="async"
                  alt="The Image Horse editor with the Pins tool open on a sample help-desk settings page. Pin 1 is labeled “Turn on Daily summary” beside a switch, pin 2 is labeled “Pick a time” beside a time menu, and an arrow runs from pin 3 to the Save changes button."
                />
                <span className="walk__label">In the editor</span>
              </div>
              <div className="walk__frame">
                <img
                  src="/examples/annotate-support-export.webp"
                  width={1100}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  alt="The exported image: the same sample settings page with the three numbered pins, both labels and the arrow to Save changes drawn in."
                />
                <span className="walk__label">The exported WebP</span>
              </div>
            </div>
            <figcaption id="walk-cap" className="walk__cap">
              A support walkthrough in three steps: two Callout pins, an arrow and a pin, then
              Export. The page is made up for the example.{" "}
              <Link to="/annotate-image">How annotation works</Link>
            </figcaption>
          </figure>
        </section>

        {/* The tool run, beside tiles that can actually be pressed. A picture
            of an interface asks to be taken on trust; these do not. */}
        <section className="editor" id="editor">
          <div className="editor__shot">
            <ButtonSet />
          </div>
          <div className="editor__text">
            <h2 className="section__title section__title--sm">
              Every tool you&rsquo;d reach for. None you&rsquo;d have to learn.
            </h2>
            <p className="editor__run">
              Crop · Resize · Brightness and contrast · Auto tone · Twelve presets · Copy a look to
              other photos · Blur · Arrows, boxes, pins and callouts · Text bubbles in three
              typefaces · Emoji · Blur, pixelate and black-box redaction · Magic-wand select · Magic
              eraser · Layers · Warp a whole layer, text still editable · Undo to a thousand steps ·
              Compare two screenshots · Find duplicates · Batch crop, resize, redaction and logo
              stamping · Export to PNG, JPEG, WebP or AVIF · Voice commands (Beta)
            </p>
            <p className="lede editor__lede">
              All of it is free, and with a photo open it keeps working if the network drops. Your edits are kept in this browser between
              visits; sign in only if you want them on another machine, a share link, or the AI
              tools &mdash; the AI buttons wear a small gold key, and pressing one tells you what it needs.
            </p>
          </div>
        </section>

        {/* ── Cream ── The claim, with its receipts attached. */}
        <section className="board board--cream" id="runs">
          <header className="board__head">
            <h2 className="board__title">Your photos stay on your computer.</h2>
            <p className="board__deck">
              Most online editors upload your picture the moment you open it. Image Horse does the
              work inside the tab instead. A few features do need a server &mdash; this is exactly
              which ones, so you never have to guess.
            </p>
          </header>

          {/* Filters the table rather than dimming it: this is a lookup, not an
              argument about what is still there. */}
          <div className="runs__filter" role="group" aria-label="Filter operations by where they run">
            {FILTERS.map(({ key, label, Icon }) => {
              const n = key === "all" ? OPS.length : OPS.filter((o) => o.where === key).length;
              return (
                <button
                  key={key}
                  className={`runs__tile${where === key ? " is-on" : ""}`}
                  type="button"
                  aria-pressed={where === key}
                  onClick={() => setWhere(key)}
                >
                  <Icon className="runs__tile-icon" />
                  <span className="runs__tile-label">{label}</span>
                  <span className="runs__tile-count">
                    {n} {n === 1 ? "thing" : "things"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="runs__scroll">
            <table className="runs__table">
              <caption className="runs__caption">{caption}</caption>
              <thead>
                <tr>
                  <th scope="col">What you&rsquo;re doing</th>
                  <th scope="col">Where it happens</th>
                  <th scope="col">In plain terms</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o, i) => (
                  <tr key={i}>
                    <th scope="row">{o.op}</th>
                    <td>
                      <span className={`runs__tag runs__tag--${o.where}`}>
                        {o.where === "local" ? "Your computer" : "A server, if you opt in"}
                      </span>
                    </td>
                    <td className="runs__detail">{o.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="runs__note">
            One more, with no sign-in: <strong>Voice commands</strong> (Beta). Press Voice or
            Alt+M and your browser sends what you say to its maker &mdash; Google, Microsoft or
            Apple &mdash; to turn it into text. Never a photo, and nothing to us. Settings &rsaquo;
            Security turns it off.
          </p>

          <p className="runs__note">
            The whole editor is about <span className="fig">1&nbsp;MB</span> to download &mdash;
            smaller than most of the photos you&rsquo;ll open in it. After that, your computer does
            the work.
          </p>
        </section>

        {/* The one measurement on this page that is not on for everyone yet.
            ⚠️ The copy deliberately does NOT say "blur runs on your GPU" as a
            default. Since 09-22-2026 the whole-image blur DOES run on WebGPU,
            but only with the `gpu-blur` Beta switched on (lib/featureFlags.ts),
            and it falls back to the CPU on any failure. The section sells the
            measurement, which is real, and the cubes are the honest demo: they
            ARE drawn by WebGPU where the machine has it. */}
        <section className="gpu" id="gpu" aria-labelledby="gpu-title">
          <div className="gpu__text">
            <h2 id="gpu-title" className="section__title section__title--sm">
              And it&rsquo;s about to get 17× faster.
            </h2>
            <p className="lede">
              We ran the same blur on your graphics card and on your processor. The card won every
              time &mdash; <span className="fig">5.3×</span> on a small image,{" "}
              <span className="fig">17.6×</span> at full size, <span className="fig">53.8×</span>{" "}
              once the blur gets wide.
            </p>
            <p className="gpu__caveat">
              It&rsquo;s a Beta for now &mdash; switch on Blur on the graphics card in Settings
              &rsaquo; Beta and a whole-image blur runs there, falling back to your processor if
              anything goes wrong. When it&rsquo;s on for everyone, nothing about your workflow
              changes. It just finishes sooner.
            </p>
            <p className="gpu__hint">The letters are live. Hover to ripple them, drag to scatter, or press a key.</p>
          </div>

          <CubeLetters />
        </section>

        {/* ── Cream ── Between the two dark rows on purpose: GPU → blog was two
            dark slabs split by a hairline and read as one long block. This is
            also where the GPU row's "not switched on yet" leads. */}
        {BUILDING.length > 0 && (
          <section className="board board--cream building" id="building" aria-labelledby="building-title">
            <header className="board__head">
              <h2 id="building-title" className="board__title">
                Being built now.
              </h2>
              <p className="board__deck">
                Real work, already in the repo. The ones marked Beta are in the editor behind a flag
                &mdash; switch them on in Settings &rsaquo; Beta features.
              </p>
            </header>

            <ul className="soon-cards">
              {BUILDING.map((f) => (
                <li className="soon-card" key={f.name}>
                  {f.beta && (
                    <div className="soon-card__top">
                      <span className="building__badge">Beta</span>
                      <a className="soon-card__beta" href={`${EDITOR_URL}/?beta=${f.beta}`} {...external}>
                        try it &rarr;
                      </a>
                    </div>
                  )}
                  <h3 className="soon-card__name">{f.name}</h3>
                  {f.body && <p className="soon-card__body">{f.body}</p>}
                </li>
              ))}
            </ul>

            <p className="building__more">
              <Link to="/in-the-works">
                Everything that&rsquo;s coming, and how sure we are <span aria-hidden="true">&rarr;</span>
              </Link>
            </p>
          </section>
        )}

        {/* Text only, deliberately. The v2 design put each post's share card
            above it, which made the section the heaviest thing on the page and
            the one least about the editor. The same `.postcard` as /blog, so the
            two surfaces are the same object at two sizes. */}
        {POSTS.length > 0 && (
          <section className="notes" id="notes" aria-labelledby="blog-title">
            <header className="head-hang">
              <h2 id="blog-title" className="section__title section__title--sm">
                From the blog
              </h2>
              <p className="lede">
                The Trail Log says what shipped. These are the decisions that needed the argument
                written out.
              </p>
            </header>

            <ol className="postlist__list">
              {POSTS.slice(0, 3).map((post) => (
                <li className="postcard" key={post.slug}>
                  <div className="postcard__meta">
                    <time className="postcard__date" dateTime={post.published}>
                      {fmtPostDate(post.published)}
                    </time>
                    {post.version && <span className="postcard__version">{post.version}</span>}
                  </div>
                  <div className="postcard__body">
                    <h3 className="postcard__title">
                      <Link to={postPath(post)}>{post.headline}</Link>
                    </h3>
                    <p className="postcard__deck">{post.deck}</p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="notes__more">
              <Link to="/blog">
                All posts <span aria-hidden="true">&rarr;</span>
              </Link>
            </p>
          </section>
        )}

        {/* ── Cream ── The ask. */}
        <section className="board board--cream board--close">
          <div className="closing">
            <p className="closing__line">Open an image. That&rsquo;s the whole signup.</p>
            <p className="closing__sub">
              No account to make, nothing to install, nothing uploaded. If you decide you want your
              edits on another machine later, that&rsquo;s the moment to sign in &mdash; not before.
            </p>
          </div>
          <div className="closing__actions">
            <a className="cta cta--ink cta--lg" href={EDITOR_URL} {...external}>
              Open the editor &mdash; free
            </a>
            <a className="cta cta--ink-outline cta--lg" href={GITHUB_URL} {...external}>
              Read the source
            </a>
            <p className="closing__licence">MIT licensed · open source</p>
          </div>
        </section>
      </main>

      <Footer line="Your pictures, your computer. The cloud only when you ask." horse />
    </>
  );
}
