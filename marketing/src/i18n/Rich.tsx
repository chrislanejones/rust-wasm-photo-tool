// A translated sentence with markup in it: `<Rich text={t("…")} tags={{ a: (s) => <Link …>{s}</Link> }} />`.
// Whole sentences are translated, never the pieces: word order differs.
import { Fragment, type ReactNode } from "react";
import { splitTags } from "../../../shared/i18n/t";

export default function Rich({ text, tags }: { text: string; tags: Record<string, (inner: string) => ReactNode> }) {
  return splitTags(text).map((part, i) => (
    <Fragment key={i}>{part.tag === null ? part.text : (tags[part.tag]?.(part.text) ?? part.text)}</Fragment>
  ));
}
