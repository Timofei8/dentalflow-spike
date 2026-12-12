// Фоновый обработчик DentalFlow (D71): показывает уведомления приложения и открывает нужный раздел по нажатию.
// Страницы и данные НЕ кеширует: медицинские данные не хранятся на устройстве, обновления приходят сразу.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'DentalFlow';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: d.tag || 'dentalflow',
    renotify: true,
    silent: !!d.silent,               // тихие часы в режиме «беззвучно» (D70)
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) {
        await w.focus();
        try { await w.navigate(target); } catch { /* навигация недоступна — окно уже открыто */ }
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
