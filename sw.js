// FS terrain IR — service worker : l'app entière reste dans l'iPad et s'ouvre sans Internet.
// Changer VERSION à chaque mise à jour : l'app la télécharge au prochain passage en ligne.
const VERSION = "fs-ir-v18";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./mask-512.png",
  "./montserrat-latin-500-normal.woff2",
  "./montserrat-latin-700-normal.woff2",
  "./montserrat-latin-800-normal.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Les échanges avec GitHub (fiches, envois) ne passent jamais par le cache.
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Cache d'abord (ouverture instantanée, même en mode avion), puis mise à jour en arrière-plan.
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      const net = fetch(e.request)
        .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => null);
      return hit || (await net) || cache.match("./index.html");
    })
  );
});
