/* Shows notifications while the app is closed. It keeps no pages, so what you see is always fresh. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

self.addEventListener('push', (event) => {
  let message = {};
  try { message = event.data.json(); } catch { /* A message must always be shown, even an unreadable one. */ }
  const path = typeof message.path === 'string' && /^\/(?!\/)/.test(message.path) ? message.path : '/dashboard';
  event.waitUntil(Promise.all([
    self.registration.showNotification(message.title || 'Ruang Digital', { body: message.body || '', icon: '/ikon-192.png', badge: '/ikon-lencana.png', lang: 'id', data: { path } }),
    // A dot on the app's icon. The app puts the real number there when it opens.
    self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => {}) : null,
    windows().then((open) => open.forEach((client) => client.postMessage('rd-news'))),
  ]));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path || '/dashboard';
  event.waitUntil(windows().then(async (open) => {
    const client = open.find((item) => item.focused) ?? open[0];
    if (!client) return self.clients.openWindow(path);
    await client.focus();
    return client.navigate(path).catch(() => self.clients.openWindow(path));
  }));
});
