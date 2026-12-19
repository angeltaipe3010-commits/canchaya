import { useCallback, useEffect, useRef, useState } from 'react';
import * as datos from './datos.js';
import Acceso from './pantallas/Acceso.jsx';
import Jugador from './pantallas/Jugador.jsx';
import Admin from './pantallas/Admin.jsx';

const Marca = () => (
  <div className="marca">
    <img src="/logo.svg" alt="" width="34" height="34" />
    <div>
      <strong>Cancha<span>Ya</span></strong>
      <small>RESERVAS DEPORTIVAS</small>
    </div>
  </div>
);

function Aviso({ aviso, cerrar }) {
  if (!aviso) return null;
  return (
    <div className={`aviso ${aviso.error ? 'error' : ''}`} role={aviso.error ? 'alert' : 'status'}>
      <i aria-hidden="true">{aviso.error ? '!' : '✓'}</i>
      <span>{aviso.texto}</span>
      <button type="button" onClick={cerrar} aria-label="Cerrar aviso">×</button>
    </div>
  );
}

export default function App() {
  const [db, setDb] = useState(null);
  const [aviso, setAviso] = useState(null);

  const ocupado = useRef(false);

  const refrescar = useCallback(async () => {
    try {
      setDb(await datos.cargar());
    } catch (e) {
      setDb((antes) => antes ?? { usuario: null });
      setAviso({ error: true, texto: e.message });
    }
  }, []);
  useEffect(() => {
    let soltar;
    let vigente = true;
    datos.iniciar().then(() => {
      if (!vigente) return;
      refrescar();
      soltar = datos.alCambiar(refrescar);
    }, (e) => { setDb({ usuario: null }); setAviso({ error: true, texto: e.message }); });
    return () => { vigente = false; soltar?.(); };
  }, [refrescar]);

  // Ejecuta una acción, muestra el resultado y vuelve a leer los datos. Devuelve true si salió bien.
  const hacer = async (accion, mensaje) => {
    if (ocupado.current) return false; // evita el doble clic
    ocupado.current = true;
    let bien = true;
    try {
      const respuesta = await accion();
      const texto = respuesta ?? mensaje;
      setAviso(texto ? { texto } : null);
    } catch (e) {
      bien = false;
      setAviso({ error: true, texto: e.message });
    }
    await refrescar();
    ocupado.current = false;
    return bien;
  };

  if (!db) return null;
  const { usuario } = db;
  const admin = usuario?.rol === 'admin';
  const avisoUI = <Aviso aviso={aviso} cerrar={() => setAviso(null)} />;

  return (
    <>
      {datos.modoDemo && <div className="demo"><i />Modo demostración · Datos locales de ejemplo, no uses datos reales</div>}
      <header className="cabecera">
        <Marca />
        {usuario && (
          <div className="sesion">
            <b className="avatar" aria-hidden="true">{usuario.nombre[0].toUpperCase()}</b>
            <div><strong>{usuario.nombre}</strong><small>{admin ? 'Administrador de sede' : 'Jugador'}</small></div>
            <button type="button" className="enlace" onClick={() => hacer(datos.salir)}>Cerrar sesión</button>
          </div>
        )}
      </header>
      <main className="contenido">
        {!usuario && <Acceso hacer={hacer} aviso={avisoUI} />}
        {usuario && !admin && <Jugador key={usuario.id} db={db} hacer={hacer} aviso={avisoUI} />}
        {admin && <Admin key={usuario.id} db={db} hacer={hacer} aviso={avisoUI} />}
        <footer className="pie"><b>CanchaYa</b><span>Proyecto Integrador · Sprint 3</span><span>Hecho para que el juego empiece a tiempo.</span></footer>
      </main>
    </>
  );
}
