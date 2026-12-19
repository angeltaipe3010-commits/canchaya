// Reglas del negocio y fechas. Aquí no hay pantallas ni base de datos.
export const HORAS_MINIMAS_CANCELAR = 2;
export const ESTADOS = { pendiente: 'Pendiente', confirmada: 'Confirmada', pagada: 'Pagada', cancelada: 'Cancelada' };

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dos = (n) => String(n).padStart(2, '0');

export const aISO = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const aFecha = (iso, hora = 0) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d, hora);
};
export const hoy = () => aISO(new Date());
export const sumarDias = (iso, n) => {
  const d = aFecha(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
};
export const texto = (v) => String(v ?? '').trim();
const exigir = (ok, mensaje) => { if (!ok) throw new Error(mensaje); };

export const validarRegistro = (f) => {
  const d = { nombre: texto(f.nombre), telefono: texto(f.telefono), correo: texto(f.correo).toLowerCase(), clave: String(f.clave) };
  exigir(d.nombre.length >= 3, 'Escribe tu nombre completo.');
  exigir(/^9\d{8}$/.test(d.telefono), 'El teléfono debe tener 9 dígitos y empezar con 9.');
  exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo), 'Escribe un correo válido.');
  exigir(d.clave.length >= 8, 'La contraseña debe tener al menos 8 caracteres.');
  return d;
};
export const validarCancha = (f) => {
  const c = { nombre: texto(f.nombre), deporte: texto(f.deporte), precio: Number(f.precio), abre: Number(f.abre), cierra: Number(f.cierra) };
  exigir(c.nombre && c.deporte, 'Completa el nombre y el deporte.');
  exigir(c.precio > 0, 'El precio debe ser mayor que cero.');
  exigir(c.abre < c.cierra, 'La hora de cierre debe ser después de la de apertura.');
  return c;
};

export const hhmm = (h) => `${dos(h)}:00`;
export const soles = (n) => `S/ ${Number(n).toFixed(2)}`;
const diaMes = (d) => `${dos(d.getDate())} ${MESES[d.getMonth()]}.`;
export const fechaCorta = (iso) => { const d = aFecha(iso); return `${DIAS[d.getDay()].slice(0, 3)}, ${diaMes(d)}`; };
export const fechaLarga = (iso) => { const d = aFecha(iso); return `${DIAS[d.getDay()]}, ${diaMes(d)}`; };

// Semana de lunes a domingo
export const semanaDe = (iso) => {
  const lunes = sumarDias(iso, -((aFecha(iso).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
};
export const mesDe = (iso) => {
  const d = aFecha(iso);
  return [aISO(new Date(d.getFullYear(), d.getMonth(), 1)), aISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
};

export const horasDe = (c) => Array.from({ length: c.cierra - c.abre }, (_, i) => c.abre + i);
export const yaPaso = (fecha, hora) => aFecha(fecha, hora) <= new Date();
export const horasQueFaltan = (r) => (aFecha(r.fecha, r.hora) - new Date()) / 3600000;
export const puedeCancelar = (r) => horasQueFaltan(r) >= HORAS_MINIMAS_CANCELAR;
export const esActiva = (r) => r.estado !== 'cancelada';
export const buscarReserva = (db, canchaId, fecha, hora) =>
  db.reservas.find((r) => esActiva(r) && r.canchaId === canchaId && r.fecha === fecha && r.hora === hora);
export const buscarBloqueo = (db, canchaId, fecha, hora) =>
  db.bloqueos.find((b) => b.canchaId === canchaId && b.fecha === fecha && b.hora === hora);

export const ocupacion = (db, fecha) => {
  const activas = db.canchas.filter((c) => c.activa);
  const ids = new Set(activas.map((c) => c.id));
  const total = activas.reduce((s, c) => s + horasDe(c).filter((h) => !buscarBloqueo(db, c.id, fecha, h)).length, 0);
  const usadas = db.reservas.filter((r) => esActiva(r) && r.fecha === fecha && ids.has(r.canchaId)).length;
  return { total, usadas, libres: Math.max(0, total - usadas), porcentaje: total ? Math.round((usadas / total) * 100) : 0, canchas: activas.length };
};

// Solo suman las reservas pagadas
export const ingresos = (db, desde, hasta) =>
  db.reservas.filter((r) => r.estado === 'pagada' && r.fecha >= desde && r.fecha <= hasta).reduce((s, r) => s + r.precio, 0);

export const masSolicitados = (db, desde, hasta, clave) => {
  const cuenta = {};
  db.reservas.filter((r) => esActiva(r) && r.fecha >= desde && r.fecha <= hasta).forEach((r) => {
    const k = clave(r);
    cuenta[k] = (cuenta[k] || 0) + 1;
  });
  return Object.entries(cuenta).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
};
