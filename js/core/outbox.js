// Cola de cambios pendientes. Mientras no hay señal, las escrituras se guardan
// acá y se mandan solas cuando vuelve. Como cada fila lleva un id generado en
// el cliente, reintentar nunca duplica nada.

import { idb, hayIndexedDB } from './idb.js';
import { supabase } from './supabase.js';
import { almacen } from './almacen.js';

const MEMORIA = [];   // respaldo si IndexedDB no está disponible
let enviando = false;

async function leerTodo() {
  if (!hayIndexedDB) return [...MEMORIA];
  try { return (await idb.todos('pendientes')) || []; } catch { return [...MEMORIA]; }
}

async function sacar(clave) {
  if (!hayIndexedDB) {
    const i = MEMORIA.findIndex(p => p.clave === clave);
    if (i >= 0) MEMORIA.splice(i, 1);
    return;
  }
  try { await idb.borrar('pendientes', clave); } catch {}
}

async function contar() {
  const todos = await leerTodo();
  almacen.fijar({ pendientes: todos.length });
  return todos.length;
}

export const outbox = {
  contar,

  async encolar(tabla, operacion, fila) {
    const clave = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const item = { clave, tabla, operacion, fila, intentos: 0 };
    if (hayIndexedDB) {
      try { await idb.escribir('pendientes', clave, item); }
      catch { MEMORIA.push(item); }
    } else {
      MEMORIA.push(item);
    }
    await contar();
    this.enviar();
  },

  /** Intenta vaciar la cola. Respeta el orden: si una falla, para. */
  async enviar() {
    if (enviando || !supabase || !navigator.onLine) return;
    enviando = true;
    try {
      const todos = (await leerTodo()).sort((a, b) => a.clave.localeCompare(b.clave));
      if (todos.length) almacen.fijar({ conexion: 'sincronizando' });

      for (const item of todos) {
        try {
          if (item.operacion === 'DELETE') {
            const { error } = await supabase.from(item.tabla).delete().eq('id', item.fila.id);
            if (error) throw error;
          } else {
            const { error } = await supabase.from(item.tabla).upsert(item.fila);
            if (error) throw error;
          }
          await sacar(item.clave);
        } catch (e) {
          // Error de red: queda en la cola y se reintenta más tarde.
          if (!navigator.onLine || e?.message?.includes('fetch')) break;
          // Error del servidor (una política que no deja, un dato inválido):
          // insistir no lo va a arreglar. Se saca y se avisa.
          console.error('Cambio rechazado por el servidor', item, e);
          await sacar(item.clave);
        }
      }
      await contar();
      almacen.fijar({ conexion: navigator.onLine ? 'en_linea' : 'sin_conexion' });
    } finally {
      enviando = false;
    }
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('online',  () => { almacen.fijar({ conexion: 'en_linea' }); outbox.enviar(); });
  window.addEventListener('offline', () => almacen.fijar({ conexion: 'sin_conexion' }));
}
