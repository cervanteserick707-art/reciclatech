// Service worker: guarda la app en el dispositivo para que abra sin internet.
// sw.js — SERVICE WORKER (modo offline)
// Guarda la app en caché la primera visita y luego sirve desde ahí.
// Si cambias archivos, sube la versión de CACHE para forzar recarga.
const CACHE = 'reciclatech-v5';

const ARCHIVOS = [
  './',
  './index.html',
  './directorio.html',
  './mapa.html',
  './escanear.html',
  './escanear-ia.html',
  './acerca.html',
  './manifest.json',
  './css/base.css',
  './js/app.js',
  './js/datos.js',
  './js/detector.js',
  './js/directorio.js',
  './js/mapa.js',
  './js/escanear.js',
  './js/escanear-ia.js',
  './js/utils.js',
  './js/vendor/ort.min.js',
  './js/vendor/ort-wasm-simd-threaded.mjs',
  './js/vendor/leaflet/leaflet.js',
  './js/vendor/leaflet/leaflet.css',
  './js/vendor/leaflet/images/marker-icon.png',
  './js/vendor/leaflet/images/marker-icon-2x.png',
  './js/vendor/leaflet/images/marker-shadow.png',
  './assets/icono-192.png',
  './assets/icono-512.png'
];

// El modelo (.onnx, 12 MB) y el binario wasm (11 MB) NO van en la lista de
// instalación: son pesados y, si uno falla, se rompe toda la instalación.
// Se guardan en caché la primera vez que se usan (ver el fetch de abajo).

// 1. Instalar: descarga todo y lo guarda
self.addEventListener('install', (evento) => {
  self.skipWaiting();
  evento.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS))
  );
});

// 2. Activar: borra cachés viejas
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(
        claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))
      ))
      .then(() => self.clients.claim())
  );
});

// 3. Responder: primero caché, luego red
self.addEventListener('fetch', (evento) => {
  const url = new URL(evento.request.url);

  if (evento.request.method !== 'GET') return;
  if (url.origin !== location.origin) return; // tiles de OSM y Google Maps: red normal

  evento.respondWith(
    caches.match(evento.request).then((guardado) => {
      if (guardado) return guardado;

      return fetch(evento.request)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
          return respuesta;
        })
        .catch(() => {
          // Solo las páginas caen al index. Si falla el modelo o el wasm,
          // devolver index.html daría un 200 con HTML y un error confuso.
          if (evento.request.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        });
    })
  );
});
