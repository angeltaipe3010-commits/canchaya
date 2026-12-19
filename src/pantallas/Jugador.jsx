import { useState } from 'react';
import * as datos from '../datos.js';
import { buscarBloqueo, buscarReserva, ESTADOS, esActiva, fechaCorta, hhmm, horasDe, hoy, puedeCancelar, soles, yaPaso } from '../reglas.js';
import { Pestanas, plural, Seccion, Titulo } from './comunes.jsx';

const TABS = [['canchas', 'Canchas'], ['reservar', 'Reservar'], ['mias', 'Mis reservas']];

export default function Jugador({ db, hacer, aviso }) {
  const [tab, setTab] = useState('canchas');
  const activas = db.canchas.filter((c) => c.activa);
  const [canchaId, setCanchaId] = useState(activas[0]?.id);
  const irAReservar = (id) => { setCanchaId(id); setTab('reservar'); };

  return (
    <>
      <Titulo etiqueta="Explora y juega" titulo="Encuentra tu próxima cancha." texto="Consulta las canchas disponibles de nuestra sede y encuentra un espacio para jugar." />
      {aviso}
      <Pestanas opciones={TABS} activa={tab} cambiar={setTab} />
      {tab === 'canchas' && (
        <>
          <Seccion titulo="Canchas disponibles" texto="Elige una cancha para ver sus horarios libres." contador={plural(activas.length, 'cancha', 'canchas')} />
          <div className="canchas">
            {activas.map((c) => (
              <article className="tarjeta cancha" key={c.id}>
                <small>{c.deporte}</small>
                <h3>{c.nombre}</h3>
                <p><b>{soles(c.precio)}</b> por hora</p>
                <p>Atiende de {hhmm(c.abre)} a {hhmm(c.cierra)}</p>
                <button type="button" className="principal" onClick={() => irAReservar(c.id)}>Ver horarios</button>
              </article>
            ))}
            {!activas.length && <p className="nota">Por ahora no hay canchas disponibles.</p>}
          </div>
        </>
      )}
      {tab === 'reservar' && <Reservar db={db} hacer={hacer} activas={activas} canchaId={canchaId} setCanchaId={setCanchaId} />}
      {tab === 'mias' && <MisReservas db={db} hacer={hacer} />}
    </>
  );
}

function Reservar({ db, hacer, activas, canchaId, setCanchaId }) {
  const [fecha, setFecha] = useState(hoy());
  const [hora, setHora] = useState(null);
  const cancha = activas.find((c) => c.id === canchaId) ?? activas[0];
  if (!cancha) return <p className="nota">Por ahora no hay canchas disponibles.</p>;

  const estadoDe = (h) => {
    if (buscarReserva(db, cancha.id, fecha, h)) return 'Ocupado';
    if (yaPaso(fecha, h)) return 'Ya pasó';
    return buscarBloqueo(db, cancha.id, fecha, h) ? 'Ocupado' : 'Libre';
  };
  const elegida = hora !== null && estadoDe(hora) === 'Libre' ? hora : null;
  const confirmar = async () => {
    await hacer(() => datos.reservar(cancha.id, fecha, elegida), `Reserva registrada: ${cancha.nombre}, ${fechaCorta(fecha)} a las ${hhmm(elegida)}. La verás en «Mis reservas».`);
    setHora(null);
  };

  return (
    <>
      <Seccion titulo="Reservar una hora" texto="Elige cancha y fecha; los horarios libres aparecen al instante." />
      <div className="tarjeta reservar">
        <div className="campos">
          <label>Cancha
            <select value={cancha.id} onChange={(e) => { setCanchaId(e.target.value); setHora(null); }}>
              {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {c.deporte} · {soles(c.precio)}/h</option>)}
            </select>
          </label>
          <label>Fecha
            <input type="date" value={fecha} min={hoy()} onChange={(e) => { if (e.target.value) { setFecha(e.target.value); setHora(null); } }} />
          </label>
        </div>
        <div className="leyenda"><i />Libre<i className="ocupado" />Ocupado<i className="paso" />Ya pasó</div>
        <div className="horas">
          {horasDe(cancha).map((h) => {
            const e = estadoDe(h);
            return (
              <button type="button" key={h} disabled={e !== 'Libre'} className={e === 'Ocupado' ? 'ocupado' : e === 'Ya pasó' ? 'paso' : ''} aria-pressed={elegida === h} onClick={() => setHora(h)}>
                <strong>{hhmm(h)}</strong><span>{e}</span>
              </button>
            );
          })}
        </div>
        {elegida !== null && (
          <div className="confirmar">
            <p><b>{cancha.nombre}</b> · {fechaCorta(fecha)} · {hhmm(elegida)} · {soles(cancha.precio)}</p>
            <button type="button" className="enlace" onClick={() => setHora(null)}>Cambiar</button>
            <button type="button" className="principal" onClick={confirmar}>Confirmar reserva</button>
          </div>
        )}
      </div>
    </>
  );
}

function MisReservas({ db, hacer }) {
  const mias = db.reservas.filter((r) => r.usuarioId === db.usuario.id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.hora - a.hora);
  const cancelar = (r) => hacer(() => datos.cancelarMiReserva(r.id), 'Reserva cancelada. El horario quedó libre y tus cambios se guardaron con éxito.');

  return (
    <>
      <Seccion titulo="Mis reservas" texto="Solo ves y gestionas las reservas hechas con tu cuenta." contador={plural(mias.length, 'reserva', 'reservas')} />
      {mias.length > 0 ? (
        <div className="tabla">
          <table className="mias">
            <thead><tr><th>Cancha</th><th>Fecha</th><th>Hora</th><th>Precio</th><th>Estado</th><th>Acción</th></tr></thead>
            <tbody>
              {mias.map((r) => {
                const c = db.canchas.find((x) => x.id === r.canchaId);
                return (
                  <tr key={r.id} className={esActiva(r) ? '' : 'apagada'}>
                    <td><b>{c.nombre}</b><small>{c.deporte}</small></td>
                    <td>{fechaCorta(r.fecha)}</td>
                    <td>{hhmm(r.hora)}</td>
                    <td>{soles(r.precio)}</td>
                    <td>
                      <select disabled value={r.estado} aria-label={`Estado de la reserva de ${c.nombre}`}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                      <small>🔒 Solo el administrador</small>
                    </td>
                    <td>
                      {esActiva(r) ? <button type="button" className="secundario" onClick={() => cancelar(r)}>Cancelar</button> : '—'}
                      {esActiva(r) && !puedeCancelar(r) && <small>{yaPaso(r.fecha, r.hora) ? 'Ya pasó' : 'Faltan menos de 2 h'}</small>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="nota">Todavía no tienes reservas.</p>}
      <p className="nota">Regla: puedes cancelar hasta 2 horas antes del inicio. Al cancelar, el horario vuelve a estar libre.</p>
    </>
  );
}
