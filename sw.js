// Oefen offline support: keeps every file of the app on the phone.
// When you change any file, raise VERSION (oefen-2, oefen-3, …) so phones pick up the new version.
const VERSION = 'oefen-1';

const FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'engine.js',
  'course.js',
  'icons.js',
  'manifest.webmanifest',
  'fonts/Inter-Bold.woff',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'sounds/correct.mp3',
  'sounds/wrong.mp3',
  'sounds/pair.mp3',
  'sounds/pair-wrong.mp3',
  'sounds/complete.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Offline first: answer from the saved copy, fall back to the network.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).catch(() =>
        request.mode === 'navigate' ? caches.match('index.html') : Response.error());
    }),
  );
});
