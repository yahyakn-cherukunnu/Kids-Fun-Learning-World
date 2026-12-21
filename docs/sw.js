/* ==========================================================================
   Kids Fun Learning World — Service Worker (GitHub Pages Subpath Compatible)
   Works cleanly under https://yahyakn-cherukunnu.github.io/Kids-Fun-Learning-World/
   ========================================================================== */
const CACHE_VERSION = "kflw-pages-v1.0.1";
const OFFLINE_URL = "./offline.html";

const PRECACHE_ASSETS = [
    "./",
    "./index.html",
    "./parents.html",
    "./alphabet.html",
    "./numbers.html",
    "./animals.html",
    "./vegetables.html",
    "./arabic.html",
    "./rewards.html",
    "./quizzes.html",
    "./offline.html",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/apple-touch-icon.png",
    "./css/home.css",
    "./css/parents.css",
    "./css/alphabet.css",
    "./css/numbers.css",
    "./css/animals.css",
    "./css/vegetables.css",
    "./css/arabic.css",
    "./css/rewards.css",
    "./css/quizzes.css",
    "./js/kflw_data.js",
    "./js/kflw_store.js",
    "./js/kflw_audio.js",
    "./js/home.js",
    "./js/parents.js",
    "./js/alphabet.js",
    "./js/numbers.js",
    "./js/animals.js",
    "./js/vegetables.js",
    "./js/arabic.js",
    "./js/rewards.js",
    "./js/quizzes.js",
    "./sounds/effects/correct.wav",
    "./sounds/effects/incorrect.wav",
    "./sounds/effects/applause.wav",
    "./sounds/effects/celebration.wav",
    "./sounds/effects/sparkle.wav",
    "./sounds/effects/star.wav",
    "./sounds/effects/trophy.wav",
    "./sounds/effects/bg_music.wav",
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

    // Network-first for HTML navigations so updates arrive immediately, with cache/offline fallback
    if (request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html")) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone));
                    }
                    return response;
                })
                .catch(() => caches.match(request).then((hit) => hit || caches.match(OFFLINE_URL)))
        );
        return;
    }

    // Cache-first for static assets (CSS, JS, icons, WAV/OGG audio)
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
});
