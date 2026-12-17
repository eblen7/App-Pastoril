// Panel lateral de una parcela: estado, superficie, aguada y acciones.

import { el, nro, fecha, hoy } from './dom.js';
import { almacen } from '../core/almacen.js';
import { eventos } from '../core/eventos.js';
import { formParcela } from './formularios.js';

const NOMBRE_ESTADO = {
  en_pastoreo: 'En pastoreo',
  en_descanso: 'En descanso',
  sin_registro: 'Sin registro',
};

export function panelParcela(parcelaId, acciones = {}) {
  const p = almacen.porId('parcelas', parcelaId);
  if (!p) return el('p', { texto: 'La parcela ya no está.' });

  const lote = almacen.porId('lotes', p.lote_id);
  const est = eventos.estadoParcela(parcelaId);
  const oferta = eventos.ultimaOferta(parcelaId);
  const especie = (almacen.estado.catalogo?.especies ?? []).find(e => e.id === lote?.especie_id);
  const aguada = acciones.aguadaMasCercana ? acciones.aguadaMasCercana(p) : null;

  const nodos = [
    el('div', { clase: 'titulo' }, [
      el('h2', { texto: p.nombre }),
      el('span', { clase: `chip ${est.estado}`, texto: NOMBRE_ESTADO[est.estado] }),
    ]),
    el('p', { clase: 'detalle', texto:
      `${lote?.nombre ?? 'Sin lote'}${especie ? ' · ' + especie.nombre_comun : ''} · ${nro(p.superficie_ha, 1)} ha` +
      (p.superficie_manual ? ' (cargada a mano)' : '') }),
  ];

  // --------------------------------------------------------------- estado
  const datos = el('ul', { clase: 'lista' });
  if (est.estado === 'en_pastoreo') {
    const rodeos = est.rodeos.map(id => almacen.porId('rodeos', id)).filter(Boolean);
    datos.append(renglon('Rodeo', rodeos.map(r => `${r.nombre} (${r.cabezas} cab.)`).join(', ') || '—'));
    datos.append(renglon('Entró', `${fecha(est.fecha_ingreso)} · hace ${est.dias_ocupacion} día(s)`));
    const max = p.metodo === 'franja' ? 1 : 4;
    if (est.dias_ocupacion > max) {
      datos.append(renglon('Aviso',
        el('span', { clase: 'chip amarillo', texto: `${est.dias_ocupacion} días de ocupación` })));
    }
  } else if (est.estado === 'en_descanso') {
    datos.append(renglon('Última salida', fecha(est.ultima_salida)));
    datos.append(renglon('Descanso', `${est.dias_descanso} día(s)`));
  } else {
    datos.append(renglon('Historial', 'Todavía no hay entradas ni salidas.'));
  }

  datos.append(renglon('Oferta medida', oferta
    ? `${nro(oferta.datos?.kg_ms_ha, 0)} kg MS/ha · ${fecha(oferta.fecha)}`
    : 'Sin medición'));

  if (aguada) {
    datos.append(renglon('Aguada más cercana',
      `${aguada.elemento.nombre || 'Aguada'} · ${nro(aguada.metros, 0)} m`));
  }
  nodos.push(datos);

  // -------------------------------------------------------------- acciones
  const botones = el('div', { clase: 'fila', style: 'flex-wrap:wrap;gap:8px;margin-top:4px' });

  const rodeos = almacen.de('rodeos');
  if (rodeos.length) {
    botones.append(el('button', {
      clase: 'btn principal', type: 'button', texto: 'Mover un rodeo acá',
      onclick: () => acciones.moverRodeo && acciones.moverRodeo(parcelaId),
    }));
  }
  if (est.estado === 'en_pastoreo') {
    botones.append(el('button', {
      clase: 'btn', type: 'button', texto: 'Registrar salida',
      onclick: async () => {
        for (const rid of est.rodeos) {
          await eventos.registrar({ tipo: 'salida', fecha: hoy(), parcela_id: parcelaId, rodeo_id: rid });
        }
        acciones.refrescar && acciones.refrescar();
      },
    }));
  }
  botones.append(el('button', {
    clase: 'btn chico', type: 'button', texto: 'Editar',
    onclick: async () => { await formParcela(p.lote_id, p); acciones.refrescar && acciones.refrescar(); },
  }));
  botones.append(el('button', {
    clase: 'btn chico', type: 'button', texto: 'Redibujar',
    onclick: () => acciones.redibujar && acciones.redibujar(parcelaId),
  }));
  nodos.push(botones);

  // ------------------------------------------------------------- historial
  const historia = eventos.vigentes().filter(e => e.parcela_id === parcelaId).slice(-12).reverse();
  if (historia.length) {
    nodos.push(el('h3', { texto: 'Últimos movimientos', style: 'margin-top:18px' }));
    const ul = el('ul', { clase: 'lista' });
    for (const e of historia) {
      const r = e.rodeo_id ? almacen.porId('rodeos', e.rodeo_id) : null;
      ul.append(el('li', {}, [
        el('div', { clase: 'titulo' }, [
          el('strong', { texto: etiquetaEvento(e) }),
          el('span', { clase: 'detalle', texto: fecha(e.fecha) }),
        ]),
        r ? el('div', { clase: 'detalle', texto: r.nombre }) : null,
      ]));
    }
    nodos.push(ul);
  }

  return el('div', {}, nodos);
}

function renglon(etiqueta, valor) {
  return el('li', { style: 'cursor:default' }, [
    el('div', { clase: 'titulo' }, [
      el('span', { clase: 'detalle', texto: etiqueta }),
      typeof valor === 'string' ? el('strong', { texto: valor }) : valor,
    ]),
  ]);
}

function etiquetaEvento(e) {
  return ({
    entrada: 'Entrada', salida: 'Salida',
    medicion_oferta: 'Medición de oferta', medicion_remanente: 'Medición de remanente',
    observacion: 'Observación', piso: 'Estado del piso', nota: 'Nota',
    cambio_cabezas: 'Cambio de cabezas',
  })[e.tipo] ?? e.tipo;
}
