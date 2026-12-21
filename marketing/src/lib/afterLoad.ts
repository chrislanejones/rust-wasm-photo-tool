/** Run `fn` once the page has finished loading and the browser has a quiet
 *  moment, so a big download (the viewers' samples are 9 to 16 MB) never
 *  competes with the page's own files or delays its first paint. Returns a
 *  function that cancels it, for an effect's cleanup. */
export function afterPageLoad(fn: () => void): () => void {
  let cancelled = false;
  let idle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    if (!cancelled) fn();
  };
  const go = () => {
    if (cancelled) return;
    // Safari shipped requestIdleCallback late; a short timeout stands in for it.
    if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(run, { timeout: 2000 });
    else timer = setTimeout(run, 200);
  };
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", go);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    if (timer !== undefined) clearTimeout(timer);
  };
}
