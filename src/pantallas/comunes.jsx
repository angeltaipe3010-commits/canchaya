export const Titulo = ({ etiqueta, titulo, texto, children }) => (
  <div className="portada">
    <div>
      <p className="etiqueta">{etiqueta}</p>
      <h1>{titulo}</h1>
      <p className="bajada">{texto}</p>
    </div>
    {children}
  </div>
);

export const Pestanas = ({ opciones, activa, cambiar }) => (
  <nav className="pestanas">
    {opciones.map(([id, nombre]) => (
      <button type="button" key={id} aria-current={activa === id ? 'page' : undefined} onClick={() => cambiar(id)}>{nombre}</button>
    ))}
  </nav>
);

export const Seccion = ({ titulo, texto, contador }) => (
  <div className="seccion">
    <div><h2>{titulo}</h2><p>{texto}</p></div>
    {contador && <span className="contador">{contador}</span>}
  </div>
);

export const Dato = ({ nombre, valor, nota }) => (
  <div className="tarjeta dato"><span>{nombre}</span><strong>{valor}</strong><small>{nota}</small></div>
);

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
