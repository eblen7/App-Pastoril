// Altas y ediciones: establecimiento, lote, parcela, rodeo y elementos del mapa.

import { el, dialogo, avisar, hoy, nro } from './dom.js';
import { almacen } from '../core/almacen.js';
import { sync, nuevoId } from '../core/sync.js';
import { auth } from '../core/auth.js';
import { importar } from '../geo/importar.js';
import { hectareas } from '../geo/superficie.js';

const ZONAS = [
  ['semiarido',    'Semiárido central'],
  ['pampa_humeda', 'Pampa húmeda y subhúmeda'],
  ['centro_bsas',  'Centro de Buenos Aires'],
  ['otra',         'Otra'],
];
const ANIOS   = [['malo', 'Malo'], ['normal', 'Normal'], ['bueno', 'Bueno']];
const METODOS = [['rotativo', 'Rotativo'], ['franja', 'Franja diaria'], ['continuo', 'Continuo']];
const NIVELES = [['tradicional', 'Tradicional'], ['mejorado', 'Mejorado'], ['implantacion', 'Año de implantación']];

function campo(etiqueta, control) {
  return el('label', { clase: 'campo' }, [el('span', { texto: etiqueta }), control]);
}
function entrada(nombre, valor = '', tipo = 'text', extra = {}) {
  return el('input', { name: nombre, value: valor ?? '', type: tipo, ...extra });
}
function lista(nombre, opciones, valor) {
  const s = el('select', { name: nombre });
  for (const [v, t] of opciones) {
    s.append(el('option', { value: v, texto: t, ...(v === valor ? { selected: 'selected' } : {}) }));
  }
  return s;
}
const leer = (raiz, nombre) => raiz.querySelector(`[name="${nombre}"]`)?.value?.trim() ?? '';

// ----------------------------------------------------------- establecimiento
export async function formEstablecimiento(existente = null) {
  const contenido = [
    campo('Nombre', entrada('nombre', existente?.nombre)),
    campo('Zona', lista('zona', ZONAS, existente?.zona ?? 'semiarido')),
    campo('Año climático de la campaña', lista('anio', ANIOS, existente?.anio_climatico ?? 'normal')),
    campo('Notas', el('textarea', { name: 'notas', rows: 2 }, existente?.notas ?? '')),
  ];
  return dialogo({
    titulo: existente ? 'Editar establecimiento' : 'Nuevo establecimiento',
    contenido,
    alAceptar: async raiz => {
      const nombre = leer(raiz, 'nombre');
      if (!nombre) { avisar(raiz, 'Falta el nombre.', true); return false; }
      const fila = {
        id: existente?.id ?? nuevoId(),
        nombre,
        zona: leer(raiz, 'zona'),
        anio_climatico: leer(raiz, 'anio'),
        notas: leer(raiz, 'notas') || null,
        archivado: false,
        creado_por: existente?.creado_por ?? auth.usuario?.id ?? null,
      };
      await sync.guardar('establecimientos', fila);
      return fila;
    },
  });
}

