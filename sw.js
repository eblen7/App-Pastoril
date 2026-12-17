// Cachea el armazón de la app para que abra sin señal. Los datos no pasan por
// acá: viven en IndexedDB y los maneja core/almacen.js.
//
// Estrategia: RED PRIMERO con reserva en caché. Antes era caché primero, y eso
// hacía que un cambio en js/config.js (o en cualquier archivo) recién se viera
// a la segunda recarga, porque el service worker devolvía la copia guardada.
// Ahora se pide siempre la versión fresca, con un límite de espera corto: si no
// hay señal o la red tarda, se sirve la copia guardada y la app abre igual.
//
// Si cambiás la lista de abajo, subí el número de CACHE.

const CACHE = 'pastoril-v2';
const ESPERA_RED = 3500; // ms antes de caer a la copia guardada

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
    // cache: 'reload' evita que el propio caché HTTP del navegador meta una
    // copia vieja en el precacheo.
    .then(c => Promise.allSettled(
      ARMAZON.map(u => fetch(new Request(u, { cache: 'reload' }))
        .then(r => (r.ok ? c.put(u, r) : null)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Permite forzar la actualización desde la app: navigator.serviceWorker
// .controller?.postMessage('actualizar')
self.addEventListener('message', e => {
  if (e.data === 'actualizar') self.skipWaiting();
});

/** Pide a la red con límite de espera; si falla o tarda, usa la copia guardada. */
async function redPrimero(pedido) {
  const guardada = await caches.match(pedido);
  const cache = await caches.open(CACHE);

  let cortar;
  const limite = new Promise(res => { cortar = setTimeout(() => res(null), ESPERA_RED); });

  try {
    const r = await Promise.race([fetch(pedido), limite]);
    clearTimeout(cortar);
    if (r && r.ok) {
      cache.put(pedido, r.clone());
      return r;
    }
    if (r) return r; // 404 y demás: que la vea la app, no la tapamos
  } catch {
    clearTimeout(cortar);
  }
  return guardada || Response.error();
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Nada de la API ni de los mosaicos del mapa se sirve desde la caché.
  if (url.hostname.includes('supabase') || url.pathname.includes('/tile/')) return;

  if (url.origin === location.origin) {
    e.respondWith(redPrimero(e.request));
  } else if (url.hostname.includes('jsdelivr')) {
    // Las librerías del CDN están fijadas a una versión: de la caché y listo.
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone()));
      return r;
    })));
  }
});
