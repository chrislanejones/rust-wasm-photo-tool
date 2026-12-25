/* The loading bar the file viewers lay over their stage while a file opens:
 * the word "Loading", a bar that runs, and what is being read.
 *
 * Used by OraViewer (/openraster, /psd-viewer and the other format pages),
 * IhorseViewer (/ihorse) and the .ora panel on the home page. The viewers
 * start in the loading state where they open their sample on mount, so the
 * prerendered HTML already shows it and the page itself paints at once.
 *
 * It fades in after a short delay (site.css, .vl), so a file that opens
 * quickly never flashes it. With `fillFrom`, for a sample's intro
 * (lib/useSampleIntro.ts), it shows at once and the bar fills once over the
 * intro's 3 seconds, timed from `fillFrom` (a `performance.now()`), instead of
 * running. With reduced motion the bar holds
 * still.
 */
import { useState } from "react";

export default function ViewerLoading({
  word,
  detail,
  tone = "dark",
  fillFrom = null,
}: {
  /** "Loading", in the page's language: each page has its own dictionary. */
  word: string;
  detail?: string | null;
  tone?: "dark" | "light";
  fillFrom?: number | null;
}) {
  // How far into the fill this loader starts, read once: a loader that mounts
  // mid-intro picks the bar up where it was.
  const [into] = useState(() => (fillFrom == null ? 0 : Math.max(0, performance.now() - fillFrom)));
  const fill = fillFrom != null;
  return (
    <div className={`vl vl--${tone}${fill ? " vl--fill" : ""}`} role="status" aria-live="polite">
      <p className="vl__word">{word}</p>
      <span className="vl__bar" aria-hidden="true">
        <span style={fill ? { animationDelay: `${-into}ms` } : undefined} />
      </span>
      {detail && <p className="vl__detail">{detail}</p>}
    </div>
  );
}
