// Service worker: ilk çevrimiçi açılışta oyunun tamamını saklar, sonra internetsiz çalışır.
// Herhangi bir dosya değişince sürüm numarasını artır.
const CACHE = 'moon-meditation-v2';
const ASSETS = ['./', './main.js', './timeline.js', './manifest.webmanifest', './icon.svg',
  './vendor/three.module.min.js', './vendor/three.core.min.js',
  './fonts/forum-latin-400-normal.woff2', './fonts/forum-latin-ext-400-normal.woff2', './fonts/figtree-latin-wght-normal.woff2', './fonts/figtree-latin-ext-wght-normal.woff2',
  ...['sky.jpg', 'stars.bin', 'earth.jpg', 'earth-aux.jpg', 'ground.bin', 'ground.jpg', 'grain.jpg', 'shadow.png', 'rocks.json', 'albamen.bin', 'albamen.webp', 'music.mp3', 'voice-tr.mp3'].map((f) => './assets/' + f)];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })));
  for (const u of ['/albaman-controls.js', '/assets/js/alba-access.js']) try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) { /* sitenin ortak betikleri, şart değil */ }
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('moon-meditation-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? await c.match('./') : null);
    if (hit) return hit;
    try { return await fetch(e.request); } catch (err) { return new Response('', { status: 504 }); }
  })());
});
