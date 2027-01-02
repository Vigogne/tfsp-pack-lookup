/* Generated version is injected by build_card_pack_lookup.py. */
const BUILD_ID = "4233f67bf3c5";
const CACHE_PREFIX = "tfsp-shell-";
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of ["./", "./index.html"]) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (response.ok) await cache.put(url, response);
      } catch (_) {
        // The page-level update checker and the normal network path still work.
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // The freshness manifest and the worker itself must always reach the network.
  if (url.pathname.endsWith("/version.json") || url.pathname.endsWith("/sw.js")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        const shell = await caches.match("./", { ignoreSearch: true })
          || await caches.match("./index.html", { ignoreSearch: true });
        return shell || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.endsWith(".csv")) {
    event.respondWith(fetch(request, { cache: "no-store" })
      .catch(async () => await caches.match(request, { ignoreSearch: true }) || Response.error()));
    return;
  }

  // Thumbnail URLs carry ?v=BUILD_ID, so a cached image can never mask a new
  // version. Only the currently viewed sheet is fetched and cached.
  if (url.pathname.includes("/card-thumbs/")) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        return Response.error();
      }
    })());
  }
});
