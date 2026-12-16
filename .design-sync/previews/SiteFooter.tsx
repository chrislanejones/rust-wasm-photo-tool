// The site footer: the closing line, the horse, then Tools, File formats,
// Learn and Image Horse columns over the copyright row. Same on every page.
import "./preview.css";
import { SiteFooter as SiteFooterCmp } from "photo-horse-marketing";

export function Default() {
  return (
    <div className="board--cream ih-site">
      <SiteFooterCmp />
    </div>
  );
}
