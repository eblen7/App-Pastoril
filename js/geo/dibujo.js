// Editor de polígonos propio. Leaflet.draw y Geoman son UMD y no encajan con
// los módulos ES que usa el proyecto, así que el dibujo se resuelve acá.
//
//   dibujar()  click agrega vértice · doble click o Enter cierra · Esc cancela
//              click derecho borra el último
//   editar()   arrastrar un vértice lo mueve · arrastrar un punto intermedio
//              inserta uno nuevo · doble click sobre un vértice lo borra

import { hectareas } from './superficie.js';

const ESTILO_GUIA   = { color: '#6fd0a0', weight: 2, dashArray: '5 5' };
const ESTILO_FORMA  = { color: '#6fd0a0', weight: 2, fillOpacity: 0.2 };

export class EditorPoligono {
  constructor(L, mapa) {
    this.L = L;
    this.mapa = mapa;
    this.capa = L.layerGroup().addTo(mapa);
    this.activo = false;
    this._limpiarEstado();
  }

  _limpiarEstado() {
    this.puntos = [];
    this.guia = null;
    this.forma = null;
    this.manijas = [];
    this.alCambiar = null;
    this._resolver = null;
  }

  // ----------------------------------------------------------- dibujo nuevo
  dibujar({ alCambiar } = {}) {
    this.cancelar();
    this.activo = true;
    this.alCambiar = alCambiar;
    this.mapa.getContainer().style.cursor = 'crosshair';

    this._clic   = e => this._agregarPunto(e.latlng);
    this._mover  = e => this._previsualizar(e.latlng);
    this._doble  = () => this.terminar();
    this._menu   = e => { e.originalEvent.preventDefault(); this.deshacer(); };
    this._tecla  = e => {
      if (e.key === 'Enter') this.terminar();
      if (e.key === 'Escape') this.cancelar();
      if (e.key === 'Backspace') this.deshacer();
    };

    this.mapa.on('click', this._clic);
    this.mapa.on('mousemove', this._mover);
    this.mapa.on('dblclick', this._doble);
    this.mapa.on('contextmenu', this._menu);
    this.mapa.doubleClickZoom.disable();
    document.addEventListener('keydown', this._tecla);

    return new Promise(res => { this._resolver = res; });
  }

  _agregarPunto(latlng) {
    this.puntos.push(latlng);
    this._redibujar();
  }

  deshacer() {
    if (!this.activo || !this.puntos.length) return;
    this.puntos.pop();
    this._redibujar();
  }

  _previsualizar(latlng) {
    if (!this.puntos.length) return;
    const trazo = [...this.puntos, latlng];
    if (!this.guia) this.guia = this.L.polyline(trazo, ESTILO_GUIA).addTo(this.capa);
    else this.guia.setLatLngs(trazo);
  }

  _redibujar() {
    if (this.puntos.length >= 3) {
      if (!this.forma) this.forma = this.L.polygon(this.puntos, ESTILO_FORMA).addTo(this.capa);
      else this.forma.setLatLngs(this.puntos);
    } else if (this.forma) {
      this.capa.removeLayer(this.forma);
      this.forma = null;
    }
    this._avisar();
  }

  _avisar() {
    if (!this.alCambiar) return;
    const geo = this.puntos.length >= 3 ? this.aGeoJSON() : null;
    this.alCambiar({
      vertices: this.puntos.length,
      hectareas: geo ? hectareas(geo) : 0,
    });
  }

  terminar() {
    if (!this.activo) return;
    if (this.puntos.length < 3) return;          // todavía no es un polígono
    const geo = this.aGeoJSON();
    const res = this._resolver;
    this._apagar();
    this.limpiar();
    if (res) res(geo);
  }

  cancelar() {
    const res = this._resolver;
    this._apagar();
    this.limpiar();
    if (res) res(null);
  }

  _apagar() {
    if (!this.activo) return;
    this.activo = false;
    this.mapa.off('click', this._clic);
    this.mapa.off('mousemove', this._mover);
    this.mapa.off('dblclick', this._doble);
    this.mapa.off('contextmenu', this._menu);
    document.removeEventListener('keydown', this._tecla);
    this.mapa.doubleClickZoom.enable();
    this.mapa.getContainer().style.cursor = '';
  }

  // ------------------------------------------------------- edición de uno ya hecho
  editar(geometria, { alCambiar } = {}) {
    this.cancelar();
    this.alCambiar = alCambiar;
    const anillo = (geometria.type === 'Polygon' ? geometria.coordinates
                   : geometria.coordinates[0])[0];
    // GeoJSON viene cerrado; para editar se saca el punto repetido del final.
    const sinCierre = anillo.slice(0, -1);
    this.puntos = sinCierre.map(([lon, lat]) => this.L.latLng(lat, lon));
    this.forma = this.L.polygon(this.puntos, ESTILO_FORMA).addTo(this.capa);
    this._manijas();
    this._avisar();
    return new Promise(res => { this._resolver = res; });
  }

  _manijas() {
    for (const m of this.manijas) this.capa.removeLayer(m);
    this.manijas = [];

    this.puntos.forEach((p, i) => {
      const v = this.L.marker(p, {
        draggable: true,
        icon: this.L.divIcon({ className: 'manija', iconSize: [14, 14] }),
      }).addTo(this.capa);
      v.on('drag', e => { this.puntos[i] = e.target.getLatLng(); this.forma.setLatLngs(this.puntos); this._avisar(); });
      v.on('dragend', () => this._manijas());
      v.on('dblclick', e => {
        this.L.DomEvent.stop(e);
        if (this.puntos.length <= 3) return;     // no bajar de un triángulo
        this.puntos.splice(i, 1);
        this.forma.setLatLngs(this.puntos);
        this._manijas();
        this._avisar();
      });
      this.manijas.push(v);

      const sig = this.puntos[(i + 1) % this.puntos.length];
      const medio = this.L.latLng((p.lat + sig.lat) / 2, (p.lng + sig.lng) / 2);
      const m = this.L.marker(medio, {
        draggable: true,
        icon: this.L.divIcon({ className: 'manija intermedia', iconSize: [10, 10] }),
      }).addTo(this.capa);
      m.on('dragstart', () => { this.puntos.splice(i + 1, 0, m.getLatLng()); });
      m.on('drag', e => {
        this.puntos[i + 1] = e.target.getLatLng();
        this.forma.setLatLngs(this.puntos);
        this._avisar();
      });
      m.on('dragend', () => this._manijas());
      this.manijas.push(m);
    });
  }

  guardarEdicion() {
    const geo = this.puntos.length >= 3 ? this.aGeoJSON() : null;
    const res = this._resolver;
    this.limpiar();
    if (res) res(geo);
  }

  // ------------------------------------------------------------------ varios
  aGeoJSON() {
    const anillo = this.puntos.map(p => [p.lng, p.lat]);
    if (anillo.length) anillo.push([anillo[0][0], anillo[0][1]]);
    return { type: 'Polygon', coordinates: [anillo] };
  }

  limpiar() {
    this.capa.clearLayers();
    this._limpiarEstado();
  }

  destruir() {
    this.cancelar();
    this.mapa.removeLayer(this.capa);
  }
}
