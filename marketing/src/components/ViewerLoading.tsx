/* The loading bar the file viewers lay over their stage while a file opens:
 * the word "Loading", a bar that runs, and what is being read.
 *
 * Used by OraViewer (/openraster, /psd-viewer and the other format pages),
 * IhorseViewer (/ihorse) and the .ora panel on the home page. The viewers
 * start in the loading state where they open their sample on mount, so the
 * prerendered HTML already shows it and the page itself paints at once.
 *
 * It fades in after a short delay (site.css, .vl), so a file that opens
 * quickly never flashes it. With reduced motion the bar holds still.
 */
export default function ViewerLoading({
  detail,
  tone = "dark",
}: {
  detail?: string | null;
  tone?: "dark" | "light";
}) {
  return (
    <div className={`vl vl--${tone}`} role="status" aria-live="polite">
      <p className="vl__word">Loading</p>
      <span className="vl__bar" aria-hidden="true">
        <span />
      </span>
      {detail && <p className="vl__detail">{detail}</p>}
    </div>
  );
}
