/* ==========================================================================
   Kids Fun Learning World — Service Worker (PWA)
   Cache version: bump CACHE_VERSION to invalidate stale assets after updates.
   Never caches private /parents/ pages or personal child settings.
   ========================================================================== */
const CACHE_VERSION = "kflw-v1.1.0";
const OFFLINE_URL = "/offline/";

const PRECACHE_ASSETS = [
    OFFLINE_URL,
    "/static/manifest.json",
    "/static/icons/icon-192.png",
    "/static/icons/icon-512.png",
    "/static/icons/apple-touch-icon.png",
    "/static/css/home.css",
    "/static/css/alphabet.css",
    "/static/css/numbers.css",
    "/static/css/animals.css",
    "/static/css/vegetables.css",
    "/static/css/arabic.css",
    "/static/css/rewards.css",
    "/static/css/quizzes.css",
    "/static/js/home.js",
    "/static/js/kflw_store.js",
    "/static/js/kflw_audio.js",
    "/static/js/alphabet.js",
    "/static/js/numbers.js",
    "/static/js/animals.js",
    "/static/js/vegetables.js",
    "/static/js/arabic.js",
    "/static/js/rewards.js",
    "/static/js/quizzes.js",
    "/static/sounds/effects/correct.wav",
    "/static/sounds/effects/incorrect.wav",
    "/static/sounds/effects/applause.wav",
    "/static/sounds/effects/celebration.wav",
    "/static/sounds/effects/sparkle.wav",
    "/static/sounds/effects/star.wav",
    "/static/sounds/effects/trophy.wav",
    "/static/sounds/effects/bg_music.wav",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(CACHE_VERSION)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_VERSION)
                        .map((oldKey) => caches.delete(oldKey))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Never cache private parent/admin routes or API mutations
    if (
        url.pathname.startsWith("/parents/") ||
        url.pathname.startsWith("/admin/") ||
        url.pathname.includes("/answer/") ||
        url.pathname.includes("/next/")
    ) {
        return;
    }

    // Cache-first for static assets (CSS, JS, icons, audio)
    if (url.pathname.startsWith("/static/")) {
        event.respondWith(
            caches.match(request).then((cached) => {
                if (cached) return cached;
                return fetch(request).then((response) => {
                    if (response && response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone));
                    }
                    return response;
                });
            })
        );
        return;
    }

    // Network-first for HTML pages so updates arrive immediately, with offline fallback
    if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
        event.respondWith(
            fetch(request)
                .then((response) => response)
                .catch(() => caches.match(OFFLINE_URL))
        );
    }
});
