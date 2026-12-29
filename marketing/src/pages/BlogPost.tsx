import { useEffect, useRef, type RefObject } from "react";
import { useParams } from "react-router";
import NotFound from "./NotFound";
import ClosingAsk from "../components/ClosingAsk";
import { POSTS, localPost, postDay, postFor, postLang, postPath, tagName, type Post } from "../data/posts";
import { POST_BODIES, POST_TOPPERS } from "../posts/registry";
import { AUTHOR } from "../seo";
import { post as postCopy } from "../i18n/en-US/post";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import { locale } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";
import British from "../posts/British";
import { postBody } from "../posts/translations";

/* /blog/:slug — the article shell.
 *
 * The shell owns everything around the writing: the opening (way back, byline,
 * headline, deck), the "In this post" index, what to read next and the closing
 * ask. The post (src/posts/<slug>.tsx) owns the words, its figures and the
 * narration box. That split keeps a post file to prose and figures.
 *
 * In Spanish and French the body is that language's own file (posts/es, posts/fr)
 * and the headline and index come from i18n/<language>/posts.ts. British pages
 * show the American body respelled (posts/British.tsx).
 *
 * The prose classes the bodies use (.post__sourcenote, .post__callout, .spec,
 * the scenes…) were drawn for the old dark site. BlogPost.css restyles them
 * for the cream page inside `.po-body`; the 3D scenes keep their dark screen.
 */

const READ_NEXT = 3;

/** The newer and the older neighbour, topped up with the newest other posts,
 *  shown newest first. */
function readNext(post: Post): Post[] {
  const at = POSTS.findIndex((p) => p.slug === post.slug);
  const picks = new Set([POSTS[at - 1], POSTS[at + 1]].filter(Boolean));
  for (const p of POSTS) {
    if (picks.size >= READ_NEXT) break;
    if (p.slug !== post.slug) picks.add(p);
  }
  return POSTS.filter((p) => picks.has(p)).map(localPost);
}

/** Dev only: the index in data/posts.ts has to name the body's headings. */
function useSectionsCheck(post: Post | undefined, article: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!import.meta.env.DEV || !post || !article.current) return;
    const found = [...article.current.querySelectorAll(":scope > h2")].map((h) => `${h.id}|${h.textContent}`);
    const listed = post.sections.map((s) => `${s.id}|${s.title}`);
    if (found.join("\n") !== listed.join("\n")) {
      console.error(
        `BlogPost: sections for "${post.slug}" in data/posts.ts do not match the <h2>s in its body.`,
        { inBody: found, inData: listed },
      );
    }
  }, [post, article]);
}

const Dot = () => <span aria-hidden="true">&middot;</span>;

export default function BlogPost() {
  const { slug = "" } = useParams();
  const source = postFor(slug);
  const post = source && localPost(source);
  const article = useRef<HTMLElement>(null);
  useSectionsCheck(post, article);

  // An unknown slug is a 404, not a blank article. Rendering NotFound rather
  // than redirecting keeps the wrong URL in the address bar, and `useHead`
  // drops the canonical for the same path.
  if (!post) return <NotFound />;

  const t = words(postCopy);
  const Body = postBody(locale(), post.slug) ?? POST_BODIES[post.slug];
  const Topper = POST_TOPPERS[post.slug];

  return (
    <>
      <header className="ih-opening po-open">
        <div className="po-open__text">
          <p className="po-byline">
            {/* A real link up to the index, not a history "back": this page is
                reachable from a search result, with nothing behind it. */}
            <Link to="/blog">{words(site)("nav.blog.title")}</Link>
            <Dot />
            <span>{tagName(post.tag)}</span>
            <Dot />
            <time dateTime={post.published}>{postDay(post.published)}</time>
            <Dot />
            <span>{AUTHOR.name}</span>
            {post.version && (
              <>
                <Dot />
                <span className="po-byline__ver">{post.version}</span>
              </>
            )}
            {post.updated && (
              <>
                <Dot />
                <span>
                  <Rich
                    text={t("updated", { date: postDay(post.updated) })}
                    tags={{ time: (s) => <time dateTime={post.updated}>{s}</time> }}
                  />
                </span>
              </>
            )}
          </p>
          <h1 className="ih-h1 po-h1">{post.headline}</h1>
          <p className="po-deck">{post.deck}</p>
        </div>
        {Topper && (
          /* The post's own header scene, as a dark screen beside the headline.
             Decoration: it fades in after load and says nothing a reader
             needs. `.post-head__scene` is what gen-og-images.mjs looks for. */
          <div className="po-screen" aria-hidden="true">
            <div className="post-head__scene">
              <Topper />
            </div>
          </div>
        )}
      </header>

      <div className="ih-pad-2xl po-main">
        {post.sections.length > 0 && (
          <nav className="po-idx" aria-label={t("index")}>
            <p className="ih-tab">{t("index")}</p>
            {post.sections.map((s, i) => (
              <a key={s.id} href={`#${s.id}`}>
                <em>{String(i + 1).padStart(2, "0")}</em>
                <span>{s.title}</span>
              </a>
            ))}
          </nav>
        )}
        <article className="po-body" ref={article}>
          {locale() === "en-GB" ? <British key={post.slug} body={Body} /> : <Body />}
        </article>
      </div>

      <section className="ih-pad-2xl po-next-band" aria-labelledby="po-next">
        <h2 id="po-next" className="po-next-title">
          {t("next")}
        </h2>
        <div className="po-next-row">
          {readNext(post).map((p) => (
            <Link key={p.slug} to={postPath(p)} className="po-next" lang={postLang(p)}>
              <span className="ih-tab">
                {tagName(p.tag)} &middot; {postDay(p.published)}
              </span>
              <strong>{p.headline}</strong>
              <span>{p.deck}</span>
            </Link>
          ))}
        </div>
      </section>

      <ClosingAsk line={t("closing.line")} sub={t("closing.sub")}>
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
      </ClosingAsk>
    </>
  );
}
