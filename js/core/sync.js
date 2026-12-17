// Carga inicial, escritura y escucha en vivo.

import { supabase, CONFIGURADO } from './supabase.js';
import { almacen, TABLAS } from './almacen.js';
import { outbox } from './outbox.js';
import { VERSION_CATALOGO } from '../config.js';

let canal = null;

const TABLAS_CATALOGO = [
  'fuentes', 'especies', 'remanentes_objetivo', 'descansos_objetivo',
  'ocupacion_maxima', 'perdidas_metodo', 'categorias_animales',
  'tasas_crecimiento', 'curvas_altura_biomasa',
];

export const sync = {
  /** El catálogo es chico y cambia poco: se cachea con una marca de versión. */
  async cargarCatalogo() {
    if (await almacen.restaurarCatalogo(VERSION_CATALOGO)) return;
    if (!CONFIGURADO || !navigator.onLine) return;
    const catalogo = {};
    await Promise.all(TABLAS_CATALOGO.map(async t => {
      const { data, error } = await supabase.from(t).select('*');
      catalogo[t] = error ? [] : (data || []);
    }));
    await almacen.guardarCatalogo(catalogo, VERSION_CATALOGO);
  },

  async cargarEstablecimientos() {
    if (!CONFIGURADO) return [];
    const { data, error } = await supabase
      .from('establecimientos').select('*')
      .eq('archivado', false).order('nombre');
    if (error) { console.error(error); return []; }
    almacen.fijar({ establecimientos: data || [] });
    return data || [];
  },

  /** Caché primero para que la pantalla aparezca ya, red después. */
  async abrirEstablecimiento(id) {
    almacen.fijar({ activo: id });
    await almacen.restaurarCache(id);

    if (!CONFIGURADO || !navigator.onLine) {
      almacen.fijar({ conexion: 'sin_conexion' });
      return;
    }
    almacen.fijar({ conexion: 'sincronizando' });

    const desde = new Date();
    desde.setMonth(desde.getMonth() - 12);
    const desdeISO = desde.toISOString().slice(0, 10);

    const consultas = {
      lotes:              supabase.from('lotes').select('*').eq('establecimiento_id', id).eq('archivado', false),
      parcelas:           supabase.from('parcelas').select('*').eq('establecimiento_id', id),
      rodeos:             supabase.from('rodeos').select('*').eq('establecimiento_id', id).eq('archivado', false),
      elementos:          supabase.from('elementos').select('*').eq('establecimiento_id', id).eq('activo', true),
      eventos:            supabase.from('eventos').select('*').eq('establecimiento_id', id).gte('fecha', desdeISO),
      ajustes_parametro:  supabase.from('ajustes_parametro').select('*').eq('establecimiento_id', id),
    };

    const resultados = await Promise.all(
      Object.entries(consultas).map(async ([tabla, q]) => [tabla, await q]));

    for (const [tabla, { data, error }] of resultados) {
      if (error) { console.error(tabla, error); continue; }
      almacen.reemplazar(tabla, data || []);
    }

    await almacen.guardarCache(id);
    almacen.fijar({ conexion: 'en_linea' });
    this.escuchar(id);
    outbox.enviar();
  },

  /** Un canal por establecimiento. RLS se sigue aplicando a cada mensaje. */
  escuchar(id) {
    if (!CONFIGURADO) return;
    if (canal) { supabase.removeChannel(canal); canal = null; }

    canal = supabase.channel(`est:${id}`);
    for (const tabla of TABLAS) {
      canal.on('postgres_changes',
        { event: '*', schema: 'public', table: tabla, filter: `establecimiento_id=eq.${id}` },
        carga => {
          const fila = carga.eventType === 'DELETE' ? carga.old : carga.new;
          almacen.aplicar(tabla, carga.eventType, fila);
          almacen.guardarCache(id);
        });
    }
    canal.subscribe();
  },

  dejarDeEscuchar() {
    if (canal) { supabase.removeChannel(canal); canal = null; }
  },

  /**
   * Única puerta de escritura: aplica en pantalla primero y encola después.
   * `fila` tiene que traer id generado en el cliente para que el reintento
   * sea idempotente.
   */
  async guardar(tabla, fila, operacion = 'UPSERT') {
    almacen.aplicar(tabla, operacion === 'DELETE' ? 'DELETE' : 'UPSERT', fila);
    if (almacen.estado.activo) almacen.guardarCache(almacen.estado.activo);
    await outbox.encolar(tabla, operacion, fila);
  },
};

export function nuevoId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
