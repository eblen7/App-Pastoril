import { supabase, CONFIGURADO } from './supabase.js';

let _usuario = null;
const oyentes = new Set();

function avisar() { for (const fn of oyentes) fn(_usuario); }

export const auth = {
  get usuario() { return _usuario; },

  alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },

  async iniciar() {
    if (!CONFIGURADO) return null;
    const { data } = await supabase.auth.getSession();
    _usuario = data.session?.user ?? null;
    supabase.auth.onAuthStateChange((_evento, sesion) => {
      _usuario = sesion?.user ?? null;
      avisar();
    });
    return _usuario;
  },

  async ingresar(email, clave) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: clave });
    if (error) throw error;
    _usuario = data.user;
    avisar();
    return _usuario;
  },

  async registrar(email, clave, nombre) {
    const { data, error } = await supabase.auth.signUp({
      email, password: clave, options: { data: { nombre } },
    });
    if (error) throw error;
    return data;
  },

  async salir() {
    await supabase.auth.signOut();
    _usuario = null;
    avisar();
  },
};
