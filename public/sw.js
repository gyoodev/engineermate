// Only public, statically rendered calculator documents and immutable Next assets.
const version = "em-workbench-2";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches.open(version).then((cache) => cache.addAll(["/workbench","/mark.svg","/manifest.webmanifest"])),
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
  const asset = url.pathname.startsWith("/_next/static/") ||
    ["/mark.svg","/manifest.webmanifest"].includes(url.pathname);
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
