// Service worker «Олимп: подъём».
// Первый онлайн-визит скачивает всю игру; дальше она работает без интернета.
// При любом изменении файлов поднимай номер и здесь, и в main.js (CACHE_NAME).
const CACHE = 'albamen-climb-v3';
const ASSETS = [
  './',
  './index.html',
  './main.js',
  './manifest.webmanifest',
  './icon.svg',
  './vendor/three.module.min.js',
  './vendor/three.core.min.js'
];
// Скрипт, который сайт добавляет в каждую страницу. Кэшируем, если он есть.
const OPTIONAL = ['/albaman-controls.js'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' — берём свежие файлы с сервера, а не из кэша браузера
    await cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })));
    for (const u of OPTIONAL) {
      try {
        const res = await fetch(u, { cache: 'reload' });
        if (res.ok) await cache.put(u, res);
      } catch (e) { /* не страшно */ }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('albamen-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Сначала кэш (мгновенно и офлайн); если есть сеть — тихо обновляем копию.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let hit = await cache.match(req, { ignoreSearch: true });
    if (!hit && req.mode === 'navigate') {
      hit = (await cache.match('./')) || (await cache.match('./index.html'));
    }
    const refresh = fetch(req).then((res) => {
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    }).catch(() => null);

    if (hit) { event.waitUntil(refresh); return hit; }
    const res = await refresh;
    return res || new Response('', { status: 504, statusText: 'Offline' });
  })());
});
