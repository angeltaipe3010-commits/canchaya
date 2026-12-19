import { useEffect, useRef, useState } from 'react';
import * as datos from '../datos.js';
import { fechaCorta, hhmm, horasDe, hoy, soles } from '../reglas.js';
import { plural, Seccion } from './comunes.jsx';

export default function Canchas({ db, hacer, editar }) {
  const bloqueos = db.bloqueos.filter((b) => b.fecha >= hoy()).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora - b.hora);
  return (
    <>
      <Seccion titulo="Canchas de la sede" texto="Edita precios y horarios de atención, o desactiva una cancha." contador={plural(db.canchas.length, 'cancha', 'canchas')} />
      <div className="canchas">
        {db.canchas.map((c) => (
          <article className={`tarjeta cancha ${c.activa ? '' : 'inactiva'}`} key={c.id}>
            <small>{c.deporte} · {c.activa ? 'Activa' : 'Inactiva'}</small>
            <h3>{c.nombre}</h3>
            <p><b>{soles(c.precio)}</b> por hora</p>
            <p>Atiende de {hhmm(c.abre)} a {hhmm(c.cierra)}</p>
            <div className="acciones">
              <button type="button" className="secundario" onClick={() => editar(c)}>Editar</button>
              <button type="button" className="secundario" onClick={() => hacer(() => datos.alternarCancha(c.id), c.activa ? `${c.nombre} quedó inactiva: los jugadores ya no la verán.` : `${c.nombre} quedó activa.`)}>{c.activa ? 'Desactivar' : 'Activar'}</button>
            </div>
          </article>
        ))}
      </div>
      <Bloquear db={db} hacer={hacer} />
      {bloqueos.length > 0 && (
        <div className="tabla">
          <table>
            <thead><tr><th>Cancha</th><th>Fecha</th><th>Hora</th><th>Motivo</th><th>Acción</th></tr></thead>
            <tbody>
              {bloqueos.map((b) => (
                <tr key={b.id}>
                  <td><b>{db.canchas.find((c) => c.id === b.canchaId).nombre}</b></td><td>{fechaCorta(b.fecha)}</td><td>{hhmm(b.hora)}</td><td>{b.motivo}</td>
                  <td><button type="button" className="secundario" onClick={() => hacer(() => datos.desbloquear(b.id), 'El horario volvió a estar libre.')}>Quitar bloqueo</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Bloquear({ db, hacer }) {
  const [canchaId, setCanchaId] = useState(db.canchas[0].id);
  const cancha = db.canchas.find((c) => c.id === canchaId);
  const enviar = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    hacer(() => datos.bloquear({ ...f, hora: Number(f.hora) }), `Horario bloqueado: ${cancha.nombre}, ${fechaCorta(f.fecha)} a las ${hhmm(f.hora)}.`);
  };
  return (
    <>
      <Seccion titulo="Bloquear un horario" texto="Úsalo para mantenimiento o eventos; los jugadores lo verán como ocupado." />
      <form className="tarjeta bloquear" onSubmit={enviar}>
        <label>Cancha<select name="canchaId" value={canchaId} onChange={(e) => setCanchaId(e.target.value)}>{db.canchas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
        <label>Fecha<input name="fecha" type="date" min={hoy()} defaultValue={hoy()} required /></label>
        <label>Hora<select name="hora">{horasDe(cancha).map((h) => <option key={h} value={h}>{hhmm(h)}</option>)}</select></label>
        <label>Motivo<input name="motivo" placeholder="Mantenimiento" maxLength="60" /></label>
        <button className="principal">Bloquear</button>
      </form>
    </>
  );
}

export function FormularioCancha({ cancha, hacer, cerrar }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  const enviar = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    let falla = '';
    await hacer(async () => {
      try { await datos.guardarCancha({ id: cancha.id, ...f }); } catch (x) { falla = x.message; throw x; }
    }, cancha.id ? 'Los cambios de la cancha se guardaron con éxito.' : `${f.nombre} se registró con éxito.`);
    if (falla) setError(falla); else cerrar(true);
  };
  const horas = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => <option key={i} value={desde + i}>{hhmm(desde + i)}</option>);
  return (
    <dialog ref={ref} className="tarjeta" onClose={() => cerrar(false)}>
      <form className="formulario" onSubmit={enviar}>
        <h2>{cancha.id ? 'Editar cancha' : 'Registrar cancha'}</h2>
        {error && <p className="error-formulario" role="alert">{error}</p>}
        <label>Nombre<input name="nombre" defaultValue={cancha.nombre} maxLength="40" required /></label>
        <label>Deporte<input name="deporte" defaultValue={cancha.deporte} maxLength="30" required /></label>
        <label>Precio por hora (S/)<input name="precio" type="number" min="1" step="0.5" defaultValue={cancha.precio} required /></label>
        <div className="campos">
          <label>Abre<select name="abre" defaultValue={cancha.abre ?? 8}>{horas(5, 22)}</select></label>
          <label>Cierra<select name="cierra" defaultValue={cancha.cierra ?? 22}>{horas(6, 24)}</select></label>
        </div>
        <button className="principal">Guardar</button>
        <button type="button" className="enlace" onClick={() => ref.current.close()}>Volver sin guardar</button>
      </form>
    </dialog>
  );
}
