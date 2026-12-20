// EPW Kalite Kontrol Portalı — Hızlı & Güvenli Service Worker (Sys0 v5)
const CACHE_NAME = "epw-kalite-sys0-v5";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Dış servislere (Apps Script, Google Fonts, CDN) kesinlikle dokunma
  if (url.origin !== self.location.origin) return;

  // Sayfa açılışı: Önbellekte varsa en fazla 2.5 sn ağ bekle, yoksa anında önbellekten aç
  if (req.mode === "navigate") {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match("/index.html").then((cached) => {
          const networkPromise = fetch(req).then((resp) => {
            if (resp && resp.status === 200) {
              cache.put("/index.html", resp.clone()).catch(() => {});
            }
            return resp;
          });

          if (!cached) return networkPromise;

          return new Promise((resolve) => {
            let settled = false;
            const timer = setTimeout(() => {
              if (!settled) {
                settled = true;
                resolve(cached);
              }
            }, 2500);

            networkPromise
              .then((resp) => {
                clearTimeout(timer);
                if (!settled) {
                  settled = true;
                  resolve(resp);
                }
              })
              .catch(() => {
                clearTimeout(timer);
                if (!settled) {
                  settled = true;
                  resolve(cached);
                }
              });
          });
        })
      )
    );
    return;
  }

  // Statik dosyalar: Önbellekten anında ver, arka planda güncelle
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.status === 200) {
              cache.put(req, resp.clone()).catch(() => {});
            }
            return resp;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    )
  );
});
