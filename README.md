# CanchaYa

Web de reservas de canchas deportivas. Proyecto Integrador, grupo GOLF, sección T6EO.

## Cómo ejecutarla

Requisito: Node.js 22 o superior.

```
npm install
npm run dev
```

Abrir en el navegador la dirección que muestra la consola (normalmente http://localhost:5173).

Para la demostración, abrir **dos pestañas**: una como jugador y otra como administrador. Los cambios de una se ven en la otra.

## Conectar Supabase (TT02)

1. En supabase.com, crear un proyecto nuevo.
2. En **SQL Editor**, pegar todo `supabase/esquema.sql` y pulsar **Run** (una sola vez).
3. En **Authentication > Users > Add user > Create new user**, crear una cuenta de jugador y otra de administrador, con «Auto Confirm User» marcado.
4. En **SQL Editor**, ejecutar `supabase/hacer_admin.sql` con el correo del administrador.
5. Completar el archivo `.env` con la URL del proyecto y la clave pública (anon o publishable).
6. Cerrar y volver a ejecutar `npm run dev`. Si la conexión está activa, ya no aparece la franja «Modo demostración».

El archivo `.env` no se sube a GitHub. La clave `service_role` o `secret` no se usa nunca.

## Estado

Sin `.env` completo, la web funciona en **modo demostración** y guarda los datos solo en el navegador. Con `.env` completo, los guarda en Supabase. Todavía no envía correos de reserva.

| Historia | Dónde se ve |
|---|---|
| PBI01 Registro e inicio de sesión | Pantalla inicial |
| PBI02 Registrar canchas | Administrador → Registrar cancha |
| PBI03 Horarios y bloqueos | Administrador → Canchas |
| PBI04 Horarios libres | Jugador → Reservar |
| PBI05 Reservar sin cruces | Jugador → Reservar |
| PBI06 Ver y cancelar reservas | Jugador → Mis reservas |
| PBI07 Agenda del día y la semana | Administrador → Agenda |
| PBI08 Estados de la reserva | Administrador → Agenda → detalle |
| PBI10.1 Ocupación del día | Administrador → Agenda |
| PBI10.2 y PBI10.3 Ingresos, horas y canchas más solicitadas | Administrador → Ingresos |

Pendientes: PBI09 (correo), PBI11 (pagos) y PBI12 (calificación).

## Mapa del código

| Archivo | Qué hace |
|---|---|
| `src/datos.js` | Elige dónde se guardan los datos: Supabase o modo demostración |
| `src/datosSupabase.js` | Lee y guarda en Supabase |
| `src/datosDemo.js` | Lee y guarda en el navegador |
| `supabase/esquema.sql` | Tablas, reglas y seguridad (RLS) de la base de datos |
| `src/reglas.js` | Reglas del negocio y fechas: 2 horas para cancelar, ocupación, ingresos |
| `src/semilla.js` | Cuentas y datos de ejemplo |
| `src/pantallas/` | Una pantalla por archivo |
| `src/estilos.css` | Diseño |

## Origen

Esta versión se reconstruyó el 19/12/2026 a partir de las capturas del Sprint 2. Las pantallas de acceso y de canchas no tenían captura y se diseñaron con el mismo estilo.
