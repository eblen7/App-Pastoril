// Los marcadores, en línea, para no pagar una petición por ícono y para que
// hereden el color con currentColor. Los originales están en datos/iconos/.

export const SVG = {
  'pin-rodeo': "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" role=\"img\" aria-label=\"Rodeo\"><title>Rodeo</title><defs><mask id=\"calado-rodeo\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"24\" height=\"24\"><rect width=\"24\" height=\"24\" fill=\"#fff\"/><g fill=\"#000\" transform=\"translate(12 9.3) scale(0.5) translate(-12 -12)\"><path d=\"M8.3 6.9h7.4c.8 0 1.3.6 1.3 1.3v3.9l-2.8 6c-.2.4-.6.7-1.1.7h-2.2c-.5 0-.9-.3-1.1-.7l-2.8-6V8.2c0-.7.5-1.3 1.3-1.3z\"/> <path d=\"M7 7.3C5.3 7 3.8 6.1 2.7 4.5 2 6.3 2.8 8.2 4.3 9.2c.8.5 1.7.8 2.7.8z\"/> <path d=\"M17 7.3c1.7-.3 3.2-1.2 4.3-2.8.7 1.8-.1 3.7-1.6 4.7-.8.5-1.7.8-2.7.8z\"/></g></mask></defs><path d=\"M12 1.4c-4.35 0-7.9 3.55-7.9 7.9 0 5.7 7.9 13.5 7.9 13.5s7.9-7.8 7.9-13.5c0-4.35-3.55-7.9-7.9-7.9z\" fill=\"currentColor\" mask=\"url(#calado-rodeo)\" stroke=\"#000\" stroke-opacity=\".35\" stroke-width=\".9\" stroke-linejoin=\"round\"/></svg>",
  'pin-rodeo-lejos': "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" role=\"img\" aria-label=\"Rodeo\"><title>Rodeo</title><defs><mask id=\"p-rodeo\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"24\" height=\"24\"><rect width=\"24\" height=\"24\" fill=\"#fff\"/><circle cx=\"12\" cy=\"9.3\" r=\"2.9\" fill=\"#000\"/></mask></defs><path d=\"M12 1.4c-4.35 0-7.9 3.55-7.9 7.9 0 5.7 7.9 13.5 7.9 13.5s7.9-7.8 7.9-13.5c0-4.35-3.55-7.9-7.9-7.9z\" fill=\"currentColor\" mask=\"url(#p-rodeo)\" stroke=\"#000\" stroke-opacity=\".35\" stroke-width=\".9\" stroke-linejoin=\"round\"/></svg>",
  'aguada': "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" role=\"img\" aria-label=\"Aguada\"><title>Aguada</title><defs><mask id=\"cal-aguada\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"24\" height=\"24\"><rect width=\"24\" height=\"24\" fill=\"#fff\"/><g fill=\"#000\" transform=\"translate(12 9.9) scale(.5) translate(-12 -12)\"><path fill-rule=\"evenodd\" d=\"M9.8 2.2a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8zm0 4.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z\"/> <path d=\"M15.4 7.6 22.6 4.8v5.6l-7.2-2.8z\"/> <path d=\"M8.3 13.2h3l2.3 8.2H6z\"/></g></mask></defs><path d=\"M5.4 2.6h13.2a2.6 2.6 0 0 1 2.6 2.6v9.5a2.6 2.6 0 0 1-2.6 2.6h-3.7L12 22.4l-2.9-5.1H5.4a2.6 2.6 0 0 1-2.6-2.6V5.2a2.6 2.6 0 0 1 2.6-2.6z\" fill=\"currentColor\" mask=\"url(#cal-aguada)\" stroke=\"#000\" stroke-opacity=\".35\" stroke-width=\".9\" stroke-linejoin=\"round\"/></svg>",
  'aguada-lejos': "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" role=\"img\" aria-label=\"Aguada\"><title>Aguada</title><defs><mask id=\"cal-aguada-lejos\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"24\" height=\"24\"><rect width=\"24\" height=\"24\" fill=\"#fff\"/><circle cx=\"12\" cy=\"9.9\" r=\"2.9\" fill=\"#000\"/></mask></defs><path d=\"M5.4 2.6h13.2a2.6 2.6 0 0 1 2.6 2.6v9.5a2.6 2.6 0 0 1-2.6 2.6h-3.7L12 22.4l-2.9-5.1H5.4a2.6 2.6 0 0 1-2.6-2.6V5.2a2.6 2.6 0 0 1 2.6-2.6z\" fill=\"currentColor\" mask=\"url(#cal-aguada-lejos)\" stroke=\"#000\" stroke-opacity=\".35\" stroke-width=\".9\" stroke-linejoin=\"round\"/></svg>"
};

export const COLORES = {
  rodeo: '#e07b3c',
  aguada: '#5fb4e0',
  callejon: '#e8c76a',
  parcela: {
    en_pastoreo: '#2f6b4f',
    en_descanso: '#8a6f2a',
    disponible: '#4a5560',
    sin_registro: '#4a5560',
  },
  borde: '#0f1714',
};

/** Abajo de este alto en píxeles se usa la versión sin símbolo. */
export const UMBRAL_SIMPLE = 20;

/**
 * Devuelve el HTML de un marcador ya coloreado.
 * @param {'rodeo'|'aguada'} tipo
 * @param {number} alto en píxeles
 * @param {string} color  si no se pasa, el del tipo
 */
export function marcador(tipo, alto = 28, color = null) {
  const simple = alto < UMBRAL_SIMPLE;
  const clave = tipo === 'rodeo'
    ? (simple ? 'pin-rodeo-lejos' : 'pin-rodeo')
    : (simple ? 'aguada-lejos' : 'aguada');
  const tinte = color || COLORES[tipo];
  return `<span style="display:block;width:${alto}px;height:${alto}px;color:${tinte}">`
       + SVG[clave] + '</span>';
}

/** Icono de Leaflet anclado en la punta de abajo. */
export function iconoLeaflet(L, tipo, alto = 28, color = null) {
  return L.divIcon({
    className: 'marcador',
    html: marcador(tipo, alto, color),
    iconSize: [alto, alto],
    iconAnchor: [alto / 2, alto],      // la punta, no el centro
    popupAnchor: [0, -alto + 4],
  });
}
