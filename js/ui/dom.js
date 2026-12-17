// Ayudas mínimas de DOM, para no repetir createElement por todos lados.

export const $  = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

export function el(etiqueta, props = {}, hijos = []) {
  const n = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'clase') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'texto') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) n.setAttribute(k, v);
  }
  for (const h of [].concat(hijos)) {
    if (h == null) continue;
    n.append(typeof h === 'string' ? document.createTextNode(h) : h);
  }
  return n;
}

export function vaciar(nodo) { while (nodo.firstChild) nodo.removeChild(nodo.firstChild); }

/** Escapa texto que venga del usuario antes de meterlo en innerHTML. */
export function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function nro(valor, decimales = 1) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
  return Number(valor).toLocaleString('es-AR', {
    minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export function fecha(iso) {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function hoy() { return new Date().toISOString().slice(0, 10); }

/** Diálogo con contenido y botones. Devuelve una promesa con el resultado. */
export function dialogo({ titulo, contenido, aceptar = 'Guardar', cancelar = 'Cancelar', alAceptar }) {
  const d = el('dialog');
  const cuerpo = el('div', { clase: 'contenido' }, contenido);
  const btnOk = el('button', { clase: 'btn principal', type: 'button', texto: aceptar });
  const btnNo = el('button', { clase: 'btn', type: 'button', texto: cancelar });
  d.append(
    el('div', { clase: 'cabeza' }, el('h2', { texto: titulo })),
    cuerpo,
    el('div', { clase: 'pie' }, [btnNo, btnOk]));
  document.body.append(d);
  d.showModal();

  return new Promise(resolver => {
    const cerrar = valor => { d.close(); d.remove(); resolver(valor); };
    btnNo.addEventListener('click', () => cerrar(null));
    d.addEventListener('cancel', e => { e.preventDefault(); cerrar(null); });
    btnOk.addEventListener('click', async () => {
      btnOk.disabled = true;
      try {
        const v = alAceptar ? await alAceptar(cuerpo) : true;
        if (v === false) { btnOk.disabled = false; return; }   // validación falló
        cerrar(v);
      } catch (e) {
        btnOk.disabled = false;
        avisar(cuerpo, e.message || String(e), true);
      }
    });
  });
}

export function avisar(donde, mensaje, esError = false) {
  const previo = donde.querySelector('.aviso');
  if (previo) previo.remove();
  donde.prepend(el('div', { clase: `aviso${esError ? ' error' : ''}`, texto: mensaje }));
}
