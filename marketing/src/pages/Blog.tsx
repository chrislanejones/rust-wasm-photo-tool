import { POSTS, fmtPostDate, postPath, type Post } from "../data/posts";
import ClosingAsk from "../components/ClosingAsk";
import { blog } from "../i18n/en-US/blog";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import { HTML_LANG, locale } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { formatDate, words } from "../i18n/words";

/* /blog — every post, newest first.
 *
 * The newest one gets the tabbed box; the rest are ruled rows on the Trail
 * Log's grid (date, headline, tags), because /trail-log and /blog answer the
 * same question in two registers and should scan the same way. Each whole row
 * is the link: no separate "Read more" giving one destination two targets.
 *
 * The posts are written in English and stay in it, marked as English.
 */

function PostTags({ post }: { post: Post }) {
  return (
    <>
      {post.version && <span className="bl-ver">{post.version}</span>}
      <span className="bl-pill">{post.tag}</span>
    </>
  );
}

/** The day in the reader's words; the posts' own form in US English. */
const day = (iso: string) =>
  locale() === "en-US"
    ? fmtPostDate(iso)
    : formatDate(iso, { day: "numeric", month: "long", year: "numeric" });

export default function Blog() {
  const t = words(blog);
  // On a Spanish or French page each post is English text inside it.
  const here = HTML_LANG[locale()];
  const inEnglish = here === "es" || here === "fr" ? "en" : undefined;
  const own = inEnglish && here;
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
            {t("eyebrow", { count: POSTS.length })}
          </p>
          <h1 className="ih-h1 bl-h1">{t("heading")}</h1>
        </div>
        <p className="bl-lede">
          <Rich text={t("lede")} tags={{ a: (s) => <Link to="/trail-log">{s}</Link> }} />
        </p>
      </header>

      <section className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <Link to={postPath(latest)} className="bl-lead" lang={inEnglish}>
          <span className="ih-tab" lang={own}>
            {t("latest")}
          </span>
          <span className="bl-lead__head">
            <span className="bl-meta">
              {/* ISO in the attribute, prose in the text: one date, two forms. */}
              <time dateTime={latest.published} lang={own}>
                {day(latest.published)}
              </time>
              <PostTags post={latest} />
            </span>
            <h2 className="bl-lead__title">{latest.headline}</h2>
          </span>
          <span className="bl-lead__side">
            <span className="bl-lead__deck">{latest.deck}</span>
            <span className="bl-lead__go" lang={own}>
              {t("read")}
            </span>
          </span>
        </Link>
      </section>

      {rest.length > 0 && (
        <section
          className="ih-pad-b2xl"
          aria-label={t("earlier")}
          style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}
        >
          <ol className="bl-list">
            {rest.map((post) => (
              <li key={post.slug}>
                <Link to={postPath(post)} className="bl-row" lang={inEnglish}>
                  <time dateTime={post.published} lang={own}>
                    {day(post.published)}
                  </time>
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
        line={t("closing.line")}
        sub={t("closing.sub")}
      >
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
        <Link to="/architecture" className="cta cta--ink-outline cta--lg">
          {t("closing.architecture")}
        </Link>
      </ClosingAsk>
    </>
  );
}
