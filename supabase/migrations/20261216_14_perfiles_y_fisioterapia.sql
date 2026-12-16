-- v4.01 · Perfiles unificados y modalidad de fisioterapia.
-- Roles nuevos: fisioterapeuta (solo fisioterapia, sus pacientes) y readaptador (entrenamiento y fisioterapia).
-- Los datos clínicos van en una tabla propia (pacientes), separada de deportistas: el fisioterapeuta no ve el
-- entrenamiento y el entrenador no ve la historia clínica. El paciente sin cuenta accede a sus ejercicios con un
-- enlace secreto revocable (funciones SECURITY DEFINER que solo devuelven los ejercicios compartidos).

-- ---------- roles ----------
alter table public.usuarios drop constraint if exists usuarios_rol_check;
alter table public.usuarios add constraint usuarios_rol_check
  check (rol in ('admin', 'entrenador', 'readaptador', 'fisioterapeuta', 'deportista'));
alter table public.usuarios add column if not exists archivado boolean not null default false;

-- gestor de entrenamiento: admin, entrenador o readaptador
create or replace function privado.es_admin() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from public.usuarios where id = auth.uid() and rol in ('admin', 'entrenador', 'readaptador'));
$$;
create or replace function privado.es_mi_entrenado(dep uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from public.deportistas d join public.usuarios u on u.id = auth.uid()
                 where d.id = dep and d.entrenador_id = auth.uid() and u.rol in ('admin', 'entrenador', 'readaptador'));
$$;
-- gestor de fisioterapia: admin, fisioterapeuta o readaptador
create or replace function privado.es_fisio() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from public.usuarios where id = auth.uid() and rol in ('admin', 'fisioterapeuta', 'readaptador'));
$$;
revoke all on function privado.es_fisio() from public;
grant execute on function privado.es_fisio() to authenticated;

create or replace function public.cambiar_rol(p_id uuid, p_rol text) returns text language plpgsql set search_path to 'public' as $$
declare cur text;
begin
  if not privado.es_superadmin() then raise exception 'Solo el administrador puede cambiar roles'; end if;
  if p_rol not in ('entrenador', 'readaptador', 'fisioterapeuta', 'deportista') then raise exception 'Rol no permitido'; end if;
  select rol into cur from public.usuarios where id = p_id;
  if cur is null then raise exception 'Usuario no encontrado'; end if;
  if cur = 'admin' then raise exception 'No se puede cambiar el rol de un administrador'; end if;
  update public.usuarios set rol = p_rol where id = p_id;
  return p_rol;
end $$;

-- los fisioterapeutas también pueden añadir test al repositorio
drop policy if exists "tests: fisio crea" on public.tests;
create policy "tests: fisio crea" on public.tests for insert to authenticated with check ((select privado.es_fisio()));

-- ---------- pacientes ----------
create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text,
  user_id uuid references auth.users(id) on delete set null,
  fisio_id uuid references public.usuarios(id) on delete set null,
  deportista_id uuid references public.deportistas(id) on delete set null,
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object'),
  notif text not null default 'sesion' check (notif in ('no', 'sesion', 'todas')),
  consentimiento timestamptz,
  archivado boolean not null default false,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index if not exists pacientes_fisio_idx on public.pacientes (fisio_id);
create index if not exists pacientes_user_idx on public.pacientes (user_id);
create unique index if not exists pacientes_email_uq on public.pacientes (lower(email)) where email is not null and email <> '';
alter table public.pacientes enable row level security;

create or replace function privado.es_mi_paciente(pac uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select privado.es_superadmin() or exists(select 1 from public.pacientes p join public.usuarios u on u.id = auth.uid()
    where p.id = pac and p.fisio_id = auth.uid() and u.rol in ('fisioterapeuta', 'readaptador'));
$$;
revoke all on function privado.es_mi_paciente(uuid) from public;
grant execute on function privado.es_mi_paciente(uuid) to authenticated;

create policy "pacientes: ver" on public.pacientes for select to authenticated
  using ((select privado.es_superadmin()) or (fisio_id = (select auth.uid()) and (select privado.es_fisio())) or user_id = (select auth.uid()));
create policy "pacientes: crear" on public.pacientes for insert to authenticated
  with check ((select privado.es_superadmin()) or ((select privado.es_fisio()) and fisio_id = (select auth.uid())));
create policy "pacientes: editar" on public.pacientes for update to authenticated
  using ((select privado.es_superadmin()) or (fisio_id = (select auth.uid()) and (select privado.es_fisio())))
  with check ((select privado.es_superadmin()) or (fisio_id = (select auth.uid()) and (select privado.es_fisio())));
create policy "pacientes: eliminar" on public.pacientes for delete to authenticated using ((select privado.es_superadmin()));

-- ---------- enlace de invitado (uno por paciente, revocable) ----------
create table if not exists public.fisio_compartidos (
  token text primary key check (length(token) >= 32),
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  revocado boolean not null default false,
  creado timestamptz not null default now(),
  creado_por uuid default auth.uid()
);
create index if not exists fisio_compartidos_pac_idx on public.fisio_compartidos (paciente_id);
alter table public.fisio_compartidos enable row level security;
create policy "compartidos: su fisio" on public.fisio_compartidos for all to authenticated
  using ((select privado.es_mi_paciente(paciente_id))) with check ((select privado.es_mi_paciente(paciente_id)));

-- ---------- sesiones completadas por el paciente ----------
create table if not exists public.fisio_ejecuciones (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  plan_id text not null,
  fecha date not null default current_date,
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) < 20000),
  via text not null default 'cuenta' check (via in ('cuenta', 'enlace')),
  visto boolean not null default false,
  creado timestamptz not null default now()
);
create index if not exists fisio_ejec_pac_idx on public.fisio_ejecuciones (paciente_id, creado desc);
alter table public.fisio_ejecuciones enable row level security;
create policy "ejecuciones: ver" on public.fisio_ejecuciones for select to authenticated
  using ((select privado.es_mi_paciente(paciente_id)) or exists(select 1 from public.pacientes p where p.id = paciente_id and p.user_id = (select auth.uid())));
