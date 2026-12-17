// Lista de parcelas ordenada por urgencia. Es la pantalla principal en celular.

import { el, nro, fecha } from './dom.js';
import { almacen } from '../core/almacen.js';
import { eventos } from '../core/eventos.js';

const ORDEN = { en_pastoreo: 0, en_descanso: 1, sin_registro: 2 };

export function vistaLista(alElegir) {
  const parcelas = almacen.de('parcelas').filter(p => p.activa);
  if (!parcelas.length) {
    return el('p', { clase: 'detalle', texto: 'Todavía no hay parcelas. Dibujá una sobre el mapa o importá un archivo.' });
  }

  const filas = parcelas.map(p => ({ p, est: eventos.estadoParcela(p.id) }));
  filas.sort((a, b) => {
    const d = ORDEN[a.est.estado] - ORDEN[b.est.estado];
    if (d) return d;
    if (a.est.estado === 'en_pastoreo') return b.est.dias_ocupacion - a.est.dias_ocupacion;
    if (a.est.estado === 'en_descanso') return b.est.dias_descanso - a.est.dias_descanso;
    return a.p.nombre.localeCompare(b.p.nombre);
  });

  const ul = el('ul', { clase: 'lista' });
  for (const { p, est } of filas) {
    const lote = almacen.porId('lotes', p.lote_id);
    const rodeos = est.rodeos.map(id => almacen.porId('rodeos', id)).filter(Boolean);
    const detalle =
      est.estado === 'en_pastoreo'
        ? `${rodeos.map(r => r.nombre).join(', ') || 'Rodeo'} · ${est.dias_ocupacion} día(s) adentro`
        : est.estado === 'en_descanso'
          ? `Descansando hace ${est.dias_descanso} día(s) · salió el ${fecha(est.ultima_salida)}`
          : 'Sin movimientos registrados';

    ul.append(el('li', { onclick: () => alElegir(p.id) }, [
      el('div', { clase: 'titulo' }, [
        el('strong', { texto: p.nombre }),
        el('span', { clase: `chip ${est.estado}`,
          texto: est.estado === 'en_pastoreo' ? 'En pastoreo'
               : est.estado === 'en_descanso' ? 'Descanso' : 'Sin uso' }),
      ]),
      el('div', { clase: 'detalle', texto: `${lote?.nombre ?? '—'} · ${nro(p.superficie_ha, 1)} ha` }),
      el('div', { clase: 'detalle', texto: detalle }),
    ]));
  }
  return ul;
}
