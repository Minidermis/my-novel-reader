// Service worker: lets the reader open without a network connection.
// - This site's own files: network first (so updates arrive right away), cache as the fallback.
// - Pinned CDN files (lucide, Google Fonts): cache first, they don't change at the same URL.
// Bump CACHE_VERSION when the list below changes; old caches are deleted on activate.
const CACHE_VERSION = 'pnr-v2';
const APP_SHELL = [
  './',
  './index.html',
  './css/tailwind.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const CDN_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('pnr-') && k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Give the network this long before falling back to the cached copy (a weak or captive
// connection can leave fetch() hanging far longer); the network answer still refreshes the cache.
const NETWORK_TIMEOUT_MS = 4000;

async function networkFirst(event) {
  const request = event.request;
  const cache = await caches.open(CACHE_VERSION);
  const network = fetch(request).then(response => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  event.waitUntil(network.catch(() => {})); // let the cache update finish in the background
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS); });
  try {
    return await Promise.race([network, timeout]);
  } catch (err) {
    const cached = (await cache.match(request, { ignoreSearch: true })) ||
      (request.mode === 'navigate' ? await cache.match('./index.html') : undefined);
    if (cached) return cached;
    return network; // nothing cached: keep waiting for the network (or fail with its error)
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // Opaque responses (no-cors font CSS) report status 0 but are still usable
  if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(event));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request));
  }
});
