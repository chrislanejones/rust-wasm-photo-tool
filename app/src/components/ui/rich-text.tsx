import { Fragment, type ReactNode } from "react";
import { splitTags } from "../../../../shared/i18n/t";

/** A translated sentence with markup inside it: `<b>…</b>` in the message is
 *  drawn by `tags.b`. The whole sentence is one message, so a translator can
 *  move the bold word. A tag with no renderer shows as its plain text. */
export function RichText({ text, tags }: { text: string; tags: Record<string, (content: string) => ReactNode> }) {
  return splitTags(text).map((part, i) => (
    <Fragment key={i}>{part.tag && tags[part.tag] ? tags[part.tag]!(part.text) : part.text}</Fragment>
  ));
}
