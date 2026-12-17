// Arranque y pegamento entre las piezas.

import L from 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/+esm';
import { CONFIGURADO, problemaConfiguracion } from './config.js';
import { auth } from './core/auth.js';
import { almacen } from './core/almacen.js';
import { sync, nuevoId } from './core/sync.js';
import { outbox } from './core/outbox.js';
import { eventos } from './core/eventos.js';
import { Mapa } from './geo/mapa.js';
import { EditorPoligono } from './geo/dibujo.js';
import { longitud } from './geo/superficie.js';
import { $, el, vaciar, dialogo, nro, hoy } from './ui/dom.js';
import { vistaLista } from './ui/vista-lista.js';
import { panelParcela } from './ui/panel-parcela.js';
import {
  formEstablecimiento, formLote, formParcela, formRodeo, formElemento, formImportar,
} from './ui/formularios.js';

let mapa = null;
let editor = null;
let seleccion = null;
let modoLista = window.matchMedia('(max-width: 860px)').matches;

// ------------------------------------------------------------------- arranque
async function arrancar() {
  tema(localStorage.getItem('tema') || 'oscuro');

  if (!CONFIGURADO) {
    const motivo = problemaConfiguracion();
    $('#ingreso').classList.remove('oculto');
    vaciar($('#ingreso'));
    $('#ingreso').append(el('form', {}, [
      el('h1', { texto: 'Falta configurar Supabase' }),
      el('p', { clase: 'detalle', texto: motivo }),
      el('p', { clase: 'detalle', texto: 'El paso a paso está en docs/puesta-en-marcha.md.' }),
    ]));
    return;
  }

  await auth.iniciar();
  auth.alCambiar(u => (u ? abrirApp() : mostrarIngreso()));
  auth.usuario ? abrirApp() : mostrarIngreso();
}

function tema(cual) {
  document.documentElement.dataset.tema = cual;
  localStorage.setItem('tema', cual);
  const b = $('#btn-tema');
  if (b) b.textContent = cual === 'oscuro' ? '☀' : '☾';
}

// -------------------------------------------------------------------- ingreso
function mostrarIngreso() {
  $('#app').classList.add('oculto');
  const caja = $('#ingreso');
  caja.classList.remove('oculto');
  vaciar(caja);

  const email = el('input', { type: 'email', name: 'email', autocomplete: 'email', required: 'required' });
  const clave = el('input', { type: 'password', name: 'clave', autocomplete: 'current-password', required: 'required' });
  const error = el('div', { clase: 'detalle' });

  const form = el('form', { onsubmit: async e => {
    e.preventDefault();
    error.textContent = 'Ingresando…';
    try { await auth.ingresar(email.value.trim(), clave.value); }
    catch (err) { error.textContent = traducirError(err); }
  } }, [
    el('h1', { texto: 'Manejo pastoril' }),
    el('label', { clase: 'campo' }, [el('span', { texto: 'Correo' }), email]),
    el('label', { clase: 'campo' }, [el('span', { texto: 'Contraseña' }), clave]),
    el('button', { clase: 'btn principal', type: 'submit', texto: 'Ingresar', style: 'width:100%' }),
    error,
    el('button', { clase: 'btn chico', type: 'button', texto: 'Crear una cuenta', style: 'margin-top:10px',
      onclick: async () => {
        if (!email.value || !clave.value) { error.textContent = 'Completá correo y contraseña.'; return; }
        error.textContent = 'Creando la cuenta…';
        try {
          const correo = email.value.trim();
          const datos = await auth.registrar(correo, clave.value);
          // signUp devuelve sesión solo si el proyecto NO pide confirmación.
          // Si la devuelve, onAuthStateChange ya abre la app; si no, hay que
          // decirle al usuario exactamente qué le falta hacer.
          if (datos?.session) {
            error.textContent = 'Cuenta creada. Entrando…';
          } else {
            error.textContent =
              `Cuenta creada. Tu proyecto pide confirmación: te mandamos un correo a ${correo}. ` +
              'Abrilo, tocá el enlace y después ingresá acá con esos mismos datos.';
          }
        } catch (err) { error.textContent = traducirError(err); }
      } }),
  ]);
  caja.append(form);
}

