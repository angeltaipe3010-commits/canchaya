// Datos reales en Supabase (TT02). Las reglas importantes se comprueban en la base: ver supabase/esquema.sql
import { createClient } from '@supabase/supabase-js';
import { texto, validarCancha, validarRegistro } from './reglas.js';

const SOLO_ADMIN = 'Solo el administrador puede hacer este cambio.';
let sb;

// Evita publicar por error la clave secreta, que se salta toda la seguridad
const esSecreta = (clave) => {
  if (clave.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(clave.split('.')[1])).role === 'service_role'; } catch { return false; }
};

const mensaje = (e) => {
  const codigos = {
    invalid_credentials: 'Correo o contraseña incorrectos.',
    email_not_confirmed: 'Primero confirma tu cuenta con el enlace que te llegó al correo.',
    user_already_exists: 'Ya existe una cuenta con ese correo.',
    email_exists: 'Ya existe una cuenta con ese correo.',
    weak_password: 'Esa contraseña es muy débil. Prueba con otra.',
    over_email_send_rate_limit: 'Se enviaron muchos correos. Intenta de nuevo más tarde.',
    over_request_rate_limit: 'Hiciste muchos intentos. Espera unos minutos.',
    42501: SOLO_ADMIN,
  };
  if (codigos[e.code]) return codigos[e.code];
  if (/fetch|network/i.test(e.message)) return 'No hay conexión con el servidor. Revisa tu internet.';
  return e.code === 'P0001' ? e.message : `No se pudo completar la acción (${e.message}).`;
};
const pedir = async (consulta) => {
  const { data, error } = await consulta;
  if (error) throw new Error(mensaje(error));
  return data;
};
// Si la seguridad no deja tocar la fila, Supabase responde una lista vacía
const exigirFila = (filas, aviso = SOLO_ADMIN) => { if (!filas.length) throw new Error(aviso); };

export const iniciar = async () => {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: clave } = import.meta.env;
  if (esSecreta(clave)) throw new Error('El archivo .env tiene la clave secreta. Cámbiala por la clave pública (anon o publishable).');
  // La sesión es de cada pestaña: se puede abrir una como jugador y otra como administrador
  const pestana = sessionStorage.getItem('canchaya:pestana') ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem('canchaya:pestana', pestana);
  sb = createClient(url, clave, { auth: { storage: sessionStorage, storageKey: `canchaya:${pestana}` } });
};

const RESERVA = 'id,usuarioId:usuario_id,canchaId:cancha_id,fecha,hora,precio,estado';

export const cargar = async () => {
  const { session } = await pedir(sb.auth.getSession());
  if (!session) return { usuario: null };
  const usuario = await pedir(sb.from('perfiles').select('id,nombre,telefono,rol').eq('id', session.user.id).maybeSingle());
  if (!usuario) {
    await salir();
    throw new Error('Tu cuenta no tiene perfil. Regístrate de nuevo.');
  }
  const admin = usuario.rol === 'admin';
  const [usuarios, canchas, bloqueos, propias, ocupadas] = await Promise.all([
    admin ? pedir(sb.from('perfiles').select('id,nombre,telefono,rol')) : [usuario],
    pedir(sb.from('canchas').select('id,nombre,deporte,precio,abre,cierra,activa').order('creado').order('precio', { ascending: false })),
    pedir(sb.from('bloqueos').select('id,canchaId:cancha_id,fecha,hora,motivo')),
    pedir(sb.from('reservas').select(RESERVA).order('fecha', { ascending: false })),
    admin ? [] : pedir(sb.rpc('horas_ocupadas')),
  ]);
  const ids = new Set(propias.map((r) => r.id));
  return { usuario, usuarios, canchas, bloqueos, reservas: [...propias, ...ocupadas.filter((r) => !ids.has(r.id))] };
};

export const entrar = (correo, clave) => pedir(sb.auth.signInWithPassword({ email: texto(correo).toLowerCase(), password: clave })).then(() => {});
export const salir = () => pedir(sb.auth.signOut({ scope: 'local' }));

export const registrar = async (f) => {
  const d = validarRegistro(f);
  const { user, session } = await pedir(sb.auth.signUp({ email: d.correo, password: d.clave, options: { data: { nombre: d.nombre, telefono: d.telefono } } }));
  if (session) return undefined;
  if (user && !user.identities?.length) throw new Error('Ya existe una cuenta con ese correo.');
  return 'Tu cuenta se creó. Confírmala con el enlace que te llegó al correo y luego inicia sesión.';
};

export const reservar = (canchaId, fecha, hora) => pedir(sb.rpc('reservar', { p_cancha: canchaId, p_fecha: fecha, p_hora: hora })).then(() => {});
export const cancelarMiReserva = (id) => pedir(sb.rpc('cancelar_mi_reserva', { p_reserva: id }));
export const cambiarEstado = (id, estado) => pedir(sb.rpc('cambiar_estado', { p_reserva: id, p_estado: estado }));
export const bloquear = (b) => pedir(sb.rpc('bloquear', { p_cancha: b.canchaId, p_fecha: b.fecha, p_hora: b.hora, p_motivo: b.motivo }));
export const desbloquear = async (id) => exigirFila(await pedir(sb.from('bloqueos').delete().eq('id', id).select('id')));

export const guardarCancha = async (f) => {
  const c = validarCancha(f);
  const { data, error } = await (f.id ? sb.from('canchas').update(c).eq('id', f.id) : sb.from('canchas').insert(c)).select('id');
  if (error) throw new Error(error.code === '23505' ? 'Ya existe una cancha con ese nombre.' : mensaje(error));
  exigirFila(data);
};
export const alternarCancha = async (id) => {
  const { activa } = await pedir(sb.from('canchas').select('activa').eq('id', id).single());
  exigirFila(await pedir(sb.from('canchas').update({ activa: !activa }).eq('id', id).select('id')));
};

// Vuelve a leer al regresar a la pestaña y cada 10 segundos mientras está visible
export const alCambiar = (fn) => {
  const ver = () => document.visibilityState === 'visible' && fn();
  const reloj = setInterval(ver, 10000);
  document.addEventListener('visibilitychange', ver);
  return () => { clearInterval(reloj); document.removeEventListener('visibilitychange', ver); };
};
