// Derivación del estado a partir del registro de eventos.
// Funciones puras, sin dependencias: lo que está acá es lo que decide qué
// parcela está ocupada, hace cuántos días y cuánto lleva descansando.

export function dias(desdeISO, hastaISO) {
  const a = new Date(String(desdeISO).slice(0, 10) + 'T00:00:00Z');
  const b = new Date(String(hastaISO).slice(0, 10) + 'T00:00:00Z');
  return Math.round((b - a) / 86400000);
}

/** Saca los eventos anulados y las anulaciones, y ordena por fecha. */
export function vigentes(eventos) {
  const anulados = new Set(
    eventos.filter(e => e.tipo === 'anulacion' && e.anula_evento_id).map(e => e.anula_evento_id));
  return eventos
    .filter(e => e.tipo !== 'anulacion' && !anulados.has(e.id))
    .sort((a, b) => (a.fecha === b.fecha
      ? String(a.creado_en ?? '').localeCompare(String(b.creado_en ?? ''))
      : String(a.fecha).localeCompare(String(b.fecha))));
}

/**
 * Aparea cada entrada con su salida. hasta = null quiere decir que el rodeo
 * todavía está adentro. Se aparea por parcela y rodeo a la vez, así dos rodeos
 * en la misma parcela no se mezclan.
 */
export function ocupaciones(eventos) {
  const movimientos = vigentes(eventos).filter(e => e.tipo === 'entrada' || e.tipo === 'salida');
  const abiertas = new Map();
  const salida = [];
  for (const e of movimientos) {
    const llave = `${e.parcela_id}|${e.rodeo_id}`;
    if (e.tipo === 'entrada') {
      if (!abiertas.has(llave)) abiertas.set(llave, e);
    } else {
      const entrada = abiertas.get(llave);
      if (entrada) {
        salida.push({ parcela_id: e.parcela_id, rodeo_id: e.rodeo_id,
                      desde: entrada.fecha, hasta: e.fecha });
        abiertas.delete(llave);
      }
    }
  }
  for (const entrada of abiertas.values()) {
    salida.push({ parcela_id: entrada.parcela_id, rodeo_id: entrada.rodeo_id,
                  desde: entrada.fecha, hasta: null });
  }
  return salida;
}

const VACIO = { estado: 'sin_registro', rodeos: [], fecha_ingreso: null,
                dias_ocupacion: null, ultima_salida: null, dias_descanso: null };

export function estadoParcela(eventos, parcelaId, hoyISO) {
  const propias = ocupaciones(eventos).filter(o => o.parcela_id === parcelaId);
  const abiertas = propias.filter(o => !o.hasta);
  const cerradas = propias.filter(o => o.hasta);

  if (abiertas.length) {
    const primera = abiertas.reduce((a, b) => (a.desde <= b.desde ? a : b));
    return {
      estado: 'en_pastoreo',
      rodeos: abiertas.map(o => o.rodeo_id),
      fecha_ingreso: primera.desde,
      dias_ocupacion: dias(primera.desde, hoyISO),
      ultima_salida: null,
      dias_descanso: null,
    };
  }
  if (cerradas.length) {
    const ultima = cerradas.reduce((a, b) => (a.hasta >= b.hasta ? a : b));
    return {
      estado: 'en_descanso',
      rodeos: [],
      fecha_ingreso: null,
      dias_ocupacion: null,
      ultima_salida: ultima.hasta,
      dias_descanso: dias(ultima.hasta, hoyISO),
    };
  }
  return { ...VACIO };
}

export function parcelaDeRodeo(eventos, rodeoId) {
  const abierta = ocupaciones(eventos).find(o => o.rodeo_id === rodeoId && !o.hasta);
  return abierta ? abierta.parcela_id : null;
}

export function ultimaOferta(eventos, parcelaId) {
  const ms = vigentes(eventos).filter(e => e.parcela_id === parcelaId && e.tipo === 'medicion_oferta');
  return ms.length ? ms[ms.length - 1] : null;
}
