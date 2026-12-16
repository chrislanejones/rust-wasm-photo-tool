import type { ReactNode } from "react";

/** The ruled band at the end of a page: one big line, one smaller one, and the
 *  buttons. Used by /blog, the posts and /about; styles in pages/Blog.css. */
export default function ClosingAsk({ line, sub, children }: { line: string; sub: string; children: ReactNode }) {
  return (
    <section className="ih-pad-2xl ca-band">
      <div className="ca-copy">
        <p className="ca-line">{line}</p>
        <p className="ca-sub">{sub}</p>
      </div>
      <div className="ca-actions">{children}</div>
    </section>
  );
}
