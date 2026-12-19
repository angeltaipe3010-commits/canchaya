import { useState } from 'react';
import { Pestanas, Titulo } from './comunes.jsx';
import Agenda from './Agenda.jsx';
import Canchas, { FormularioCancha } from './Canchas.jsx';
import Ingresos from './Ingresos.jsx';

const TABS = [['canchas', 'Canchas'], ['agenda', 'Agenda'], ['ingresos', 'Ingresos']];

export default function Admin({ db, hacer, aviso }) {
  const [tab, setTab] = useState('agenda');
  const [editando, setEditando] = useState(null); // null: cerrado · {}: cancha nueva · cancha: editar
  return (
    <>
      <Titulo etiqueta="Panel de administración" titulo="Tus canchas, en orden." texto="Administra las canchas de tu sede y mantén tus precios actualizados.">
        <button type="button" className="principal registrar" onClick={() => setEditando({})}><i aria-hidden="true">+</i>Registrar cancha</button>
      </Titulo>
      {aviso}
      <Pestanas opciones={TABS} activa={tab} cambiar={setTab} />
      {tab === 'canchas' && <Canchas db={db} hacer={hacer} editar={setEditando} />}
      {tab === 'agenda' && <Agenda db={db} hacer={hacer} />}
      {tab === 'ingresos' && <Ingresos db={db} />}
      {editando && <FormularioCancha cancha={editando} hacer={hacer} cerrar={(ver) => { setEditando(null); if (ver) setTab('canchas'); }} />}
    </>
  );
}
