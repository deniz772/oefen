// Oefen — streak reminders through Web Push (iPhone Home Screen apps, iOS 16.4 and later).
//
// The phone subscribes to push messages, and the reminder server (a small Cloudflare Worker,
// "Reminder server/oefen-reminders.js" in the download) sends one at the chosen time on days without practice.
// Oefen tells the server when you practised, so it stays quiet on days you already did.
import { REMINDER_SERVER } from './config.js';

const server = () => (localStorage.getItem('oefen.reminderServer') || REMINDER_SERVER || '').replace(/\/+$/, '');

const timeZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Amsterdam'; } catch { return 'Europe/Amsterdam'; }
};

function keyBytes(base64url) {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function post(path, body) {
  const res = await fetch(server() + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`The reminder server answered ${res.status}.`);
  return res.json().catch(() => ({}));
}

async function subscription() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

export const reminders = {
  get configured() { return !!server(); },
  get supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
  get standalone() { return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true; },
  get permission() { return 'Notification' in window ? Notification.permission : 'unsupported'; },

  /** Asks permission (must run from a tap), subscribes, and registers with the server. */
  async enable(state) {
    if (!this.configured) throw new Error('The reminder server isn’t set up yet.');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('denied');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const key = await (await fetch(server() + '/vapid-public-key')).text();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key.trim()) });
    }
    await post('/subscribe', { subscription: sub.toJSON(), timeZone: timeZone(), ...state });
  },

  async disable() {
    const sub = await subscription();
    if (!sub) return;
    try { await post('/unsubscribe', { endpoint: sub.endpoint }); } catch { /* server unreachable: unsubscribing below still stops it */ }
    await sub.unsubscribe();
  },

  /** Tells the server the reminder time, today's practice and the streak. Quietly does nothing offline. */
  async sync(state) {
    if (!this.configured || !this.supported) return;
    try {
      const sub = await subscription();
      if (sub) await post('/subscribe', { subscription: sub.toJSON(), timeZone: timeZone(), ...state });
    } catch { /* offline: synced next time */ }
  },

  async test() {
    const sub = await subscription();
    if (!sub) throw new Error('Reminders aren’t turned on.');
    const result = await post('/test', { endpoint: sub.endpoint });
    if (!result.ok) throw new Error(`Apple’s push service answered ${result.status}.`);
  },
};

/** Saves what the notification should say where the service worker can read it. */
export async function saveNotificationState(state) {
  try {
    const cache = await caches.open('oefen-state');
    await cache.put('state.json', new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }));
  } catch { /* no cache storage */ }
}
