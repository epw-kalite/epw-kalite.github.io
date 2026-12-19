// EPW Kalite Kontrol Portalı — Network-First Service Worker (Sys0)
// Yeni sürüm Cloudflare Pages'e yüklendiğinde operatörler link değiştirmeden güncel sürümü alır.
const CACHE_NAME = "epw-kalite-sys0-v1";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // API (Google Apps Script) ve POST isteklerini kesinlikle önbelleğe alma
  if (req.method !== "GET" || req.url.includes("script.google.com") || req.url.includes("googleusercontent.com")) {
    return;
  }

  // Network-First: Önce ağdan en güncel sürümü çek, internet yoksa önbellekten aç
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.status === 200 && resp.type === "basic") {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("/index.html")))
  );
});
