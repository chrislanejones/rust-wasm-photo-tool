import { APP_URL } from "./seo";

/** The editor. Its own hostname on the same registrable domain, so a share link
 *  and a sign-in cookie both read as Image Horse rather than as some build host. */
export const EDITOR_URL = APP_URL;

/** Web3Forms access key for the contact form. PUBLIC by design — it only lets
 *  a form deliver to the inbox it was created for, and it ships in the page
 *  either way. Empty means the form falls back to opening the reader's mail app
 *  (the pre-Web3Forms behavior). Set it on the Vercel marketing project as
 *  WEB3FORMS_KEY (no `VITE_` prefix: the dashboard will not store a `VITE_`
 *  Secret); vite.config.ts stamps it in at build time. The `typeof` guard is for
 *  the design-sync bundle, which esbuild builds without Vite's defines. */
export const WEB3FORMS_KEY: string =
  typeof __WEB3FORMS_KEY__ === "string" ? __WEB3FORMS_KEY__ : "";

export const GITHUB_URL = "https://github.com/chrislanejones/rust-wasm-photo-tool";
export const CODEBERG_URL = "https://codeberg.org/chrislanejones/rust-wasm-photo-tool";

/** A file in the repository, on GitHub's default branch.
 *
 *  Posts cite the decision records and findings they are drawn from, and a
 *  hand-written absolute URL per citation is how those rot silently after a
 *  rename. Built from GITHUB_URL so the org and repo are written once.
 *
 *  `blob/master` and not a tag: the point of the link is to show the reader what
 *  the document says now, including the corrections it picked up afterwards —
 *  several of which the posts are about. */
export const repoFile = (path: string) => `${GITHUB_URL}/blob/master/${path}`;

/** Props for an off-site link. `noopener` is not optional — without it the
 *  opened page gets a handle on ours through window.opener. */
export const external = { target: "_blank", rel: "noopener noreferrer" } as const;
