// The site header: logo, the Tools and Learn panels, Pricing, Contact and the
// Open editor button, and Search when given onOpenSearch. Below 900px the
// links fold into a phone sheet.
//
// It reads the route to light the current link, so the preview sees whatever
// path the MemoryRouter provider is on.
import "./preview.css";
import { SiteHeader as SiteHeaderCmp } from "photo-horse-marketing";

export function Default() {
  return (
    <div className="board--cream ih-site">
      <SiteHeaderCmp onOpenSearch={() => {}} />
    </div>
  );
}
