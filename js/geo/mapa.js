// El mapa: capas base, dibujo de lotes, parcelas, callejones y marcadores.

import { almacen } from '../core/almacen.js';
import { eventos } from '../core/eventos.js';
import { COLORES, iconoLeaflet } from '../ui/iconos.js';
import { centroide, caja, dentro, distancia } from './superficie.js';

export const BASES = {
  satelital: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    opciones: { maxZoom: 19, attribution: 'Imagen © Esri' },
    nombre: 'Satelital',
  },
  oscuro: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    opciones: { maxZoom: 20, attribution: '© OpenStreetMap, © CARTO' },
    nombre: 'Oscuro',
  },
  calles: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    opciones: { maxZoom: 19, attribution: '© OpenStreetMap' },
    nombre: 'Calles',
  },
};

export class Mapa {
  constructor(L, contenedor) {
    this.L = L;
    this.mapa = L.map(contenedor, {
      center: [-33.68, -65.46],      // Villa Mercedes, hasta que haya datos
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });
    L.control.zoom({ position: 'bottomright' }).addTo(this.mapa);

    this.base = null;
    this.cambiarBase('satelital');

    this.capaLotes     = L.layerGroup().addTo(this.mapa);
    this.capaParcelas  = L.layerGroup().addTo(this.mapa);
    this.capaCallejones= L.layerGroup().addTo(this.mapa);
    this.capaMarcadores= L.layerGroup().addTo(this.mapa);

    this.alElegirParcela = null;
    this.alElegirElemento = null;
  }

  cambiarBase(clave) {
    const b = BASES[clave] || BASES.satelital;
    if (this.base) this.mapa.removeLayer(this.base);
    this.base = this.L.tileLayer(b.url, b.opciones).addTo(this.mapa);
    this.baseActual = clave;
    if (this.capaLotes) this.base.bringToBack();
  }

  /** Alto del marcador según el zoom: abajo de 20 px cambia a la versión simple. */
  altoMarcador() {
    const z = this.mapa.getZoom();
    if (z >= 15) return 30;
    if (z >= 13) return 24;
    if (z >= 11) return 18;
    return 14;
  }

  dibujarTodo() {
    this.dibujarLotes();
    this.dibujarParcelas();
    this.dibujarElementos();
    this.dibujarMarcadoresRodeo();
  }

  dibujarLotes() {
    this.capaLotes.clearLayers();
    for (const lote of almacen.de('lotes')) {
      if (!lote.geometria) continue;
      this.L.geoJSON(lote.geometria, {
        style: { color: '#e8efe9', weight: 2, opacity: 0.75, fill: false, dashArray: '4 4' },
        interactive: false,
      }).addTo(this.capaLotes);
    }
  }

  dibujarParcelas() {
    this.capaParcelas.clearLayers();
    for (const p of almacen.de('parcelas')) {
      if (!p.geometria || !p.activa) continue;
      const est = eventos.estadoParcela(p.id);
      const capa = this.L.geoJSON(p.geometria, {
        style: {
          color: COLORES.borde,
          weight: 1.4,
          fillColor: COLORES.parcela[est.estado] || COLORES.parcela.disponible,
          fillOpacity: 0.55,
        },
      }).addTo(this.capaParcelas);
      capa.bindTooltip(p.nombre, { direction: 'center', className: 'rotulo-parcela' });
      capa.on('click', () => this.alElegirParcela && this.alElegirParcela(p.id));
    }
  }

  dibujarElementos() {
    this.capaCallejones.clearLayers();
    const alto = this.altoMarcador();

    for (const el of almacen.de('elementos')) {
      if (!el.geometria || !el.activo) continue;

      if (el.tipo === 'callejon' || el.tipo === 'alambrado_fijo' || el.tipo === 'alambrado_electrico') {
        const linea = this.L.geoJSON(el.geometria, {
          style: {
            color: COLORES.callejon,
            weight: el.tipo === 'callejon' ? 3.5 : 2,
            dashArray: el.tipo === 'callejon' ? '10 7' : '2 6',
            lineCap: 'round', lineJoin: 'round',
          },
        }).addTo(this.capaCallejones);
        linea.on('click', () => this.alElegirElemento && this.alElegirElemento(el.id));
        if (el.tipo === 'callejon') this._flechas(el.geometria);
      }
    }
  }

