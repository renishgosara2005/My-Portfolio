/* Offline Service Worker with versioned cache */
const CACHE = "gr-dwg-v2.0";
const PRECACHE = [
  "./",
  "./index.html",
  "./cv.html",
  "./404.html",
  "./manifest.webmanifest",
  "./assets/css/tokens.css",
  "./assets/css/themes.css",
  "./assets/css/base.css",
  "./assets/css/layout.css",
  "./assets/css/components.css",
  "./assets/css/print.css",
  "./assets/js/data.js",
  "./assets/js/core.js",
  "./assets/js/theme.js",
  "./assets/js/nav.js",
  "./assets/js/hero.js",
  "./assets/js/skills.js",
  "./assets/js/covers.js",
  "./assets/js/drawer.js",
  "./assets/js/contact.js",
  "./assets/js/palette.js",
  "./assets/js/ask.js",
  "./assets/js/terminal.js",
  "./assets/js/constellation.js",
  "./assets/js/vitals.js",
  "./assets/img/portrait-440.jpg",
  "./assets/icons/sprite.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fresh = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});
