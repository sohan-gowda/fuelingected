const CACHE_NAME = "jeevanbandh-ai-v4";
const APP_SHELL = [
    "./",
    "./index.html",
    "./style.css",
    "./pwa.css",
    "./patients.js",
    "./engine.js",
    "./script.js",
    "./healthcare-alerts.css",
    "./healthcare-alerts.js",
    "./healthcare-chatbot.css",
    "./healthcare-chatbot.js",
    "./auth-system.css",
    "./auth-system.js",
    "./firebase-config.js",
    "./firebase-cloud-sync.js",
    "./cloud-pwa.js",
    "./manifest.json",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/splash/splash-1280x720.svg",
    "./doctor/index.html",
    "./doctor/style.css",
    "./doctor/script.js",
    "./patient/index.html",
    "./patient/style.css",
    "./patient/script.js"
];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
    );
    self.clients.claim();
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET") return;
    if (new URL(request.url).origin !== location.origin) return;

    event.respondWith(
        caches.match(request).then(cached => {
            const network = fetch(request).then(response => {
                if (!response || response.status !== 200) return response;
                const copy = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
                return response;
            }).catch(() => {
                if (cached) return cached;
                if (request.mode === "navigate") return caches.match("./index.html");
                return caches.match("./index.html");
            });
            return cached || network;
        })
    );
});