// ---------------------------------------------------------------------- lote
export async function formLote(existente = null, geometria = null) {
  const especies = almacen.estado.catalogo?.especies ?? [];
  const opcEspecies = [['', 'Sin definir'],
    ...especies.sort((a, b) => a.orden - b.orden).map(e => [e.id, e.nombre_comun])];
  const geo = geometria ?? existente?.geometria ?? null;
  const ha  = geo ? hectareas(geo) : (existente?.superficie_ha ?? null);

  const contenido = [
    campo('Nombre', entrada('nombre', existente?.nombre)),
    campo('Especie forrajera', lista('especie', opcEspecies, existente?.especie_id ?? '')),
    el('p', { clase: 'aviso', texto: 'La especie se define en el lote: todas sus parcelas la comparten.' }),
    el('div', { clase: 'fila' }, [
      campo('Nivel de manejo', lista('nivel', NIVELES, existente?.nivel ?? 'tradicional')),
      campo('Método de pastoreo', lista('metodo', METODOS, existente?.metodo ?? 'rotativo')),
    ]),
    campo('Superficie (ha)', entrada('superficie', ha != null ? nro(ha, 2) : '', 'text',
      { placeholder: geo ? 'calculada del polígono' : '' })),
    campo('Notas', el('textarea', { name: 'notas', rows: 2 }, existente?.notas ?? '')),
  ];

  return dialogo({
    titulo: existente ? 'Editar lote' : 'Nuevo lote',
    contenido,
    alAceptar: async raiz => {
      const nombre = leer(raiz, 'nombre');
      if (!nombre) { avisar(raiz, 'Falta el nombre.', true); return false; }
      const escrita = leer(raiz, 'superficie').replace(/\./g, '').replace(',', '.');
      const supManual = escrita !== '' && Math.abs(Number(escrita) - (ha ?? -1)) > 0.005;
      const fila = {
        id: existente?.id ?? nuevoId(),
        establecimiento_id: almacen.estado.activo,
        nombre,
        especie_id: leer(raiz, 'especie') || null,
        nivel: leer(raiz, 'nivel'),
        metodo: leer(raiz, 'metodo'),
        geometria: geo,
        superficie_ha: escrita ? Number(escrita) : (ha ?? null),
        superficie_manual: supManual,
        notas: leer(raiz, 'notas') || null,
        archivado: false,
        actualizado_por: auth.usuario?.id ?? null,
      };
      await sync.guardar('lotes', fila);
      return fila;
    },
  });
}

// ------------------------------------------------------------------- parcela
export async function formParcela(loteId, existente = null, geometria = null) {
  const lotes = almacen.de('lotes');
  const geo = geometria ?? existente?.geometria ?? null;
  const ha  = geo ? hectareas(geo) : (existente?.superficie_ha ?? null);

  const contenido = [
    campo('Lote', lista('lote', lotes.map(l => [l.id, l.nombre]), existente?.lote_id ?? loteId)),
    campo('Nombre', entrada('nombre', existente?.nombre ?? '')),
    campo('Superficie (ha)', entrada('superficie', ha != null ? nro(ha, 2) : '')),
    campo('Método de pastoreo', lista('metodo',
      [['', 'Hereda del lote'], ...METODOS], existente?.metodo ?? '')),
    campo('Notas', el('textarea', { name: 'notas', rows: 2 }, existente?.notas ?? '')),
  ];

  return dialogo({
    titulo: existente ? 'Editar parcela' : 'Nueva parcela',
    contenido,
    alAceptar: async raiz => {
      const nombre = leer(raiz, 'nombre');
      const lote   = leer(raiz, 'lote');
      if (!nombre) { avisar(raiz, 'Falta el nombre.', true); return false; }
      if (!lote)   { avisar(raiz, 'Hay que crear un lote primero.', true); return false; }
      const escrita = leer(raiz, 'superficie').replace(/\./g, '').replace(',', '.');
      const fila = {
        id: existente?.id ?? nuevoId(),
        lote_id: lote,
        establecimiento_id: almacen.estado.activo,
        nombre,
        geometria: geo,
        superficie_ha: escrita ? Number(escrita) : (ha ?? null),
        superficie_manual: escrita !== '' && Math.abs(Number(escrita) - (ha ?? -1)) > 0.005,
        metodo: leer(raiz, 'metodo') || null,
        orden: existente?.orden ?? almacen.de('parcelas').filter(p => p.lote_id === lote).length + 1,
        activa: true,
        notas: leer(raiz, 'notas') || null,
        actualizado_por: auth.usuario?.id ?? null,
      };
      await sync.guardar('parcelas', fila);
      return fila;
    },
  });
}

