// LIFTR service worker: shows push alerts and opens the app when one is tapped.
// It does not cache pages, so the app always loads the latest version.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'LIFTR', body: event.data ? event.data.text() : '' }; }
  const title = String(data.title || 'LIFTR').slice(0, 80);
  event.waitUntil(self.registration.showNotification(title, {
    body: String(data.body || '').slice(0, 140),
    icon: 'assets/icons/icon-192.png',
    badge: 'assets/icons/favicon.png',
    tag: 'liftr-reminder',
    data: { url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/#/home' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data && event.notification.data.url || '/#/home', self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) { await w.focus(); w.navigate(url).catch(() => {}); return; }
    }
    await self.clients.openWindow(url);
  })());
});
