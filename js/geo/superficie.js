// Geometría sobre GeoJSON en EPSG:4326. Sin dependencias.

// Radio medio terrestre. Es el que usan Turf y la mayoría de las herramientas,
// así que las superficies coinciden con ellas. Contra el cálculo elipsoidal de
// QGIS la diferencia es del orden del 0,3 %: en una parcela de 25 ha, menos de
// una décima de hectárea.
const R = 6371008.8;
const rad = g => g * Math.PI / 180;

/** Área de un anillo [[lon,lat],...] por exceso esférico, en m². */
function areaAnillo(anillo) {
  const n = anillo.length;
  if (n < 3) return 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const [lon1, lat1] = anillo[i];
    const [lon2, lat2] = anillo[(i + 1) % n];
    total += rad(lon2 - lon1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)));
  }
  return Math.abs(total * R * R / 2);
}

/** Devuelve los polígonos de una geometría o Feature como lista de anillos. */
export function poligonos(geo) {
  if (!geo) return [];
  const g = geo.type === 'Feature' ? geo.geometry : geo;
  if (!g) return [];
  if (g.type === 'Polygon') return [g.coordinates];
  if (g.type === 'MultiPolygon') return g.coordinates;
  return [];
}

/** Superficie en hectáreas, descontando los agujeros. */
export function hectareas(geo) {
  let m2 = 0;
  for (const poly of poligonos(geo)) {
    poly.forEach((anillo, i) => { m2 += (i === 0 ? 1 : -1) * areaAnillo(anillo); });
  }
  return m2 / 10000;
}

/** Centroide aproximado: promedio ponderado de los vértices del anillo exterior. */
export function centroide(geo) {
  const polys = poligonos(geo);
  if (polys.length) {
    const anillo = polys[0][0];
    let x = 0, y = 0;
    for (const [lon, lat] of anillo) { x += lon; y += lat; }
    return [x / anillo.length, y / anillo.length];
  }
  const g = geo?.type === 'Feature' ? geo.geometry : geo;
  if (g?.type === 'Point') return g.coordinates;
  if (g?.type === 'LineString') {
    const c = g.coordinates;
    return c[Math.floor(c.length / 2)];
  }
  return null;
}

/** Distancia en metros entre dos [lon,lat] (haversine). */
export function distancia(a, b) {
  if (!a || !b) return null;
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Largo total de una línea, en metros. */
export function longitud(geo) {
  const g = geo?.type === 'Feature' ? geo.geometry : geo;
  if (!g) return 0;
  const lineas = g.type === 'LineString' ? [g.coordinates]
               : g.type === 'MultiLineString' ? g.coordinates : [];
  let total = 0;
  for (const linea of lineas) {
    for (let i = 1; i < linea.length; i++) total += distancia(linea[i - 1], linea[i]);
  }
  return total;
}

/** ¿El punto [lon,lat] cae dentro de la geometría? (ray casting) */
export function dentro(punto, geo) {
  const [x, y] = punto;
  for (const poly of poligonos(geo)) {
    let adentro = false;
    poly.forEach((anillo, idx) => {
      let cruza = false;
      for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
        const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) cruza = !cruza;
      }
      if (idx === 0) adentro = cruza; else if (cruza) adentro = false;  // agujero
    });
    if (adentro) return true;
  }
  return false;
}

/** Caja envolvente [oeste, sur, este, norte]. */
export function caja(geo) {
  const g = geo?.type === 'Feature' ? geo.geometry : geo;
  if (!g) return null;
  let o = 180, s = 90, e = -180, n = -90, hay = false;
  const ver = c => { hay = true; o = Math.min(o, c[0]); e = Math.max(e, c[0]);
                     s = Math.min(s, c[1]); n = Math.max(n, c[1]); };
  const recorrer = c => Array.isArray(c[0]) ? c.forEach(recorrer) : ver(c);
  recorrer(g.coordinates);
  return hay ? [o, s, e, n] : null;
}
