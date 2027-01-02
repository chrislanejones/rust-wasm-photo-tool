// Part of Image Horse's service worker (imported by sw.js; ADR-130).
//
// A new build waits until its page sends IH_SWITCH, and takes over only when
// that page is the one tab of this site. The worker counts, not the page: it is
// the only one that sees every tab. IH_TABS asks without switching.
self.addEventListener("message", (event) => {
  const type = event.data && event.data.type;
  // Which build this is (sw-build.js). The server may already have a later one.
  if (type === "IH_BUILD") event.ports[0].postMessage({ buildHash: self.IH_BUILD_HASH });
  if (type !== "IH_TABS" && type !== "IH_SWITCH") return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const alone = windows.filter((c) => c.frameType !== "nested").length <= 1;
      event.ports[0].postMessage({ alone });
      if (alone && type === "IH_SWITCH") await self.skipWaiting();
    })(),
  );
});