// --------------------------------------------------------------------- rodeo
export async function formRodeo(existente = null) {
  const categorias = almacen.estado.catalogo?.categorias_animales ?? [];
  const opc = categorias.sort((a, b) => a.orden - b.orden)
    .map(c => [c.id, c.estado ? `${c.nombre} · ${c.estado}` : c.nombre]);
  const cat0 = categorias.find(c => c.id === (existente?.categoria_id ?? 'vaca_cria_vacia'));

  const contenido = [
    campo('Nombre', entrada('nombre', existente?.nombre)),
    campo('Categoría', lista('categoria', opc, existente?.categoria_id ?? 'vaca_cria_vacia')),
    el('div', { clase: 'fila' }, [
      campo('Cabezas', entrada('cabezas', existente?.cabezas ?? 0, 'number', { min: 0, step: 1 })),
      campo('Peso promedio (kg)', entrada('peso',
        existente?.peso_promedio_kg ?? cat0?.peso_defecto_kg ?? 420, 'number', { min: 1, step: 1 })),
    ]),
    el('div', { clase: 'fila' }, [
      campo('Ganancia objetivo (kg/día)', entrada('ganancia', existente?.ganancia_kg_dia ?? 0, 'number', { step: 0.05 })),
      campo('Color', entrada('color', existente?.color ?? '#e07b3c', 'color')),
    ]),
    el('label', { clase: 'campo' }, [
      el('input', { type: 'checkbox', name: 'ganancia_on',
        ...(existente?.aplicar_ganancia ?? true ? { checked: 'checked' } : {}) }),
      ' Actualizar el peso con la ganancia objetivo',
    ]),
    el('label', { clase: 'campo' }, [
      el('input', { type: 'checkbox', name: 'ternero',
        ...(existente?.sumar_ternero ? { checked: 'checked' } : {}) }),
      ' Sumar 19 % por el ternero al pie',
    ]),
  ];

  return dialogo({
    titulo: existente ? 'Editar rodeo' : 'Nuevo rodeo',
    contenido,
    alAceptar: async raiz => {
      const nombre = leer(raiz, 'nombre');
      if (!nombre) { avisar(raiz, 'Falta el nombre.', true); return false; }
      const fila = {
        id: existente?.id ?? nuevoId(),
        establecimiento_id: almacen.estado.activo,
        nombre,
        categoria_id: leer(raiz, 'categoria'),
        cabezas: Number(leer(raiz, 'cabezas') || 0),
        peso_promedio_kg: Number(leer(raiz, 'peso') || 420),
        peso_fecha: existente?.peso_fecha ?? hoy(),
        ganancia_kg_dia: Number(leer(raiz, 'ganancia') || 0),
        aplicar_ganancia: raiz.querySelector('[name="ganancia_on"]').checked,
        sumar_ternero: raiz.querySelector('[name="ternero"]').checked,
        color: leer(raiz, 'color') || '#e07b3c',
        archivado: false,
        actualizado_por: auth.usuario?.id ?? null,
      };
      await sync.guardar('rodeos', fila);
      return fila;
    },
  });
}

// ---------------------------------------------------------- elemento de mapa
const TIPOS_PUNTO = [['aguada', 'Aguada'], ['bebedero', 'Bebedero'],
                     ['tranquera', 'Tranquera'], ['manga_corral', 'Manga o corral']];
const TIPOS_LINEA = [['callejon', 'Callejón'], ['alambrado_fijo', 'Alambrado fijo'],
                     ['alambrado_electrico', 'Alambrado eléctrico']];
const FUENTES_AGUADA = [['molino', 'Molino'], ['perforacion', 'Perforación con bomba'],
                        ['represa', 'Represa'], ['tajamar', 'Tajamar'], ['arroyo', 'Arroyo o laguna']];

