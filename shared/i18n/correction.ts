// A correction to a translation, as a link to the website's Contact page: the
// page or panel, the line's name and what it says now, ready for the reader to
// add what it should say. The editor and the website write it; Contact reads it.
//
// After the `#`, so it stays in the browser: no server gets it with the address.
// Contact takes it out of the address once it is in the form, and analytics
// drops the `#` part, so nothing about it is sent until the person presses Send.

export interface Correction {
  /** The page or panel: "/es/faq", "Settings › General". */
  page: string;
  /** The line's name, as in docs/i18n/review-*.md: "editor/settings/settings.title". */
  line?: string;
  /** What it says now. */
  text?: string;
}

const MARK = "#correction&";
/** A paragraph is plenty; a whole page would make a link too long to open. */
const MAX = 600;

export function correctionHash({ page, line, text }: Correction): string {
  const fields = new URLSearchParams({ page });
  if (line) fields.set("line", line);
  if (text) fields.set("text", text.slice(0, MAX));
  return MARK + fields;
}

export function readCorrection(hash: string): Correction | null {
  if (!hash.startsWith(MARK)) return null;
  const fields = new URLSearchParams(hash.slice(MARK.length));
  const get = (name: string) => fields.get(name)?.slice(0, MAX) ?? "";
  return { page: get("page"), line: get("line"), text: get("text") };
}
