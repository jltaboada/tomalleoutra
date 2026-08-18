/**
 * Service Worker para "Tómalle outra" - PWA
 * Cervexería & Picoteo · O Couto (Ourense)
 */

const CACHE_NAME = 'tomalleoutra-v1.0.1';
const TIMESTAMP = '1723968000';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  `./css/styles.css?v=${TIMESTAMP}`,
  `./js/app.js?v=${TIMESTAMP}`,
  './manifest.json',
  './favicon.ico',
  './favicon.svg',
  './apple-touch-icon.png',
  './assets/icons/icon.svg',
  './assets/icons/favicon.svg',
  './assets/icons/icon-72x72.png',
  './assets/icons/icon-96x96.png',
  './assets/icons/icon-128x128.png',
  './assets/icons/icon-144x144.png',
  './assets/icons/icon-152x152.png',
  './assets/icons/icon-192x192.png',
  './assets/icons/icon-384x384.png',
  './assets/icons/icon-512x512.png',
  './assets/icons/icon-maskable-192x192.png',
  './assets/icons/icon-maskable-512x512.png',
  './assets/images/hero-bar.jpg',
  './assets/images/craft-beers.jpg',
  './assets/images/tapas-spread.jpg',
  './assets/images/bar-ambience.jpg',
  './assets/images/dish-tortilla.jpg',
  './assets/images/dish-tostas.jpg',
  './assets/images/dish-pulpo.jpg',
  './assets/images/dish-tabla.jpg',
  './assets/images/dish-croquetas.jpg',
  './assets/images/logo-badge.png'
];

// Instalación del Service Worker: Pre-cacheados de recursos
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn('[SW] Algunos recursos no pudieron precachearse:', err);
        });
      })
      .then(() => self.skipWaiting())
  );
});

// Activación: Limpieza de caches antiguas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[SW] Eliminando caché antigua:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Estrategia de Fetch: Stale-While-Revalidate con fallback
self.addEventListener('fetch', (event) => {
  // Ignorar peticiones de esquemas no HTTP/HTTPS (como extensiones del navegador)
  if (!event.request.url.startsWith('http')) return;

  // Para peticiones de navegación (HTML principal)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          return caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, networkResponse.clone());
            return networkResponse;
          });
        })
        .catch(async () => {
          const cachedResponse = await caches.match(event.request);
          if (cachedResponse) return cachedResponse;
          const fallback = await caches.match('./index.html');
          return fallback || new Response(
            '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Tómalle outra - Sin conexión</title><style>body{font-family:sans-serif;background:#120D09;color:#FDE68A;text-align:center;padding:40px 20px;}h1{color:#F59E0B;}a{color:#FBBF24;}</style></head><body><h1>🍻 Tómalle outra</h1><p>Estás en modo sin conexión. La carta guardada y la información principal se cargarán en cuanto vuelvas a abrir la página.</p><a href="./index.html">Reintentar cargar</a></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // Para imágenes y recursos estáticos: Cache First con Network Fallback
  if (
    event.request.destination === 'image' ||
    event.request.destination === 'style' ||
    event.request.destination === 'script' ||
    event.request.destination === 'font'
  ) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          // Revalidar en segundo plano
          fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
            }
          }).catch(() => {/* Offline, no pasa nada */});
          return cachedResponse;
        }

        return fetch(event.request).then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
            return networkResponse;
          }
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        }).catch(() => {
          // Si falla una imagen y estamos offline
          return caches.match('./assets/icons/icon-192x192.png');
        });
      })
    );
    return;
  }

  // Para otras solicitudes: Network First con fallback a caché
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
