import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_CLAVE, CONFIGURADO } from '../config.js';

export const supabase = CONFIGURADO
  ? createClient(SUPABASE_URL, SUPABASE_CLAVE, {
      auth: { persistSession: true, autoRefreshToken: true },
      realtime: { params: { eventsPerSecond: 5 } },
    })
  : null;

export { CONFIGURADO };
