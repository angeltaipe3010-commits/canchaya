// Datos de ejemplo del modo demostración. No son datos reales.
import { hoy, sumarDias } from './reglas.js';

export const CUENTAS_DEMO = {
  jugador: { correo: 'jugador@demo.pe', clave: 'Jugador123' },
  admin: { correo: 'admin@demo.pe', clave: 'Admin123' },
};

export const semilla = () => {
  const h = hoy();
  const m = sumarDias(h, 1);
  const r = (id, canchaId, fecha, hora, precio, estado) => ({ id, usuarioId: 'u-jugador', canchaId, fecha, hora, precio, estado });
  return {
    usuarios: [
      { id: 'u-jugador', nombre: 'Jugador Prueba', telefono: '999111222', rol: 'jugador', ...CUENTAS_DEMO.jugador },
      { id: 'u-admin', nombre: 'Administrador demo', telefono: '', rol: 'admin', ...CUENTAS_DEMO.admin },
    ],
    canchas: [
      { id: 'c1', nombre: 'Cancha Principal', deporte: 'Fútbol', precio: 50, abre: 8, cierra: 22, activa: true },
      { id: 'c2', nombre: 'Cancha Multiuso', deporte: 'Vóley', precio: 35, abre: 8, cierra: 22, activa: true },
      { id: 'c3', nombre: 'Cancha Techada', deporte: 'Básquet', precio: 45, abre: 8, cierra: 22, activa: false },
    ],
    bloqueos: [],
    reservas: [
      r('r1', 'c2', h, 8, 35, 'pendiente'),
      r('r2', 'c1', h, 18, 50, 'pendiente'),
      r('r3', 'c1', h, 19, 50, 'pendiente'),
      r('r4', 'c2', m, 10, 35, 'pendiente'),
      r('r5', 'c1', m, 17, 50, 'cancelada'),
    ],
  };
};
