// Envoltorio mínimo de IndexedDB. Alcanza para lo que necesita la app y evita
// una dependencia más.

const NOMBRE = 'pastoril';
const VERSION = 1;
const ALMACENES = ['cache', 'pendientes'];

let _db = null;

function abrir() {
  if (_db) return Promise.resolve(_db);
  return new Promise((ok, falla) => {
    const req = indexedDB.open(NOMBRE, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const a of ALMACENES) {
        if (!db.objectStoreNames.contains(a)) db.createObjectStore(a);
      }
    };
    req.onsuccess = () => { _db = req.result; ok(_db); };
    req.onerror = () => falla(req.error);
  });
}

function tx(almacen, modo, fn) {
  return abrir().then(db => new Promise((ok, falla) => {
    const t = db.transaction(almacen, modo);
    const req = fn(t.objectStore(almacen));
    t.oncomplete = () => ok(req ? req.result : undefined);
    t.onerror = () => falla(t.error);
  }));
}

export const idb = {
  leer:     (almacen, clave)        => tx(almacen, 'readonly',  s => s.get(clave)),
  escribir: (almacen, clave, valor) => tx(almacen, 'readwrite', s => s.put(valor, clave)),
  borrar:   (almacen, clave)        => tx(almacen, 'readwrite', s => s.delete(clave)),
  claves:   (almacen)               => tx(almacen, 'readonly',  s => s.getAllKeys()),
  todos:    (almacen)               => tx(almacen, 'readonly',  s => s.getAll()),
  limpiar:  (almacen)               => tx(almacen, 'readwrite', s => s.clear()),
};

export const hayIndexedDB = typeof indexedDB !== 'undefined';
