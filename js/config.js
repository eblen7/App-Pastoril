// Credenciales de Supabase. El paso a paso está en docs/configurar-supabase.md.
//
// La clave va en Settings → API Keys del panel de Supabase. Usá la
// "publishable key", que empieza con sb_publishable_. Es la que reemplaza a la
// vieja clave anon: tiene los mismos permisos bajos y respeta igual las
// políticas de seguridad. Si tu proyecto todavía muestra la anon (un texto
// largo que empieza con eyJ) también funciona, pero Supabase la está dando de
// baja, así que conviene la nueva.
//
// La que NUNCA va acá es la clave secreta (sb_secret_ o service_role): esa
// saltea todas las políticas de seguridad.

export const SUPABASE_URL = 'https://ktxuygzzrhodsyzbbfbn.supabase.co/rest/v1/';
export const SUPABASE_CLAVE = 'sb_publishable_R1RtaoG5aFGGLMNk1pOU2g_gvuUY2oX';

// Versión del catálogo en caché. Subila si cambiás 03-catalogo.sql para que
// los dispositivos vuelvan a bajarlo.
export const VERSION_CATALOGO = 1;

export const CONFIGURADO =
  !SUPABASE_URL.includes('TU-PROYECTO') && !SUPABASE_CLAVE.includes('TU-CLAVE');
