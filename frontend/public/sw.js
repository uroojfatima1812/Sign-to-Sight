// Sound-to-Sight service worker: installable app + offline reading.
//  - app files (/assets/*) are cached once (their names change when the code changes)
//  - pages and lecture data are network-first: online you always get fresh data, offline you get the last copy
//  - sign pictures are cached for a year
// Private lecture data is removed from the cache on logout (see utils/offline.js).
const VERSION = 'v1';
const SHELL = `sts-shell-${VERSION}`;
const DATA = `sts-data-${VERSION}`;
const IMAGES = `sts-images-${VERSION}`;
const KEEP = [SHELL, DATA, IMAGES];
const DATA_PATHS = [/^\/api\/auth\/me$/, /^\/api\/lectures(\/|$)/, /^\/api\/signs$/, /^\/api\/me\/(summary|notes|courses)(\/|$)/];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.add('/')).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const networkFirst = async (request, cacheName, fallbackKey) => {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(fallbackKey || request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(fallbackKey || request);
    if (cached) return cached;
    throw err;
  }
};
const cacheFirst = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (path.startsWith('/assets/') || path.startsWith('/icons/')) return event.respondWith(cacheFirst(request, SHELL));
  if (/^\/api\/signs\/[^/]+\/image$/.test(path)) return event.respondWith(cacheFirst(request, IMAGES));
  if (DATA_PATHS.some((re) => re.test(path))) {
    // The sign-in token is not part of the cache key, so the cache is emptied when someone logs out.
    return event.respondWith(networkFirst(request, DATA));
  }
  if (path.startsWith('/api/')) return; // everything else goes straight to the network
  if (request.mode === 'navigate') return event.respondWith(networkFirst(request, SHELL, '/'));
});
