// Elige dónde se guardan los datos. Con el archivo .env completo usa Supabase; sin él, el modo demostración.
import * as demo from './datosDemo.js';
import * as nube from './datosSupabase.js';

const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = import.meta.env;
export const modoDemo = !(VITE_SUPABASE_URL && VITE_SUPABASE_ANON_KEY);

export const {
  iniciar, cargar, alCambiar, entrar, salir, registrar, reservar, cancelarMiReserva,
  cambiarEstado, guardarCancha, alternarCancha, bloquear, desbloquear,
} = modoDemo ? demo : nube;
export const { reiniciar } = demo; // solo se usa en modo demostración
