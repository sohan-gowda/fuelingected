const CACHE_NAME = "fuelinjector-ai-v5";
const APP_SHELL = [
    "./",
    "./index.html",
    "./manifest.json",
    "./service-worker.js",
    "./favicon.png",
    "./ui/main.css",
    "./ui/animations.css",
    "./ui/chat.css",
    "./ui/contextual-os.css",
    "./core/config.js",
    "./core/memory-system.js",
    "./core/telemetry-intelligence.js",
    "./core/fault-cognition.js",
    "./core/agentic-cognition.js",
    "./core/automotive-search.js",
    "./core/ai-engine.js",
    "./core/ui-controller.js",
    "./core/notification-system.js",
    "./core/voice-engine.js",
    "./core/vehicle-visualization.js",
    "./core/omega-ecosystem.js",
    "./core/singularity-consciousness.js",
    "./core/visual-system.js",
    "./core/production-data.js",
    "./core/document-system.js",
    "./core/connectivity-system.js",
    "./core/interface-orchestrator.js",
    "./core/init.js",
    "./core/cloud-sync.js",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/splash/splash-1280x720.svg"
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
            }).catch(() => cached || caches.match("./index.html"));
            return cached || network;
        })
    );
});
