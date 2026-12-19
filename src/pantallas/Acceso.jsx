import { useState } from 'react';
import * as datos from '../datos.js';
import { CUENTAS_DEMO } from '../semilla.js';
import { Titulo } from './comunes.jsx';

export default function Acceso({ hacer, aviso }) {
  const [nuevo, setNuevo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setEnviando(true);
    await hacer(
      () => (nuevo ? datos.registrar(f) : datos.entrar(f.correo, f.clave)),
      nuevo ? 'Tu cuenta se creó con éxito. Ya puedes reservar.' : 'Ingresaste con éxito.',
    );
    setEnviando(false);
  };
  const demo = (rol) => hacer(
    () => datos.entrar(CUENTAS_DEMO[rol].correo, CUENTAS_DEMO[rol].clave),
    `Ingresaste como ${rol === 'admin' ? 'administrador' : 'jugador'} de demostración.`,
  );

  return (
    <>
      <Titulo etiqueta="Bienvenido" titulo="Reserva tu cancha en minutos." texto="Mira los horarios libres de nuestra sede y reserva sin llamadas ni cruces." />
      {aviso}
      <div className={`acceso ${datos.modoDemo ? '' : 'solo'}`}>
        <form className="tarjeta formulario" onSubmit={enviar} key={nuevo ? 'registro' : 'ingreso'}>
          <h2>{nuevo ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
          {nuevo && <label>Nombre completo<input name="nombre" autoComplete="name" required /></label>}
          {nuevo && <label>Teléfono<input name="telefono" inputMode="numeric" maxLength="9" autoComplete="tel" required /></label>}
          <label>Correo<input name="correo" type="email" autoComplete="email" required /></label>
          <label>Contraseña<input name="clave" type="password" autoComplete={nuevo ? 'new-password' : 'current-password'} required /></label>
          <button className="principal" disabled={enviando}>{nuevo ? 'Registrarme' : 'Entrar'}</button>
          <button type="button" className="enlace" onClick={() => setNuevo(!nuevo)}>{nuevo ? 'Ya tengo una cuenta' : 'No tengo cuenta, registrarme'}</button>
        </form>
        {datos.modoDemo && <aside className="tarjeta formulario">
          <h2>Cuentas de prueba</h2>
          <p>Entra con una cuenta de ejemplo para recorrer la aplicación.</p>
          <button type="button" className="secundario" onClick={() => demo('jugador')}>Entrar como jugador</button>
          <button type="button" className="secundario" onClick={() => demo('admin')}>Entrar como administrador</button>
          <button type="button" className="enlace" onClick={() => hacer(datos.reiniciar, 'Los datos de ejemplo volvieron a su estado inicial.')}>Reiniciar datos de ejemplo</button>
        </aside>}
      </div>
    </>
  );
}