create policy "ejecuciones: el paciente registra" on public.fisio_ejecuciones for insert to authenticated
  with check (via = 'cuenta' and exists(select 1 from public.pacientes p where p.id = paciente_id and p.user_id = (select auth.uid())));
create policy "ejecuciones: su fisio marca vistas" on public.fisio_ejecuciones for update to authenticated
  using ((select privado.es_mi_paciente(paciente_id))) with check ((select privado.es_mi_paciente(paciente_id)));
create policy "ejecuciones: su fisio borra" on public.fisio_ejecuciones for delete to authenticated using ((select privado.es_mi_paciente(paciente_id)));

-- planes compartidos: solo ejercicios (nada de la historia clínica)
create or replace function privado.planes_compartidos(d jsonb) returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p->>'id', 'nombre', p->>'nombre', 'fecha', p->>'fecha', 'notas', p->>'notas', 'ejercicios', coalesce(p->'ejercicios', '[]'::jsonb))), '[]'::jsonb)
  from jsonb_array_elements(coalesce(d->'planes', '[]'::jsonb)) p where coalesce((p->>'compartido')::boolean, false);
$$;

create or replace function public.plan_invitado(p_token text) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare pac public.pacientes;
begin
  select p.* into pac from public.fisio_compartidos c join public.pacientes p on p.id = c.paciente_id
   where c.token = p_token and not c.revocado and not p.archivado;
  if pac.id is null then return null; end if;
  return jsonb_build_object('nombre', split_part(pac.nombre, ' ', 1), 'planes', privado.planes_compartidos(pac.datos),
    'hechas', coalesce((select jsonb_agg(jsonb_build_object('plan_id', e.plan_id, 'fecha', e.fecha, 'creado', e.creado) order by e.creado desc)
                        from (select * from public.fisio_ejecuciones where paciente_id = pac.id order by creado desc limit 100) e), '[]'::jsonb));
end $$;

create or replace function public.plan_invitado_guardar(p_token text, p_plan text, p_datos jsonb) returns uuid language plpgsql security definer set search_path to 'public' as $$
declare pac uuid; nid uuid;
begin
  select c.paciente_id into pac from public.fisio_compartidos c join public.pacientes p on p.id = c.paciente_id
   where c.token = p_token and not c.revocado and not p.archivado;
  if pac is null then raise exception 'Enlace no válido o revocado'; end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' or pg_column_size(p_datos) >= 20000 then raise exception 'Datos no válidos'; end if;
  if not exists(select 1 from jsonb_array_elements(privado.planes_compartidos((select datos from public.pacientes where id = pac))) x where x->>'id' = p_plan) then
    raise exception 'Sesión no compartida'; end if;
  if (select count(*) from public.fisio_ejecuciones where paciente_id = pac and creado > now() - interval '1 day') >= 50 then
    raise exception 'Demasiados registros hoy'; end if;
  insert into public.fisio_ejecuciones (paciente_id, plan_id, datos, via) values (pac, p_plan, p_datos, 'enlace') returning id into nid;
  return nid;
end $$;
revoke all on function public.plan_invitado(text) from public;
revoke all on function public.plan_invitado_guardar(text, text, jsonb) from public;
grant execute on function public.plan_invitado(text) to anon, authenticated;
grant execute on function public.plan_invitado_guardar(text, text, jsonb) to anon, authenticated;

-- ---------- enlazar la cuenta del paciente por su correo (solo con el correo confirmado) ----------
create or replace function public.nuevo_usuario() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.usuarios(id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  if new.email_confirmed_at is not null then
    update public.deportistas set user_id = new.id where user_id is null and email is not null and lower(email) = lower(new.email);
    update public.pacientes set user_id = new.id where user_id is null and email is not null and lower(email) = lower(new.email);
  end if;
  return new;
end $$;
create or replace function public.usuario_confirmado() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.deportistas set user_id = new.id where user_id is null and email is not null and lower(email) = lower(new.email);
    update public.pacientes set user_id = new.id where user_id is null and email is not null and lower(email) = lower(new.email);
  end if;
  return new;
end $$;

-- ---------- vista de perfiles unificados (para consultar en Supabase; respeta el RLS de quien consulta) ----------
create or replace view public.perfiles_unificados with (security_invoker = true) as
select coalesce(u.id, d.id) as clave,
       u.id as usuario_id, coalesce(u.nombre, d.nombre) as nombre, coalesce(u.email, d.email) as email,
       u.rol, coalesce(u.archivado, false) as cuenta_archivada,
       d.id as deportista_id, d.entrenador_id, pa.id as paciente_id, pa.fisio_id
  from public.usuarios u
  full join public.deportistas d on d.user_id = u.id
  left join public.pacientes pa on pa.user_id = u.id
union all
select pa.id, null, pa.nombre, pa.email, null, false, pa.deportista_id, null, pa.id, pa.fisio_id
  from public.pacientes pa where pa.user_id is null;
