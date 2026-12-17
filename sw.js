// Cachea el armazón de la app para que abra sin señal. Los datos no pasan por
// acá: viven en IndexedDB y los maneja core/almacen.js.

const CACHE = 'pastoril-v1';
const ARMAZON = [
  './', './index.html',
  './css/base.css', './css/tema.css', './css/componentes.css',
  './js/main.js', './js/config.js',
  './js/core/supabase.js', './js/core/auth.js', './js/core/almacen.js',
  './js/core/idb.js', './js/core/outbox.js', './js/core/sync.js', './js/core/eventos.js', './js/core/derivar.js',
  './js/geo/superficie.js', './js/geo/importar.js', './js/geo/dibujo.js', './js/geo/mapa.js',
  './js/ui/dom.js', './js/ui/iconos.js', './js/ui/formularios.js',
  './js/ui/panel-parcela.js', './js/ui/vista-lista.js',
  './datos/iconos/pin-rodeo.svg', './datos/iconos/pin-rodeo-lejos.svg',
  './datos/iconos/aguada.svg', './datos/iconos/aguada-lejos.svg',
  './manifest.webmanifest',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(ARMAZON.map(u => c.add(u))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Nada de la API ni de los mosaicos del mapa se sirve desde la caché.
  if (url.hostname.includes('supabase') || url.pathname.includes('/tile/')) return;

  if (url.origin === location.origin) {
    // Lo propio: caché primero, y se actualiza por atrás.
    e.respondWith(caches.match(e.request).then(hit => {
      const red = fetch(e.request).then(r => {
        if (r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone()));
        return r;
      }).catch(() => hit);
      return hit || red;
    }));
  } else if (url.hostname.includes('jsdelivr')) {
    // Las librerías del CDN: una vez bajadas, de la caché.
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone()));
      return r;
    })));
  }
});
