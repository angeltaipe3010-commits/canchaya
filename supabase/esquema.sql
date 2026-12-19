-- CanchaYa · TT02: tablas, reglas y seguridad.
-- Ejecutar UNA vez en un proyecto nuevo: Supabase > SQL Editor > pegar todo > Run.

-- ========== Tablas ==========
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  telefono text not null default '' check (telefono ~ '^(9[0-9]{8})?$'),
  rol text not null default 'jugador' check (rol in ('jugador', 'admin')),
  creado timestamptz not null default now()
);

create table public.canchas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 40),
  deporte text not null check (char_length(deporte) between 1 and 30),
  precio numeric(8, 2) not null check (precio > 0),
  abre smallint not null default 8 check (abre between 0 and 23),
  cierra smallint not null default 22 check (cierra between 1 and 24),
  activa boolean not null default true,
  creado timestamptz not null default now(),
  check (cierra > abre)
);
create unique index canchas_nombre_unico on public.canchas (lower(nombre));

create table public.bloqueos (
  id uuid primary key default gen_random_uuid(),
  cancha_id uuid not null references public.canchas (id),
  fecha date not null,
  hora smallint not null check (hora between 0 and 23),
  motivo text not null default 'Sin motivo' check (char_length(motivo) <= 60),
  unique (cancha_id, fecha, hora)
);

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  cancha_id uuid not null references public.canchas (id),
  fecha date not null,
  hora smallint not null check (hora between 0 and 23),
  precio numeric(8, 2) not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'pagada', 'cancelada')),
  creado timestamptz not null default now()
);
-- PBI05: la base de datos impide dos reservas activas en la misma cancha, fecha y hora
create unique index reservas_sin_cruces on public.reservas (cancha_id, fecha, hora) where (estado <> 'cancelada');
create index reservas_usuario on public.reservas (usuario_id);

-- ========== Funciones ==========
create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

-- Momento en que empieza una reserva, en hora de Lima
create function public.inicio_de(p_fecha date, p_hora int) returns timestamptz
language sql stable set search_path = '' as $$
  select (p_fecha + make_interval(hours => p_hora)) at time zone 'America/Lima';
$$;

-- PBI01: al registrarse se crea el perfil, siempre como jugador
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_nombre text := trim(coalesce(new.raw_user_meta_data ->> 'nombre', ''));
  v_telefono text := trim(coalesce(new.raw_user_meta_data ->> 'telefono', ''));
begin
  insert into public.perfiles (id, nombre, telefono) values (
    new.id,
    left(coalesce(nullif(v_nombre, ''), split_part(new.email, '@', 1)), 80),
    case when v_telefono ~ '^9[0-9]{8}$' then v_telefono else '' end
  );
  return new;
end;
$$;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