function traducirError(err) {
  const m = String(err?.message || err);
  if (m.includes('not confirmed') || m.includes('email_not_confirmed')) {
    return 'La cuenta existe pero el correo no está confirmado. Abrí el correo ' +
           'de confirmación, o desactivá "Confirm email" en Supabase y confirmá ' +
           'esta cuenta (está en docs/puesta-en-marcha.md).';
  }
  if (m.includes('Invalid login')) return 'Correo o contraseña incorrectos.';
  if (m.includes('already registered')) return 'Ese correo ya tiene cuenta.';
  if (m.includes('Password should be')) return 'La contraseña es demasiado corta.';
  if (m.includes('fetch')) return 'No se pudo conectar. Revisá la señal.';
  return m;
}

// ----------------------------------------------------------------------- app
async function abrirApp() {
  $('#ingreso').classList.add('oculto');
  $('#app').classList.remove('oculto');

  if (!mapa) {
    mapa = new Mapa(L, $('#mapa'));
    editor = new EditorPoligono(L, mapa.mapa);
    mapa.alElegirParcela = id => seleccionar(id);
    mapa.alElegirElemento = async id => {
      const e = almacen.porId('elementos', id);
      if (e) { await formElemento(e.geometria, e); refrescar(); }
    };
    mapa.mapa.on('zoomend', () => { mapa.dibujarElementos(); mapa.dibujarMarcadoresRodeo(); });
    mapa.mapa.on('moveend', () => mapa.dibujarElementos());
    cablearBarra();
  }

  almacen.suscribir(pintar);
  await sync.cargarCatalogo();
  const ests = await sync.cargarEstablecimientos();
  outbox.contar();

  if (!ests.length) {
    const nuevo = await formEstablecimiento();
    if (nuevo) await sync.cargarEstablecimientos();
  }
  const guardado = localStorage.getItem('establecimiento');
  const elegido = almacen.estado.establecimientos.find(e => e.id === guardado)
               ?? almacen.estado.establecimientos[0];
  if (elegido) await elegirEstablecimiento(elegido.id);

  setTimeout(() => mapa.mapa.invalidateSize(), 60);
}

async function elegirEstablecimiento(id) {
  localStorage.setItem('establecimiento', id);
  seleccion = null;
  await sync.abrirEstablecimiento(id);
  mapa.dibujarTodo();
  mapa.encuadrar();
}

