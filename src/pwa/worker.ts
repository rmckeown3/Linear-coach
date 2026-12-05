/** Bump this when phones should drop the previous cache even if asset names match. */
export const CACHE_GENERATION = "2";

export function renderServiceWorker(urls: string[], version: string): string {
  return `const CACHE = "linear-coach-v${CACHE_GENERATION}-${version}";
const ASSETS = ${JSON.stringify(urls)};
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && url.pathname.startsWith("/Linear-coach/")) cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        const fallback = await cache.match("/Linear-coach/index.html");
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
`;
}
