/* What the posts share besides the scenes: links out, a numbered caption and a
 * screenshot. The translated posts (es/, fr/) are written with these. */

import type { ReactNode } from "react";
import { external, repoFile } from "../config";

/** A file in the repository, on GitHub. */
export const Repo = ({ path, className, children }: { path: string; className?: string; children: ReactNode }) => (
  <a className={className} href={repoFile(path)} {...external}>
    {children}
  </a>
);

/** Another site. */
export const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} {...external}>
    {children}
  </a>
);

/** A figure and its numbered caption. The label is "FIG 1" in every language:
 *  the text points at it. */
export const Figure = ({ n, art, children }: { n: number; art: ReactNode; children: ReactNode }) => (
  <figure className="post__figure">
    {art}
    <figcaption className="post__caption post__caption--numbered">
      <span className="post__fignum">FIG {n}</span>
      <span>{children}</span>
    </figcaption>
  </figure>
);

/** The links at the foot of a post, with a dot between them. */
export const Sources = ({ label, children }: { label: string; children: ReactNode[] }) => (
  <p className="post__sources">
    {label}{" "}
    {children.map((child, i) => (
      <span key={i}>
        {i > 0 && " · "}
        {child}
      </span>
    ))}
  </p>
);

export function Shot({
  src,
  width,
  height,
  alt,
  maxWidth,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  maxWidth?: number;
}) {
  return (
    <img
      src={src}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{
        display: "block",
        width: "100%",
        maxWidth,
        height: "auto",
        marginInline: "auto",
        border: "1px solid var(--color-rule)",
        borderRadius: "var(--radius-sm)",
      }}
    />
  );
}
