// Service worker: guarda la app en el dispositivo para que abra sin internet.
// sw.js — SERVICE WORKER (modo offline)
// Guarda la app en caché la primera visita y luego sirve desde ahí.
// Si cambias archivos, sube la versión de CACHE para forzar recarga.
const CACHE = 'reciclatech-v2';

const ARCHIVOS = [
  './',
  './index.html',
  './directorio.html',
  './mapa.html',
  './escanear.html',
  './acerca.html',
  './manifest.json',
  './css/base.css',
  './js/app.js',
  './js/datos.js',
  './js/directorio.js',
  './js/mapa.js',
  './js/escanear.js',
  './js/utils.js',
  './js/vendor/leaflet/leaflet.js',
  './js/vendor/leaflet/leaflet.css',
  './js/vendor/leaflet/images/marker-icon.png',
  './js/vendor/leaflet/images/marker-icon-2x.png',
  './js/vendor/leaflet/images/marker-shadow.png',
  './assets/icono-192.png',
  './assets/icono-512.png'
];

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
        .catch(() => caches.match('./index.html'));
    })
  );
});
