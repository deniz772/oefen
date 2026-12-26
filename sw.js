// Oefen offline support: keeps every file of the app on the phone.
// When you change any file, raise VERSION (oefen-2, oefen-3, …) so phones pick up the new version.
const VERSION = 'oefen-21';
const FONT_CACHE = 'oefen-fonts'; // Google Sans from Google Fonts, kept across versions
const STATE_CACHE = 'oefen-state'; // what the reminder notification says (written by the app)

const FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'engine.js',
  'lang/index.js',
  'lang/dutch.js',
  'lang/course-nl.js',
  'lang/sentences-nl.js',
  'lang/filipino.js',
  'lang/course-tl.js',
  'lang/sentences-tl.js',
  'lang/german.js',
  'lang/course-de.js',
  'lang/sentences-de.js',
  'lang/spanish.js',
  'lang/course-es.js',
  'lang/sentences-es.js',
  'lang/sentences-romance.js',
  'lang/latin-spelling.js',
  'lang/french.js',
  'lang/course-fr.js',
  'lang/sentences-fr.js',
  'lang/italian.js',
  'lang/course-it.js',
  'lang/sentences-it.js',
  'lang/portuguese.js',
  'lang/course-pt.js',
  'lang/sentences-pt.js',
  'lang/japanese.js',
  'lang/course-ja.js',
  'lang/sentences-ja.js',
  'lang/korean.js',
  'lang/course-ko.js',
  'lang/sentences-ko.js',
  'icons.js',
  'profile.js',
  'reminders.js',
  'config.js',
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
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION && key !== STATE_CACHE && key !== FONT_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Offline first: answer from the saved copy, fall back to the network.
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // The font: from the saved copy when there is one, so it works offline after the first visit.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(caches.open(FONT_CACHE).then((cache) => cache.match(request).then((cached) => cached
      || fetch(request).then((res) => {
        if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
        return res;
      }))));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // config.js holds your reminder server address: get it fresh when online, so an edit on GitHub works at once.
  if (new URL(request.url).pathname.endsWith('/config.js')) {
    event.respondWith(fetch(request).then((res) => {
      const copy = res.clone();
      caches.open(VERSION).then((cache) => cache.put(request, copy));
      return res;
    }).catch(() => caches.match(request, { ignoreSearch: true })));
    return;
  }
  event.respondWith(
    caches.open(VERSION).then((cache) => cache.match(request, { ignoreSearch: true })).then((cached) => {
      if (cached) return cached;
      return fetch(request).catch(() =>
        request.mode === 'navigate' ? caches.match('index.html') : Response.error());
    }),
  );
});

// MARK: - Streak reminders

const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

async function notificationState() {
  try {
    const res = await (await caches.open(STATE_CACHE)).match('state.json');
    return res ? await res.json() : {};
  } catch {
    return {};
  }
}

// The reminder server sends an empty push message; the words come from the app's latest state.
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    const state = await notificationState();
    const lead = state.name ? `${state.name}, a` : 'A';
    const streak = state.streak || 0;
    const practised = state.lastPracticeDay === today();
    const language = state.language || 'Dutch'; // the language you were learning last
    let title, body;
    if (practised) {
      title = `${streak}-day streak`;
      body = `You already practised today. ${state.praise || 'Goed gedaan!'} See you tomorrow.`;
    } else if (streak > 0) {
      title = `Keep your ${streak}-day streak!`;
      body = `${lead} few minutes of ${language} is enough to keep it going.`;
    } else {
      title = state.title || 'Tijd om te oefenen!';
      body = `${lead} few minutes of ${language} today starts a new streak.`;
    }
    await self.registration.showNotification(title, {
      body,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      tag: 'oefen-streak',
      data: { url: './' },
    });
    // No badge on the icon: iPhone doesn't tell web apps when a notification is swiped away,
    // so a badge would stay behind after the notification is gone.
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  self.navigator.clearAppBadge?.().catch(() => {});
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (windows.length) return windows[0].focus();
    return self.clients.openWindow('./');
  })());
});
