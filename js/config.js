// Credenciales de Supabase. El paso a paso está en docs/puesta-en-marcha.md.
//
// 1) La dirección del proyecto: Settings → Data API → "Project URL". Tiene la
//    forma https://abcdefghijk.supabase.co y NO lleva nada después de .co.
//    Si pegás de más (la ruta /rest/v1, una barra al final, o el enlace del
//    panel supabase.com/dashboard/...), esta misma línea lo corrige sola.
//
// 2) La clave: Settings → API Keys → "publishable key", que empieza con
//    sb_publishable_. Es la que reemplaza a la vieja clave anon: tiene los
//    mismos permisos bajos y respeta igual las políticas de seguridad. Si tu
//    proyecto todavía muestra la anon (un texto largo que empieza con eyJ)
//    también funciona, pero Supabase la está dando de baja.
//
//    La que NUNCA va acá es la clave secreta (sb_secret_ o service_role): esa
//    saltea todas las políticas de seguridad. La app se niega a arrancar si la
//    detecta.

const URL_CRUDA = 'https://ktxuygzzrhodsyzbbfbn.supabase.co';
const CLAVE_CRUDA = 'sb_publishable_R1RtaoG5aFGGLMNk1pOU2g_gvuUY2oX';

// Versión del catálogo en caché. Subila si cambiás 03-catalogo.sql para que
// los dispositivos vuelvan a bajarlo.
export const VERSION_CATALOGO = 1;

// --- Normalización: acepta la dirección como venga pegada -------------------

function limpiar(valor) {
  return String(valor ?? '').trim().replace(/^["'`]+|["'`]+$/g, '').trim();
}

/** Reduce cualquier forma de la dirección a https://<proyecto>.supabase.co */
export function normalizarUrl(valor) {
  let v = limpiar(valor);
  if (!v) return '';
  // Enlace del panel: https://supabase.com/dashboard/project/<ref>/settings/...
  const panel = v.match(/supabase\.(?:com|co)\/dashboard\/project\/([a-z0-9]{8,})/i);
  if (panel) return `https://${panel[1]}.supabase.co`;
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    // .origin descarta la ruta (/rest/v1, /auth/v1), la barra final,
    // los parámetros y el fragmento.
    return new URL(v).origin;
  } catch {
    return '';
  }
}

export const SUPABASE_URL = normalizarUrl(URL_CRUDA);
export const SUPABASE_CLAVE = limpiar(CLAVE_CRUDA);

// --- Diagnóstico ------------------------------------------------------------

/** Devuelve null si está todo bien, o el motivo del problema. */
export function problemaConfiguracion() {
  if (!SUPABASE_URL || URL_CRUDA.includes('TU-PROYECTO')) {
    return 'Falta la dirección del proyecto de Supabase en js/config.js ' +
           '(SUPABASE_URL). Tiene que ser https://tu-proyecto.supabase.co';
  }
  if (!SUPABASE_CLAVE || SUPABASE_CLAVE.includes('TU-CLAVE')) {
    return 'Falta la clave pública de Supabase en js/config.js ' +
           '(SUPABASE_CLAVE). Es la que empieza con sb_publishable_';
  }
  if (/^sb_secret_/.test(SUPABASE_CLAVE)) {
    return 'En js/config.js pusiste la clave SECRETA. Esa saltea todas las ' +
           'políticas de seguridad y no puede ir en la app. Cambiala por la ' +
           'publishable key (sb_publishable_).';
  }
  if (/service_role/.test(SUPABASE_CLAVE)) {
    return 'En js/config.js pusiste una clave de service_role. Esa saltea ' +
           'todas las políticas de seguridad y no puede ir en la app. ' +
           'Cambiala por la publishable key (sb_publishable_).';
  }
  return null;
}

export const CONFIGURADO = problemaConfiguracion() === null;
