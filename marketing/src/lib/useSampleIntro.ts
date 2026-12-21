import { useCallback, useEffect, useState, type RefObject } from "react";

/** How long a viewer's sample shows its loader once the viewer is on screen. */
export const SAMPLE_INTRO_MS = 3000;

/** The sample's loader plays for SAMPLE_INTRO_MS from the moment `ref` comes
 *  into view, however fast the sample itself arrived: whoever scrolls to a
 *  viewer sees it load, the bar filling once, and never a long wait.
 *
 *  `playing` is true from the first paint until then; `seenAt` is when the
 *  viewer came on screen and the count started (the bar's fill is timed from
 *  it, so a loader that remounts mid-intro carries on rather than starting
 *  over). `skip()` ends it at once, for a file the visitor opens themselves. */
export function useSampleIntro(ref: RefObject<HTMLElement | null>, enabled = true) {
  const [seenAt, setSeenAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(enabled);

  useEffect(() => {
    if (!playing) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      setSeenAt(performance.now());
      timer = setTimeout(() => setPlaying(false), SAMPLE_INTRO_MS);
    };
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      start();
      return () => clearTimeout(timer);
    }
    // "On screen" is its top a quarter of the way up the window, so a viewer
    // that only peeks in at the bottom doesn't spend its intro out of sight.
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        start();
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [playing, ref]);

  const skip = useCallback(() => setPlaying(false), []);
  return { playing, seenAt, skip };
}
