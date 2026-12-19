// Modo demostración: guarda los datos solo en este navegador. Se usa cuando no hay archivo .env
import { buscarBloqueo, buscarReserva, ESTADOS, esActiva, puedeCancelar, texto, validarCancha, validarRegistro, yaPaso } from './reglas.js';
import { semilla } from './semilla.js';

const CLAVE = 'canchaya:v1';
const SESION = 'canchaya:sesion'; // por pestaña: se puede abrir una como jugador y otra como administrador
const id = () => crypto.randomUUID();
const exigir = (ok, mensaje) => { if (!ok) throw new Error(mensaje); };

const leer = () => JSON.parse(localStorage.getItem(CLAVE));
const guardar = (db) => localStorage.setItem(CLAVE, JSON.stringify(db));

// La contraseña nunca se guarda en texto plano
const cifrar = async (clave, correo) => {
  const t = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', t.encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode(`canchaya:${correo}`), iterations: 100000 }, base, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

export const reiniciar = async () => {
  const db = semilla();
  db.usuarios = await Promise.all(db.usuarios.map(async (u) => ({ ...u, clave: await cifrar(u.clave, u.correo) })));
  guardar(db);
};
export const iniciar = async () => { if (!localStorage.getItem(CLAVE)) await reiniciar(); };

const sinClave = ({ clave, ...u }) => u;
const actual = (db) => db.usuarios.find((u) => u.id === sessionStorage.getItem(SESION));
const exigirAdmin = (db) => exigir(actual(db)?.rol === 'admin', 'Solo el administrador puede hacer este cambio.');

export const cargar = async () => {
  const db = leer();
  const u = actual(db);
  if (!u) return { usuario: null };
  // El jugador solo recibe sus datos; de las demás reservas solo sabe que la hora está ocupada
  const admin = u.rol === 'admin';
  return {
    usuario: sinClave(u),
    usuarios: admin ? db.usuarios.map(sinClave) : [sinClave(u)],
    canchas: db.canchas,
    bloqueos: db.bloqueos,
    reservas: admin ? db.reservas : db.reservas.map((r) => (r.usuarioId === u.id ? r : { id: r.id, canchaId: r.canchaId, fecha: r.fecha, hora: r.hora, estado: r.estado })),
  };
};

export const entrar = async (correo, clave) => {
  const c = texto(correo).toLowerCase();
  const u = leer().usuarios.find((x) => x.correo === c);
  const cifrada = await cifrar(clave, c);
  exigir(u && u.clave === cifrada, 'Correo o contraseña incorrectos.');
  sessionStorage.setItem(SESION, u.id);
};
export const salir = async () => sessionStorage.removeItem(SESION);

export const registrar = async (f) => {
  const { clave, ...d } = validarRegistro(f);
  const cifrada = await cifrar(clave, d.correo);
  const db = leer();
  exigir(!db.usuarios.some((u) => u.correo === d.correo), 'Ya existe una cuenta con ese correo.');
  const u = { id: id(), ...d, clave: cifrada, rol: 'jugador' };
  db.usuarios.push(u);
  guardar(db);
  sessionStorage.setItem(SESION, u.id);
};

export const reservar = async (canchaId, fecha, hora) => {
  const db = leer();
  const u = actual(db);
  const c = db.canchas.find((x) => x.id === canchaId);
  exigir(u?.rol === 'jugador', 'Inicia sesión como jugador para reservar.');
  exigir(c?.activa && hora >= c.abre && hora < c.cierra, 'Esa cancha no atiende en ese horario.');
  exigir(!yaPaso(fecha, hora), 'Ese horario ya pasó.');
  exigir(!buscarBloqueo(db, canchaId, fecha, hora), 'Ese horario está bloqueado por la sede.');
  exigir(!buscarReserva(db, canchaId, fecha, hora), 'Ese horario ya fue reservado. Elige otro.');
  db.reservas.push({ id: id(), usuarioId: u.id, canchaId, fecha, hora, precio: c.precio, estado: 'pendiente' });
  guardar(db);
};

export const cancelarMiReserva = async (reservaId) => {
  const db = leer();
  const u = actual(db);
  const r = db.reservas.find((x) => x.id === reservaId);
  exigir(u && r?.usuarioId === u.id, 'Solo puedes cancelar tus propias reservas.');
  exigir(esActiva(r), 'Esta reserva ya está cancelada.');
  exigir(!yaPaso(r.fecha, r.hora), 'No se puede cancelar: la reserva ya empezó o ya pasó.');
  exigir(puedeCancelar(r), 'No se puede cancelar: faltan menos de 2 horas para la reserva.');
  r.estado = 'cancelada';
  guardar(db);
};

export const cambiarEstado = async (reservaId, estado) => {
  const db = leer();
  exigirAdmin(db);
  const r = db.reservas.find((x) => x.id === reservaId);
  exigir(r && ESTADOS[estado], 'No se encontró la reserva.');
  exigir(esActiva(r), 'La reserva está cancelada y su horario ya quedó libre.');
  r.estado = estado;
  guardar(db);
};

export const guardarCancha = async (datos) => {
  const db = leer();
  exigirAdmin(db);
  const c = validarCancha(datos);
  exigir(!db.canchas.some((x) => x.id !== datos.id && x.nombre.toLowerCase() === c.nombre.toLowerCase()), 'Ya existe una cancha con ese nombre.');
  const actualCancha = db.canchas.find((x) => x.id === datos.id);
  if (actualCancha) Object.assign(actualCancha, c);
  else db.canchas.push({ id: id(), activa: true, ...c });
  guardar(db);
};

export const alternarCancha = async (canchaId) => {
  const db = leer();
  exigirAdmin(db);
  const c = db.canchas.find((x) => x.id === canchaId);
  c.activa = !c.activa;
  guardar(db);
};

export const bloquear = async ({ canchaId, fecha, hora, motivo }) => {
  const db = leer();
  exigirAdmin(db);
  exigir(!yaPaso(fecha, hora), 'Ese horario ya pasó.');
  exigir(!buscarReserva(db, canchaId, fecha, hora), 'Hay una reserva activa en ese horario.');
  exigir(!buscarBloqueo(db, canchaId, fecha, hora), 'Ese horario ya está bloqueado.');
  db.bloqueos.push({ id: id(), canchaId, fecha, hora, motivo: texto(motivo) || 'Sin motivo' });
  guardar(db);
};
export const desbloquear = async (bloqueoId) => {
  const db = leer();
  exigirAdmin(db);
  db.bloqueos = db.bloqueos.filter((b) => b.id !== bloqueoId);
  guardar(db);
};

// Avisa cuando otra pestaña cambió los datos
export const alCambiar = (fn) => {
  const f = (e) => e.key === CLAVE && fn();
  window.addEventListener('storage', f);
  return () => window.removeEventListener('storage', f);
};
