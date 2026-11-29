const CACHE_NAME = 'sunburst-isles-v24';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/steffi-sheet.png',
  './src/main.js',
  './src/constants.js',
  './src/input.js',
  './src/touch.js',
  './src/save.js',
  './src/almanac.js',
  './src/leaderboard.js',
  './src/install-gate.js',
  './src/colorblind.js',
  './src/tutorial.js',
  './src/analytics.js',
  './src/audio.js',
  './src/camera.js',
  './src/world.js',
  './src/player.js',
  './src/enemies.js',
  './src/renderer.js',
  './src/sprites.js',
  './src/steffi-sprites.js',
  './src/tileset.js',
  './src/hud.js',
  './src/overworld.js',
  './src/levels/index.js',
  './src/levels/world1.js',
  './src/levels/world2.js',
  './src/levels/world3.js',
  './src/levels/world4.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first so updates arrive immediately when online, with full offline fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      })
  );
});