export async function formElemento(geometria, existente = null) {
  const esLinea = geometria?.type === 'LineString' || existente?.geometria?.type === 'LineString';
  const tipos = esLinea ? TIPOS_LINEA : TIPOS_PUNTO;
  const lotes = [['', 'Todo el establecimiento'], ...almacen.de('lotes').map(l => [l.id, l.nombre])];

  const contenido = [
    campo('Tipo', lista('tipo', tipos, existente?.tipo ?? tipos[0][0])),
    campo('Nombre', entrada('nombre', existente?.nombre ?? '')),
    campo('Lote', lista('lote', lotes, existente?.lote_id ?? '')),
    ...(esLinea ? [] : [campo('Fuente', lista('fuente', [['', 'Sin especificar'], ...FUENTES_AGUADA],
      existente?.datos?.fuente ?? ''))]),
    campo('Notas', el('textarea', { name: 'notas', rows: 2 }, existente?.notas ?? '')),
  ];

  return dialogo({
    titulo: existente ? 'Editar elemento' : (esLinea ? 'Nuevo callejón o alambrado' : 'Nueva aguada o punto'),
    contenido,
    alAceptar: async raiz => {
      const fila = {
        id: existente?.id ?? nuevoId(),
        establecimiento_id: almacen.estado.activo,
        lote_id: leer(raiz, 'lote') || null,
        tipo: leer(raiz, 'tipo'),
        nombre: leer(raiz, 'nombre') || null,
        geometria: geometria ?? existente.geometria,
        datos: esLinea ? (existente?.datos ?? {}) : { ...(existente?.datos ?? {}), fuente: leer(raiz, 'fuente') || null },
        activo: true,
        notas: leer(raiz, 'notas') || null,
        actualizado_por: auth.usuario?.id ?? null,
      };
      await sync.guardar('elementos', fila);
      return fila;
    },
  });
}

// ----------------------------------------------------------------- importar
export async function formImportar() {
  const archivo = el('input', { type: 'file', name: 'archivo', accept: '.geojson,.json,.kml' });
  const destino = lista('destino', [['lotes', 'Como lotes'], ['parcelas', 'Como parcelas']], 'lotes');
  const loteDest = lista('lote', [['', '—'], ...almacen.de('lotes').map(l => [l.id, l.nombre])], '');
  const vista = el('div', { clase: 'detalle' });
  let piezas = [];

  archivo.addEventListener('change', async () => {
    const f = archivo.files[0];
    if (!f) return;
    try {
      piezas = importar(f.name, await f.text());
      vista.innerHTML = piezas.length
        ? `<strong>${piezas.length}</strong> geometría(s): ` +
          piezas.slice(0, 8).map(p => `${p.nombre} (${nro(p.hectareas, 1)} ha)`).join(', ') +
          (piezas.length > 8 ? '…' : '')
        : 'El archivo no trajo ninguna geometría.';
    } catch (e) {
      piezas = [];
      vista.textContent = 'No se pudo leer: ' + e.message;
    }
  });

  return dialogo({
    titulo: 'Importar GeoJSON o KML',
    aceptar: 'Importar',
    contenido: [
      campo('Archivo', archivo),
      campo('Crear', destino),
      campo('Dentro del lote (solo si creás parcelas)', loteDest),
      vista,
      el('p', { clase: 'aviso', texto: 'Los archivos de Auravant y QGIS vienen en estos formatos. Si el KML trae varias geometrías en un mismo marcador, se importan juntas.' }),
    ],
    alAceptar: async raiz => {
      if (!piezas.length) { avisar(raiz, 'Todavía no hay nada para importar.', true); return false; }
      const comoLotes = leer(raiz, 'destino') === 'lotes';
      const lote = leer(raiz, 'lote');
      if (!comoLotes && !lote) { avisar(raiz, 'Elegí en qué lote van las parcelas.', true); return false; }

      for (const p of piezas) {
        const base = {
          id: nuevoId(),
          establecimiento_id: almacen.estado.activo,
          nombre: p.nombre,
          geometria: p.geometria,
          superficie_ha: p.hectareas || null,
          superficie_manual: false,
          notas: null,
          actualizado_por: auth.usuario?.id ?? null,
        };
        if (comoLotes) {
          await sync.guardar('lotes', { ...base, especie_id: null, nivel: 'tradicional',
                                        metodo: 'rotativo', archivado: false });
        } else {
          await sync.guardar('parcelas', { ...base, lote_id: lote, metodo: null,
                                           orden: 0, activa: true });
        }
      }
      return piezas.length;
    },
  });
}
