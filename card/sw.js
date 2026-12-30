const CACHE_NAME = 'eldaby-card-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './avatar.jpg',
  './seif-eldaby.vcf',
  '../assets/logo.png',
  '../assets/favicon.png',
  '../assets/favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('eldaby-card-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (err) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Navigation requests: Network-First, updating cached ./index.html when online
  // (exclude .vcf downloads so they go through the subresource strategy cleanly)
  if (request.mode === 'navigate' && !url.pathname.endsWith('.vcf')) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            event.waitUntil(
              caches.open(CACHE_NAME)
                .then((cache) => cache.put('./index.html', copy))
                .catch(() => {})
            );
          }
          return networkResponse;
        })
        .catch(() =>
          caches.match('./index.html')
            .then((cached) => cached || caches.match('./'))
        )
    );
    return;
  }

  // Subresources (images, stylesheets, icons, .vcf, external fonts): Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cachedResponse) => {
        const networkFetch = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
              cache.put(request, networkResponse.clone()).catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        if (cachedResponse) {
          event.waitUntil(networkFetch);
          return cachedResponse;
        }

        return networkFetch.then(
          (res) => res || new Response('Offline', { status: 503, statusText: 'Service Unavailable' })
        );
      })
    )
  );
});
