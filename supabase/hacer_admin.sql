-- Convierte una cuenta ya creada en administrador.
-- Cambiar el correo y ejecutar en Supabase > SQL Editor. Debe devolver una fila.
update public.perfiles set rol = 'admin', nombre = 'Administrador de sede'
where id = (select id from auth.users where email = 'CORREO_DEL_ADMIN')
returning nombre, rol;
