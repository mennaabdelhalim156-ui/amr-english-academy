const CACHE_NAME = "amr-academy-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png",
    "./apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(function (cache) {
                return cache.addAll(APP_FILES);
            })
            .then(function () {
                return self.skipWaiting();
            })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                return Promise.all(
                    keys.filter(function (key) {
                        return key !== CACHE_NAME;
                    }).map(function (key) {
                        return caches.delete(key);
                    })
                );
            })
            .then(function () {
                return self.clients.claim();
            })
    );
});

self.addEventListener("fetch", function (event) {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // الخطوط من جوجل: من الكاش الأول وبعدين تتحدث في الخلفية
    if (url.origin !== self.location.origin) {
        event.respondWith(
            caches.open(CACHE_NAME).then(function (cache) {
                return cache.match(request).then(function (hit) {
                    const fresh = fetch(request).then(function (response) {
                        if (response && (response.ok || response.type === "opaque")) {
                            cache.put(request, response.clone());
                        }
                        return response;
                    }).catch(function () {
                        return hit;
                    });

                    return hit || fresh;
                });
            })
        );
        return;
    }

    event.respondWith(
        caches.match(request).then(function (hit) {
            if (hit) return hit;

            return fetch(request).then(function (response) {
                const copy = response.clone();

                caches.open(CACHE_NAME).then(function (cache) {
                    cache.put(request, copy);
                });

                return response;
            }).catch(function () {
                return caches.match("./index.html");
            });
        })
    );
});
