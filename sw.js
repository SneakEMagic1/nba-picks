// Background script for the home-screen app: shows phone alerts.
// Alerts arrive as empty pushes (nothing private travels through the push services); the phone then asks the helper what the alert says.
const LIVE = 'https://nba-kalshi-live.live-helper.workers.dev';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
async function subId(endpoint) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let a = null;
    try {
      const s = await self.registration.pushManager.getSubscription();
      const id = s ? await subId(s.endpoint) : '';
      const r = await fetch(LIVE + '/next?sub=' + encodeURIComponent(id), { cache: 'no-store' });
      if (r.ok) a = await r.json();
    } catch (err) {}
    await self.registration.showNotification((a && a.title) || 'NBA Picks', {
      body: (a && a.body) || 'Something changed. Tap to see.',
      icon: 'icon-192.png', badge: 'icon-192.png',
      tag: (a && a.tag) || undefined,
      data: { url: (a && a.url) || './' },
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url); } catch (err) {} return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