// -------------------------------------------------------------------- barra
function cablearBarra() {
  $('#sel-establecimiento').addEventListener('change', e => elegirEstablecimiento(e.target.value));
  $('#btn-tema').addEventListener('click', () =>
    tema(document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'));
  $('#btn-salir').addEventListener('click', () => auth.salir());
  $('#btn-base').addEventListener('click', () => {
    const orden = ['satelital', 'oscuro', 'calles'];
    const i = orden.indexOf(mapa.baseActual);
    mapa.cambiarBase(orden[(i + 1) % orden.length]);
  });
  $('#btn-vista').addEventListener('click', () => { modoLista = !modoLista; pintar(); });

  $('#btn-nuevo-lote').addEventListener('click', () => dibujarYCrear('lote'));
  $('#btn-nueva-parcela').addEventListener('click', () => dibujarYCrear('parcela'));
  $('#btn-nueva-aguada').addEventListener('click', () => marcarPunto());
  $('#btn-nuevo-callejon').addEventListener('click', () => dibujarLinea());
  $('#btn-importar').addEventListener('click', async () => {
    const n = await formImportar();
    if (n) { mapa.dibujarTodo(); mapa.encuadrar(); }
  });
  $('#btn-nuevo-rodeo').addEventListener('click', async () => { await formRodeo(); refrescar(); });
  $('#btn-aqui').addEventListener('click', ubicarme);
  $('#btn-establecimiento').addEventListener('click', async () => {
    const e = almacen.porId('establecimientos', almacen.estado.activo);
    await formEstablecimiento(e);
    await sync.cargarEstablecimientos();
  });
}

// ------------------------------------------------------------------- dibujo
function ayuda(texto) {
  let n = $('#ayuda-dibujo');
  if (!texto) { if (n) n.remove(); return; }
  if (!n) {
    n = el('div', { clase: 'ayuda-dibujo', id: 'ayuda-dibujo' });
    $('.envoltorio-mapa').append(n);
  }
  n.textContent = texto;
}

async function dibujarYCrear(que) {
  if (que === 'parcela' && !almacen.de('lotes').length) {
    alert('Primero creá un lote: la parcela es una división suya.');
    return;
  }
  ayuda('Clic para cada vértice · doble clic o Enter para cerrar · Esc cancela');
  const geo = await editor.dibujar({
    alCambiar: ({ vertices, hectareas }) =>
      ayuda(vertices < 3
        ? `${vertices} vértice(s) · clic para seguir`
        : `${vertices} vértices · ${nro(hectareas, 2)} ha · doble clic o Enter para cerrar`),
  });
  ayuda(null);
  if (!geo) return;
  if (que === 'lote') await formLote(null, geo);
  else await formParcela(almacen.de('lotes')[0]?.id, null, geo);
  mapa.dibujarTodo();
}

async function redibujar(parcelaId) {
  const p = almacen.porId('parcelas', parcelaId);
  if (!p) return;
  ayuda('Arrastrá los vértices · Enter para guardar · Esc cancela');
  const guardar = e => {
    if (e.key === 'Enter') { document.removeEventListener('keydown', guardar); editor.guardarEdicion(); }
    if (e.key === 'Escape') { document.removeEventListener('keydown', guardar); editor.cancelar(); }
  };
  document.addEventListener('keydown', guardar);
  const geo = p.geometria ? await editor.editar(p.geometria) : await editor.dibujar();
  ayuda(null);
  if (geo) {
    const { hectareas } = await import('./geo/superficie.js');
    await sync.guardar('parcelas', { ...p, geometria: geo,
      superficie_ha: p.superficie_manual ? p.superficie_ha : hectareas(geo) });
    mapa.dibujarTodo();
  }
}

function marcarPunto() {
  ayuda('Tocá el mapa donde está la aguada · Esc cancela');
  const mapaL = mapa.mapa;
  const salir = () => { mapaL.off('click', alTocar); document.removeEventListener('keydown', alEsc); ayuda(null); };
  const alEsc = e => { if (e.key === 'Escape') salir(); };
  const alTocar = async e => {
    salir();
    await formElemento({ type: 'Point', coordinates: [e.latlng.lng, e.latlng.lat] });
    mapa.dibujarTodo();
  };
  mapaL.on('click', alTocar);
  document.addEventListener('keydown', alEsc);
}

async function dibujarLinea() {
  ayuda('Clic para cada quiebre del callejón · doble clic o Enter para terminar · Esc cancela');
  const geo = await editor.dibujar({
    alCambiar: ({ vertices }) => ayuda(`${vertices} punto(s) · doble clic o Enter para terminar`),
  });
  ayuda(null);
  if (!geo) return;
  // El editor devuelve un polígono cerrado; para una línea se saca el cierre.
  const puntos = geo.coordinates[0].slice(0, -1);
  if (puntos.length < 2) return;
  const linea = { type: 'LineString', coordinates: puntos };
  const creado = await formElemento(linea);
  if (creado) {
    await sync.guardar('elementos', { ...creado, longitud_m: Math.round(longitud(linea)) });
  }
  mapa.dibujarTodo();
}

function ubicarme() {
  if (!navigator.geolocation) { alert('Este dispositivo no da la ubicación.'); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    const punto = [pos.coords.longitude, pos.coords.latitude];
    mapa.mapa.setView([punto[1], punto[0]], 16);
    const p = mapa.parcelaEnPunto(punto);
    if (p) seleccionar(p.id);
    else alert('Estás fuera de las parcelas cargadas.');
  }, err => alert('No se pudo obtener la ubicación: ' + err.message), { enableHighAccuracy: true });
}

// ---------------------------------------------------------------- selección
function seleccionar(parcelaId) {
  seleccion = parcelaId;
  pintar();
}

async function moverRodeo(parcelaId) {
  const rodeos = almacen.de('rodeos');
  const sel = el('select', { name: 'rodeo' });
  for (const r of rodeos) {
    const donde = eventos.parcelaDeRodeo(r.id);
    const p = donde ? almacen.porId('parcelas', donde) : null;
    sel.append(el('option', { value: r.id,
      texto: `${r.nombre} (${r.cabezas} cab.)${p ? ' · hoy en ' + p.nombre : ' · sin ubicar'}` }));
  }
  const f = el('input', { type: 'date', name: 'fecha', value: hoy() });
  const destino = almacen.porId('parcelas', parcelaId);

  const ok = await dialogo({
    titulo: `Mover a ${destino?.nombre ?? 'la parcela'}`,
    aceptar: 'Mover',
    contenido: [
      el('label', { clase: 'campo' }, [el('span', { texto: 'Rodeo' }), sel]),
      el('label', { clase: 'campo' }, [el('span', { texto: 'Fecha real de entrada' }), f]),
      el('p', { clase: 'aviso', texto: 'Se registra la salida de donde esté y la entrada acá. Nada se sobreescribe: quedan los dos eventos.' }),
    ],
    alAceptar: async () => { await eventos.mover(sel.value, parcelaId, f.value); return true; },
  });
  if (ok) refrescar();
}

function refrescar() {
  mapa.dibujarTodo();
  pintar();
}

// -------------------------------------------------------------------- pintar
function pintar() {
  const e = almacen.estado;

  const sel = $('#sel-establecimiento');
  if (sel) {
    const actual = sel.value;
    vaciar(sel);
    for (const est of e.establecimientos) {
      sel.append(el('option', { value: est.id, texto: est.nombre,
        ...(est.id === e.activo ? { selected: 'selected' } : {}) }));
    }
    if (actual && actual !== e.activo) sel.value = e.activo ?? '';
  }

  const estado = $('#estado-conexion');
  if (estado) {
    estado.className = `estado ${e.conexion}`;
    const txt = e.conexion === 'en_linea' ? 'En línea'
              : e.conexion === 'sincronizando' ? 'Sincronizando'
              : 'Sin conexión';
    vaciar(estado);
    estado.append(el('span', { clase: 'punto' }),
      el('span', { texto: e.pendientes ? `${txt} · ${e.pendientes} pendiente(s)` : txt }));
  }

  // mapa o lista
  $('#mapa').classList.toggle('oculto', modoLista);
  const panel = $('#panel');
  vaciar(panel);

  if (modoLista) {
    panel.append(el('h2', { texto: 'Parcelas' }), vistaLista(seleccionar));
    if (seleccion) {
      panel.prepend(el('button', { clase: 'btn chico', texto: '← Volver a la lista',
        onclick: () => { seleccion = null; pintar(); } }));
      vaciar(panel);
      panel.append(
        el('button', { clase: 'btn chico', texto: '← Volver', onclick: () => { seleccion = null; pintar(); } }),
        panelParcela(seleccion, { moverRodeo, refrescar, redibujar,
          aguadaMasCercana: p => mapa.aguadaMasCercana(p) }));
    }
  } else if (seleccion) {
    panel.append(panelParcela(seleccion, { moverRodeo, refrescar, redibujar,
      aguadaMasCercana: p => mapa.aguadaMasCercana(p) }));
  } else {
    panel.append(
      el('h2', { texto: 'Parcelas' }),
      el('p', { clase: 'detalle', texto: 'Tocá una parcela en el mapa o elegila de la lista.' }),
      vistaLista(seleccionar));
  }
  if (mapa && !modoLista) setTimeout(() => mapa.mapa.invalidateSize(), 50);
}

arrancar();
