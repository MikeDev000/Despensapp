const CACHE_VERSION = "mi-despensa-v2";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;

const PRECACHE_URLS = [
  "/offline",
  "/login",
  "/manifest.webmanifest",
  "/icono.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: "reload" }).then((response) => {
            if (response.ok && !response.redirected) {
              return cache.put(url, response);
            }
          }),
        ),
      ),
    ),
  );
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([STATIC_CACHE, PAGES_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !validCaches.has(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "CLEAR_PAGES_CACHE") {
    event.waitUntil(caches.delete(PAGES_CACHE));
  }
});

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/icono.svg"
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  if (request.headers.has("Next-Action")) {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (
    url.pathname.startsWith("/_next/data/") ||
    url.pathname.startsWith("/api/auth/")
  ) {
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) {
          return cached;
        }
        return fetch(request).then((response) => {
          if (response.ok && !response.redirected) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Solo cachea HTML autenticado válido (nunca redirects hacia /login)
          if (
            response.ok &&
            !response.redirected &&
            (url.pathname === "/alacena" || url.pathname === "/lista")
          ) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => {
              cache.put(request, copy);
              cache.put(url.pathname, response.clone());
            });
          }
          return response;
        })
        .catch(async () => {
          const exact = await caches.match(request);
          if (exact) return exact;

          if (url.pathname === "/alacena" || url.pathname === "/lista") {
            const base = await caches.match(url.pathname);
            if (base) return base;
          }

          if (url.pathname === "/login") {
            const cachedLogin = await caches.match("/login");
            if (cachedLogin) return cachedLogin;
          }

          const offlinePage = await caches.match("/offline");
          if (offlinePage) return offlinePage;

          return new Response("Sin conexión", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }),
    );
  }
});