  /**
   * Flechas de sentido sobre el callejón. No se usa leaflet-polylinedecorator
   * porque es UMD: se calculan las posiciones en pantalla y se colocan
   * marcadores rotados, que es más corto que la dependencia.
   */
  _flechas(geometria, cada = 90) {
    const g = geometria.type === 'Feature' ? geometria.geometry : geometria;
    const lineas = g.type === 'LineString' ? [g.coordinates]
                 : g.type === 'MultiLineString' ? g.coordinates : [];

    for (const linea of lineas) {
      const pts = linea.map(([lon, lat]) => this.mapa.latLngToLayerPoint([lat, lon]));
      let sobrante = cada / 2;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const largo = Math.hypot(b.x - a.x, b.y - a.y);
        if (largo < 1) continue;
        const angulo = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        let d = sobrante;
        while (d <= largo) {
          const t = d / largo;
          const punto = this.mapa.layerPointToLatLng(
            this.L.point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
          this.L.marker(punto, {
            interactive: false,
            icon: this.L.divIcon({
              className: 'flecha-callejon',
              iconSize: [12, 12],
              html: `<svg viewBox="-6 -6 12 12" width="12" height="12" style="transform:rotate(${angulo}deg)">
                       <path d="M-2.4 -4.2 L4.2 0 L-2.4 4.2 Z" fill="${COLORES.callejon}"/></svg>`,
            }),
          }).addTo(this.capaCallejones);
          d += cada;
        }
        sobrante = d - largo;
      }
    }
  }

  dibujarMarcadoresRodeo() {
    this.capaMarcadores.clearLayers();
    const alto = this.altoMarcador();

    // Aguadas
    for (const el of almacen.de('elementos')) {
      if (el.tipo !== 'aguada' && el.tipo !== 'bebedero') continue;
      const c = centroide(el.geometria);
      if (!c) continue;
      const m = this.L.marker([c[1], c[0]], { icon: iconoLeaflet(this.L, 'aguada', alto) })
        .addTo(this.capaMarcadores);
      m.bindTooltip(el.nombre || 'Aguada');
      m.on('click', () => this.alElegirElemento && this.alElegirElemento(el.id));
    }

    // Rodeos, sobre la parcela que ocupan
    for (const rodeo of almacen.de('rodeos')) {
      const parcelaId = eventos.parcelaDeRodeo(rodeo.id);
      if (!parcelaId) continue;
      const parcela = almacen.porId('parcelas', parcelaId);
      if (!parcela?.geometria) continue;
      const c = centroide(parcela.geometria);
      if (!c) continue;
      const m = this.L.marker([c[1], c[0]], {
        icon: iconoLeaflet(this.L, 'rodeo', alto, rodeo.color),
      }).addTo(this.capaMarcadores);
      m.bindTooltip(`${rodeo.nombre} · ${rodeo.cabezas} cab.`);
      m.on('click', () => this.alElegirParcela && this.alElegirParcela(parcelaId));
    }
  }

  /** Encuadra todo lo que haya cargado. */
  encuadrar() {
    const geos = [...almacen.de('lotes'), ...almacen.de('parcelas')]
      .map(f => f.geometria).filter(Boolean);
    if (!geos.length) return;
    let o = 180, s = 90, e = -180, n = -90;
    for (const g of geos) {
      const c = caja(g);
      if (!c) continue;
      o = Math.min(o, c[0]); s = Math.min(s, c[1]);
      e = Math.max(e, c[2]); n = Math.max(n, c[3]);
    }
    if (o <= e) this.mapa.fitBounds([[s, o], [n, e]], { padding: [40, 40] });
  }

  /** Qué parcela contiene un punto [lon,lat]: para el botón "estoy acá". */
  parcelaEnPunto(punto) {
    for (const p of almacen.de('parcelas')) {
      if (p.geometria && dentro(punto, p.geometria)) return p;
    }
    return null;
  }

  /** Aguada más cercana a una parcela, con la distancia en metros. */
  aguadaMasCercana(parcela) {
    const c = centroide(parcela?.geometria);
    if (!c) return null;
    let mejor = null;
    for (const el of almacen.de('elementos')) {
      if (el.tipo !== 'aguada' && el.tipo !== 'bebedero') continue;
      const ca = centroide(el.geometria);
      if (!ca) continue;
      const d = distancia(c, ca);
      if (!mejor || d < mejor.metros) mejor = { elemento: el, metros: d };
    }
    return mejor;
  }
}
