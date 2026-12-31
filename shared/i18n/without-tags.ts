/** A message without its <tags>, the words alone, to compare or list and never
 *  to render. Again until none is left: taking `<b>` out of `<<b>i>` makes one. */
export function withoutTags(message: string): string {
  let text = message;
  for (let before = ""; before !== text; ) {
    before = text;
    text = before.replace(/<\/?\w+>/g, "");
  }
  return text;
}
