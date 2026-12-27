// ClearRecord NG — Scoped Offline Shell Service Worker (PWA v2)
const CACHE_NAME = "clearrecord-ng-shell-v2";

const BYPASS_PREFIXES = ["/admin", "/dashboard", "/auth", "/api"];

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  // Never intercept cross-origin APIs (Supabase Auth/DB/Storage) or privileged routes
  if (url.origin !== self.location.origin) return;
  if (BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
