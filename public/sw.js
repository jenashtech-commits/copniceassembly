/* NIC Assembly PWA service worker.
   Public offline fallback only; authenticated content and API data are never cached. */
const CACHE_NAME = 'nic-assembly-pwa-v2';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('nic-assembly-pwa-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(request).then(response => {
      if (response && response.ok) return response;
      return caches.match(OFFLINE_URL);
    }).catch(() => caches.match(OFFLINE_URL))
  );
});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (_) { data = { title: 'NIC Assembly', body: event.data ? event.data.text() : 'You have a new update.' }; }
  const title = typeof data.title === 'string' ? data.title : 'NIC Assembly';
  const options = {
    body: typeof data.body === 'string' ? data.body : 'There is a new update from NIC Assembly.',
    icon: data.icon || '/icon-192.png',
    badge: data.badge || '/icon-192.png',
    data: { url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/' },
    tag: data.tag || 'nic-assembly-update',
    renotify: true
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(
    event.notification.data && event.notification.data.url || '/',
    self.location.origin
  ).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const appWindow = windows.find(client =>
      client.url.startsWith(self.location.origin) && 'focus' in client
    );
    if (appWindow) {
      try {
        if ('navigate' in appWindow) await appWindow.navigate(target);
        await appWindow.focus();
        return;
      } catch (error) {
        // If the existing app window cannot be navigated, open the target directly.
      }
    }
    if (self.clients.openWindow) {
      try { return await self.clients.openWindow(target); }
      catch (error) { console.error('Could not open notification destination:', error); }
    }
  })());
});