-- El jugador solo sabe qué horas están ocupadas, no quién reservó
create function public.horas_ocupadas() returns table (id uuid, "canchaId" uuid, fecha date, hora smallint, estado text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.cancha_id, r.fecha, r.hora, 'pendiente'::text
  from public.reservas r
  where r.estado <> 'cancelada' and r.fecha >= (now() at time zone 'America/Lima')::date;
$$;

create function public.reservar(p_cancha uuid, p_fecha date, p_hora int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.canchas;
  v_id uuid;
begin
  if not exists (select 1 from public.perfiles where id = auth.uid() and rol = 'jugador') then
    raise exception 'Inicia sesión como jugador para reservar.';
  end if;
  select * into c from public.canchas where id = p_cancha for update;
  if not found or not c.activa or p_hora < c.abre or p_hora >= c.cierra then
    raise exception 'Esa cancha no atiende en ese horario.';
  end if;
  if public.inicio_de(p_fecha, p_hora) <= now() then
    raise exception 'Ese horario ya pasó.';
  end if;
  if exists (select 1 from public.bloqueos where cancha_id = p_cancha and fecha = p_fecha and hora = p_hora) then
    raise exception 'Ese horario está bloqueado por la sede.';
  end if;
  insert into public.reservas (usuario_id, cancha_id, fecha, hora, precio)
  values (auth.uid(), p_cancha, p_fecha, p_hora, c.precio) returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Ese horario ya fue reservado. Elige otro.';
end;
$$;

-- PBI06: solo sus reservas y con 2 horas de anticipación
create function public.cancelar_mi_reserva(p_reserva uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.reservas;
begin
  select * into r from public.reservas where id = p_reserva and usuario_id = auth.uid() for update;
  if not found then raise exception 'Solo puedes cancelar tus propias reservas.'; end if;
  if r.estado = 'cancelada' then raise exception 'Esta reserva ya está cancelada.'; end if;
  if public.inicio_de(r.fecha, r.hora) <= now() then
    raise exception 'No se puede cancelar: la reserva ya empezó o ya pasó.';
  end if;
  if public.inicio_de(r.fecha, r.hora) < now() + interval '2 hours' then
    raise exception 'No se puede cancelar: faltan menos de 2 horas para la reserva.';
  end if;
  update public.reservas set estado = 'cancelada' where id = p_reserva;
end;
$$;

-- PBI08: solo el administrador cambia el estado
create function public.cambiar_estado(p_reserva uuid, p_estado text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.reservas;
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede hacer este cambio.'; end if;
  select * into r from public.reservas where id = p_reserva for update;
  if not found or p_estado is null or p_estado not in ('confirmada', 'pagada', 'cancelada') then
    raise exception 'No se encontró la reserva.';
  end if;
  if r.estado = 'cancelada' then
    raise exception 'La reserva está cancelada y su horario ya quedó libre.';
  end if;
  update public.reservas set estado = p_estado where id = p_reserva;
end;
$$;

-- PBI03: bloquear un horario
create function public.bloquear(p_cancha uuid, p_fecha date, p_hora int, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo el administrador puede hacer este cambio.'; end if;
  perform 1 from public.canchas where id = p_cancha for update;
  if public.inicio_de(p_fecha, p_hora) <= now() then raise exception 'Ese horario ya pasó.'; end if;
  if exists (select 1 from public.reservas where cancha_id = p_cancha and fecha = p_fecha and hora = p_hora and estado <> 'cancelada') then
    raise exception 'Hay una reserva activa en ese horario.';
  end if;
  insert into public.bloqueos (cancha_id, fecha, hora, motivo)
  values (p_cancha, p_fecha, p_hora, coalesce(nullif(trim(p_motivo), ''), 'Sin motivo'));
exception when unique_violation then
  raise exception 'Ese horario ya está bloqueado.';
end;
$$;

-- ========== Seguridad (RLS) ==========
alter table public.perfiles enable row level security;
alter table public.canchas enable row level security;
alter table public.bloqueos enable row level security;
alter table public.reservas enable row level security;

-- Sin iniciar sesión no se ve nada. Las reservas y los perfiles no se escriben directo: solo con las funciones.
revoke all on public.perfiles, public.canchas, public.bloqueos, public.reservas from anon, authenticated;
grant select on public.perfiles, public.canchas, public.bloqueos, public.reservas to authenticated;
grant insert (nombre, deporte, precio, abre, cierra), update (nombre, deporte, precio, abre, cierra, activa) on public.canchas to authenticated;
grant delete on public.bloqueos to authenticated;

create policy "ver mi perfil o todos si soy admin" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.es_admin()));
create policy "ver canchas" on public.canchas for select to authenticated using (true);
create policy "admin registra canchas" on public.canchas for insert to authenticated with check ((select public.es_admin()));
create policy "admin edita canchas" on public.canchas for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));
create policy "ver bloqueos" on public.bloqueos for select to authenticated using (true);
create policy "admin quita bloqueos" on public.bloqueos for delete to authenticated using ((select public.es_admin()));
create policy "ver mis reservas o todas si soy admin" on public.reservas for select to authenticated
  using (usuario_id = (select auth.uid()) or (select public.es_admin()));

revoke execute on function public.es_admin(), public.inicio_de(date, int), public.crear_perfil(), public.horas_ocupadas(),
  public.reservar(uuid, date, int), public.cancelar_mi_reserva(uuid), public.cambiar_estado(uuid, text),
  public.bloquear(uuid, date, int, text) from public, anon, authenticated;
grant execute on function public.es_admin(), public.horas_ocupadas(), public.reservar(uuid, date, int),
  public.cancelar_mi_reserva(uuid), public.cambiar_estado(uuid, text), public.bloquear(uuid, date, int, text) to authenticated;

-- ========== Canchas de la sede simulada ==========
insert into public.canchas (nombre, deporte, precio, activa) values
  ('Cancha Principal', 'Fútbol', 50, true),
  ('Cancha Multiuso', 'Vóley', 35, true),
  ('Cancha Techada', 'Básquet', 45, false);
