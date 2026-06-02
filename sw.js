/* mochi service worker — app-shell caching for offline + installable PWA.
   Bump CACHE when you change files so clients pick up updates. */
const CACHE = "mochi-v1";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/app.js",
  "./js/state.js",
  "./js/ai.js",
  "./js/ui.js",
  "./js/components.js",
  "./js/views/home.js",
  "./js/views/write.js",
  "./js/views/ideate.js",
  "./js/views/campaign.js",
  "./js/views/products.js",
  "./js/views/insights.js",
  "./js/views/library.js",
  "./js/views/profile.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);

  // Never cache API / cross-origin POSTs — always go to network.
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  // Fonts: cache-first (Google Fonts is cross-origin so handled above; this is local only)
  // App shell + same-origin assets: cache-first, fall back to network, then cache the result.
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
