import { useState } from 'react';
import { fechaCorta, fechaLarga, hhmm, hoy, ingresos, masSolicitados, mesDe, semanaDe, soles } from '../reglas.js';
import { Dato, plural, Seccion } from './comunes.jsx';

export default function Ingresos({ db }) {
  const [fecha, setFecha] = useState(hoy());
  const semana = semanaDe(fecha);
  const [inicio, fin] = mesDe(fecha);
  const lista = (filas) => (filas.length
    ? <ul>{filas.map(([k, n]) => <li key={k}><span>{k}</span><b>{plural(n, 'reserva', 'reservas')}</b></li>)}</ul>
    : <p className="nota">Sin reservas este mes.</p>);

  return (
    <>
      <Seccion titulo="Ingresos" texto="Solo cuentan las reservas en estado «Pagada»; pendientes y canceladas no suman." />
      <label className="referencia">Fecha de referencia
        <input type="date" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
      </label>
      <div className="datos">
        <Dato nombre="Ingresos del día" valor={soles(ingresos(db, fecha, fecha))} nota={fechaLarga(fecha)} />
        <Dato nombre="Ingresos de la semana" valor={soles(ingresos(db, semana[0], semana[6]))} nota={`${fechaCorta(semana[0])} – ${fechaCorta(semana[6])}`} />
        <Dato nombre="Ingresos del mes" valor={soles(ingresos(db, inicio, fin))} nota={`${fechaCorta(inicio)} – ${fechaCorta(fin)}`} />
      </div>
      <div className="resumen">
        <div className="tabla">
          <table className="dias">
            <thead><tr><th>Día de la semana</th><th>Ingreso</th></tr></thead>
            <tbody>{semana.map((d) => <tr key={d}><td>{fechaLarga(d)}</td><td>{soles(ingresos(db, d, d))}</td></tr>)}</tbody>
          </table>
        </div>
        <section className="tarjeta top">
          <h3>Más solicitados del mes</h3>
          <h4>Horas</h4>
          {lista(masSolicitados(db, inicio, fin, (r) => hhmm(r.hora)))}
          <h4>Canchas</h4>
          {lista(masSolicitados(db, inicio, fin, (r) => db.canchas.find((c) => c.id === r.canchaId).nombre))}
        </section>
      </div>
    </>
  );
}
