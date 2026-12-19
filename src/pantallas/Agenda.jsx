import { useState } from 'react';
import * as datos from '../datos.js';
import { buscarBloqueo, buscarReserva, ESTADOS, esActiva, fechaCorta, fechaLarga, hhmm, horasDe, hoy, ocupacion, semanaDe, soles, sumarDias } from '../reglas.js';
import { Dato, plural, Seccion } from './comunes.jsx';

export default function Agenda({ db, hacer }) {
  const [vista, setVista] = useState('dia');
  const [fecha, setFecha] = useState(hoy());
  const [elegidaId, setElegidaId] = useState(null);

  const semana = semanaDe(fecha);
  const dias = vista === 'dia' ? [fecha] : semana;
  const activas = db.reservas.filter((r) => esActiva(r) && dias.includes(r.fecha));
  const elegida = db.reservas.find((r) => r.id === elegidaId && dias.includes(r.fecha));
  const mover = (n) => setFecha(sumarDias(fecha, vista === 'dia' ? n : n * 7));
  const jugador = (r) => db.usuarios.find((u) => u.id === r.usuarioId)?.nombre;
  const cancha = (r) => db.canchas.find((c) => c.id === r.canchaId);
  const ficha = (r, titulo, detalle) => (
    <button type="button" key={r.id} className={`ficha ${r.estado}`} aria-pressed={elegidaId === r.id} onClick={() => setElegidaId(r.id)}><b>{titulo}</b><span>{detalle}</span></button>
  );

  return (
    <>
      <Seccion titulo="Agenda de reservas" texto="Canchas y horarios reservados y disponibles, por día o por semana." contador={plural(activas.length, 'reserva activa', 'reservas activas')} />
      <div className="controles">
        <div className="interruptor">
          <button type="button" aria-pressed={vista === 'dia'} onClick={() => setVista('dia')}>Día</button>
          <button type="button" aria-pressed={vista === 'semana'} onClick={() => setVista('semana')}>Semana</button>
        </div>
        <button type="button" className="enlace" aria-label="Anterior" onClick={() => mover(-1)}>‹</button>
        <input type="date" aria-label="Fecha" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        <button type="button" className="enlace" aria-label="Siguiente" onClick={() => mover(1)}>›</button>
        <button type="button" className="enlace" onClick={() => setFecha(hoy())}>Hoy</button>
        <strong className="periodo">{vista === 'dia' ? fechaLarga(fecha) : `${fechaCorta(semana[0])} – ${fechaCorta(semana[6])}`}</strong>
      </div>

      {vista === 'dia' ? <Dia db={db} fecha={fecha} activas={activas} ficha={ficha} jugador={jugador} /> : (
        <div className="semana">
          {semana.map((d) => {
            const delDia = activas.filter((r) => r.fecha === d).sort((a, b) => a.hora - b.hora);
            return (
              <section key={d} className={`tarjeta ${d === hoy() ? 'es-hoy' : ''}`}>
                <h3>{fechaCorta(d)}</h3>
                <small>{plural(delDia.length, 'Reserva', 'Reservas')}</small>
                <hr />
                {delDia.length ? delDia.map((r) => ficha(r, `${hhmm(r.hora)} · ${cancha(r).nombre}`, `${jugador(r)} · ${ESTADOS[r.estado]}`)) : <p>Sin reservas</p>}
              </section>
            );
          })}
        </div>
      )}
      {elegida && <Detalle r={elegida} c={cancha(elegida)} u={db.usuarios.find((x) => x.id === elegida.usuarioId)} hacer={hacer} cerrar={() => setElegidaId(null)} />}
    </>
  );
}

function Dia({ db, fecha, activas, ficha, jugador }) {
  const o = ocupacion(db, fecha);
  const horas = [...new Set([...db.canchas.flatMap(horasDe), ...activas.map((r) => r.hora)])].sort((a, b) => a - b);
  const celda = (c, h) => {
    const r = buscarReserva(db, c.id, fecha, h);
    if (r) return ficha(r, jugador(r), ESTADOS[r.estado]);
    if (h < c.abre || h >= c.cierra) return 'Cerrado';
    return buscarBloqueo(db, c.id, fecha, h) ? 'Bloqueado' : 'Libre';
  };
  return (
    <>
      <div className="datos">
        <Dato nombre="Reservas del día" valor={String(activas.length).padStart(2, '0')} nota="Sin contar canceladas" />
        <Dato nombre="Ocupación del día" valor={`${o.porcentaje}%`} nota={`${o.usadas} de ${o.total} horas disponibles`} />
        <Dato nombre="Horas libres" valor={o.libres} nota={`En ${plural(o.canchas, 'cancha activa', 'canchas activas')}`} />
      </div>
      <div className="tabla">
        <table className="agenda">
          <thead><tr><th>Hora</th>{db.canchas.map((c) => <th key={c.id}>{c.nombre}{!c.activa && ' (inactiva)'}</th>)}</tr></thead>
          <tbody>{horas.map((h) => <tr key={h}><th scope="row">{hhmm(h)}</th>{db.canchas.map((c) => <td key={c.id}>{celda(c, h)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}

function Detalle({ r, c, u, hacer, cerrar }) {
  const cambiar = (estado) => hacer(
    () => datos.cambiarEstado(r.id, estado),
    `Estado actualizado a «${ESTADOS[estado]}». El jugador verá el cambio en «Mis reservas».`,
  );
  return (
    <section className="tarjeta detalle" aria-label="Detalle de la reserva">
      <button type="button" className="cerrar" onClick={cerrar} aria-label="Cerrar detalle">×</button>
      <p className="etiqueta-mini">Detalle de la reserva</p>
      <h3>{c.nombre} · {fechaCorta(r.fecha)} · {hhmm(r.hora)}</h3>
      <dl>
        <div><dt>Jugador</dt><dd>{u?.nombre}</dd></div>
        <div><dt>Teléfono</dt><dd>{u?.telefono || '—'}</dd></div>
        <div><dt>Cancha</dt><dd>{c.nombre} · {c.deporte}</dd></div>
        <div><dt>Precio</dt><dd>{soles(r.precio)}</dd></div>
        <div><dt>Estado actual</dt><dd><span className={`estado ${r.estado}`}>{ESTADOS[r.estado]}</span></dd></div>
      </dl>
      {esActiva(r) ? (
        <>
          <div className="cambiar">Cambiar estado:
            <button type="button" className="principal" disabled={r.estado === 'confirmada'} onClick={() => cambiar('confirmada')}>Confirmar</button>
            <button type="button" className="principal" disabled={r.estado === 'pagada'} onClick={() => cambiar('pagada')}>Marcar pagada</button>
          </div>
          <button type="button" className="secundario" onClick={() => cambiar('cancelada')}>Cancelar reserva</button>
        </>
      ) : <p className="nota">La reserva está cancelada y su horario quedó libre.</p>}
    </section>
  );
}
