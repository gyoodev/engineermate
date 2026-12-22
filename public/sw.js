// Only public, statically rendered calculator documents and immutable Next assets.
const version = "em-workbench-3";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches.open(version).then((cache) => cache.addAll(["/workbench","/mark.svg"])),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("em-workbench-") && name !== version)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("authorization")
  )
    return;
  const asset = url.pathname.startsWith("/_next/static/") || url.pathname === "/mark.svg";
  // The home screen always opens the live site. Keep personal pages out of Cache Storage.
  if (request.mode === "navigate" && url.pathname === "/" && !url.search) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(version);
      return (await cache.match("/workbench", { ignoreVary: true }))
        ? Response.redirect(new URL("/workbench", self.location.origin).href)
        : Response.error();
    }));
    return;
  }
  const page =
    request.mode === "navigate" && url.pathname === "/workbench" && !url.search;
  if (!asset && !page) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const saved = await cache.match(request, { ignoreVary: page });
      if (asset && saved) return saved;
      try {
        const response = await fetch(request);
        if (
          response.ok &&
          !response.redirected &&
          !/private|no-store/.test(response.headers.get("cache-control") || "")
        ) {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch {
        return saved || Response.error();
      }
    })(),
  );
});
