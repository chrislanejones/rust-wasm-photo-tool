import { Link } from "react-router";
import { POSTS, fmtPostDate, postPath, type Post } from "../data/posts";
import { EDITOR_URL } from "../config";
import ClosingAsk from "../components/ClosingAsk";

/* /blog — every post, newest first.
 *
 * The newest one gets the tabbed box; the rest are ruled rows on the Trail
 * Log's grid (date, headline, tags), because /trail-log and /blog answer the
 * same question in two registers and should scan the same way. Each whole row
 * is the link: no separate "Read more" giving one destination two targets.
 */

function PostTags({ post }: { post: Post }) {
  return (
    <>
      {post.version && <span className="bl-ver">{post.version}</span>}
      <span className="bl-pill">{post.tag}</span>
    </>
  );
}

export default function Blog() {
  const [latest, ...rest] = POSTS;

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
          <p className="bl-eyebrow">
            Blog &middot; {POSTS.length} {POSTS.length === 1 ? "post" : "posts"}
          </p>
          <h1 className="ih-h1 bl-h1">The changelog says what. This says why.</h1>
        </div>
        <p className="bl-lede">
          Notes on how this thing is built. Each post takes one decision, says what it cost, and shows
          the measurements behind it. The line-by-line version is on the{" "}
          <Link to="/trail-log">Trail Log</Link> &mdash; this is the part that needed more than a line.
        </p>
      </header>

      <section className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <Link to={postPath(latest)} className="bl-lead">
          <span className="ih-tab">Latest</span>
          <span className="bl-lead__head">
            <span className="bl-meta">
              {/* ISO in the attribute, prose in the text: one date, two forms. */}
              <time dateTime={latest.published}>{fmtPostDate(latest.published)}</time>
              <PostTags post={latest} />
            </span>
            <h2 className="bl-lead__title">{latest.headline}</h2>
          </span>
          <span className="bl-lead__side">
            <span className="bl-lead__deck">{latest.deck}</span>
            <span className="bl-lead__go">Read the post &rarr;</span>
          </span>
        </Link>
      </section>

      {rest.length > 0 && (
        <section
          className="ih-pad-b2xl"
          aria-label="Earlier posts"
          style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}
        >
          <ol className="bl-list">
            {rest.map((post) => (
              <li key={post.slug}>
                <Link to={postPath(post)} className="bl-row">
                  <time dateTime={post.published}>{fmtPostDate(post.published)}</time>
                  <h2>{post.headline}</h2>
                  <span className="bl-meta">
                    <PostTags post={post} />
                  </span>
                  <p>{post.deck}</p>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ClosingAsk
        line="Everything described here runs in your own tab."
        sub="There is no account to make and nothing is uploaded — open an image and the engine is already on your machine."
      >
        <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
          Open the editor
        </a>
        <Link to="/architecture" className="cta cta--ink-outline cta--lg">
          See how it fits together
        </Link>
      </ClosingAsk>
    </>
  );
}
