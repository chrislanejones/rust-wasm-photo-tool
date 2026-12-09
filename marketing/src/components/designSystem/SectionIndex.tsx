import { useEffect, useState } from "react";
import type { Section, SectionGroup } from "../../data/designSystem";

/* The /design-system section index, grouped (Foundations, Components, …).
 *
 * Wide and tall enough (design-system.css), it is a sidebar beside the
 * sections and sticks below the floating site nav, with its own bounded
 * scroll, so it never becomes a second header across a short window. Narrower,
 * it is a closed disclosure above the sections; a link picked there closes it.
 *
 * The section in view is marked aria-current="location", read with an
 * IntersectionObserver. The hash is never written while scrolling: only a
 * click on a link changes it, as any link does. */

const WIDE = "(min-width: 1100px)";

export function SectionIndex({ sections, groups, active }: {
  sections: readonly Section[]; groups: readonly SectionGroup[]; active: boolean;
}) {
  // Open in the prerendered HTML, so the links are there without script.
  const [open, setOpen] = useState(true);
  const [wide, setWide] = useState(true);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const sync = () => {
      setWide(mq.matches);
      setOpen(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!active) return;
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    // The observer only says WHEN a section crosses the band; which one is
    // current is read from the layout then: the last section whose top has
    // risen past the band's lower edge. (The first intersecting one would lag:
    // the previous section's tail is still in the band when the next starts.)
    const io = new IntersectionObserver(
      () => {
        const line = window.innerHeight * 0.45;
        let pick: string | null = null;
        for (const el of els) if (el.getBoundingClientRect().top < line) pick = el.id;
        setCurrent(pick);
      },
      // The band a reader is looking at: below the floating nav, above the
      // lower half of the window.
      { rootMargin: "-120px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [active, sections]);

  const title = (id: string) => sections.find((s) => s.id === id)?.title ?? id;
  return (
    <nav aria-label="On this page" className="ds-index">
      <details
        className="ds-index__disc"
        open={open}
        onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="ds-index__summary">On this page · {sections.length} sections</summary>
        {groups.map((g) => {
          const gid = `ds-idx-${g.label.replace(/\W+/g, "-").toLowerCase()}-${sections[0]?.id ?? ""}`;
          return (
            <div key={g.label} className="ds-index__group">
              <p className="ds-index__label" id={gid}>{g.label}</p>
              <ul aria-labelledby={gid}>
                {g.ids.map((id) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      aria-current={current === id ? "location" : undefined}
                      onClick={() => { if (!wide) setOpen(false); }}
                    >
                      {title(id)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </details>
    </nav>
  );
}
