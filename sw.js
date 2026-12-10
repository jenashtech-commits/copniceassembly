/* NIC Assembly service worker.
   Deliberately does not cache authenticated or live Supabase content.
   The app remains network-connected so members see current information. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
