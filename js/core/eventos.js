// Alta de eventos y derivación del estado a partir de ellos.
// La tabla eventos solo admite inserciones: un error se corrige insertando
// una anulación que apunta al evento equivocado.

import { almacen } from './almacen.js';
import { sync, nuevoId } from './sync.js';
import { auth } from './auth.js';
import * as derivar from './derivar.js';

export { dias } from './derivar.js';

export const TIPOS = {
  entrada: 'Entrada',
  salida: 'Salida',
  medicion_oferta: 'Medición de oferta',
  medicion_remanente: 'Medición de remanente',
  observacion: 'Observación',
  cambio_cabezas: 'Cambio de cabezas',
  piso: 'Estado del piso',
  nota: 'Nota',
};

export const eventos = {
  async registrar({ tipo, fecha, parcela_id = null, rodeo_id = null, datos = {}, nota = null }) {
    const fila = {
      id: nuevoId(),
      establecimiento_id: almacen.estado.activo,
      tipo, fecha,
      parcela_id, rodeo_id, datos, nota,
      anula_evento_id: null,
      creado_por: auth.usuario?.id ?? null,
      creado_en: new Date().toISOString(),
    };
    await sync.guardar('eventos', fila);
    return fila;
  },

  async anular(eventoId, motivo = null) {
    const original = almacen.porId('eventos', eventoId);
    if (!original) return null;
    const fila = {
      id: nuevoId(),
      establecimiento_id: original.establecimiento_id,
      tipo: 'anulacion',
      fecha: hoy(),
      parcela_id: original.parcela_id,
      rodeo_id: original.rodeo_id,
      datos: {},
      anula_evento_id: eventoId,
      nota: motivo,
      creado_por: auth.usuario?.id ?? null,
      creado_en: new Date().toISOString(),
    };
    await sync.guardar('eventos', fila);
    return fila;
  },

  /** Eventos que siguen en pie: sin los anulados ni las anulaciones. */
  vigentes() { return derivar.vigentes(almacen.de('eventos')); },

  /** Cada entrada apareada con su salida. hasta = null: todavía está adentro. */
  ocupaciones() { return derivar.ocupaciones(almacen.de('eventos')); },

  /** Estado actual de una parcela, derivado de sus eventos. */
  estadoParcela(parcelaId) {
    return derivar.estadoParcela(almacen.de('eventos'), parcelaId, hoy());
  },

  /** Última medición de oferta de una parcela. */
  ultimaOferta(parcelaId) { return derivar.ultimaOferta(almacen.de('eventos'), parcelaId); },

  /** Dónde está cada rodeo ahora mismo. */
  parcelaDeRodeo(rodeoId) { return derivar.parcelaDeRodeo(almacen.de('eventos'), rodeoId); },

  /** Mover un rodeo: salida de donde esté y entrada a la nueva parcela. */
  async mover(rodeoId, parcelaDestino, fecha = hoy()) {
    const actual = this.parcelaDeRodeo(rodeoId);
    if (actual === parcelaDestino) return;
    if (actual) await this.registrar({ tipo: 'salida', fecha, parcela_id: actual, rodeo_id: rodeoId });
    await this.registrar({ tipo: 'entrada', fecha, parcela_id: parcelaDestino, rodeo_id: rodeoId });
  },
};

function hoy() { return new Date().toISOString().slice(0, 10); }
