// Фоновый обработчик DentalFlow (D71): показывает уведомления приложения и открывает нужный раздел по нажатию.
// Страницы и данные НЕ кеширует: медицинские данные не хранятся на устройстве, обновления приходят сразу.
// Хранит только файлы самой программы из assets/ (D103): имя содержит отпечаток содержимого, поэтому файл с тем же
// именем никогда не меняется, а новая версия приходит под новым именем.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const CODE = 'df-code-1';
const CODE_FILE = new RegExp(`^${self.registration.scope.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}assets/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\\.(js|css|woff2)$`);
const KEEP_FILES = 24;

async function codeFile(req) {
  let store = null;
  try {
    store = await caches.open(CODE);
    const hit = await store.match(req.url);
    if (hit) return hit;
  } catch { store = null; /* хранилище недоступно — просто сеть */ }
  const r = await fetch(req);
  if (store && r.status === 200) {
    const copy = r.clone();
    try {
      await store.put(req.url, copy);
      const keys = await store.keys();                       // старые версии — убрать, начиная с самых давних
      await Promise.all(keys.slice(0, Math.max(0, keys.length - KEEP_FILES)).map((k) => store.delete(k)));
    } catch { /* нет места — не критично */ }
  }
  return r;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && CODE_FILE.test(e.request.url)) e.respondWith(codeFile(e.request));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'DentalFlow';
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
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
