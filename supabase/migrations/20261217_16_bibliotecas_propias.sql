-- v5.01 · Biblioteca propia de cada profesional: ejercicios, test y lesiones pasan a tener propietario.
-- Lo que ya existe pasa a ser la biblioteca del administrador. Cada profesional (entrenador, readaptador,
-- fisioterapeuta) elige al entrar empezar con una copia de la del administrador o en blanco, y puede traer
-- después lo nuevo del administrador («Traer novedades»). Sin datos personales.

-- 1. Propietario y nombres únicos por propietario
alter table public.ejercicios add column if not exists propietario uuid references auth.users (id) on delete cascade;
alter table public.tests      add column if not exists propietario uuid references auth.users (id) on delete cascade;
alter table public.lesiones   add column if not exists propietario uuid references auth.users (id) on delete cascade;

update public.ejercicios set propietario = (select id from public.usuarios where rol = 'admin' order by creado limit 1) where propietario is null;
update public.tests      set propietario = (select id from public.usuarios where rol = 'admin' order by creado limit 1) where propietario is null;
update public.lesiones   set propietario = (select id from public.usuarios where rol = 'admin' order by creado limit 1) where propietario is null;

alter table public.ejercicios alter column propietario set default auth.uid(), alter column propietario set not null;
alter table public.tests      alter column propietario set default auth.uid(), alter column propietario set not null;
alter table public.lesiones   alter column propietario set default auth.uid(), alter column propietario set not null;

drop index if exists public.ejercicios_nombre_u;
drop index if exists public.tests_nombre_uq;
drop index if exists public.lesiones_nombre_uq;
create unique index if not exists ejercicios_prop_nombre_u on public.ejercicios (propietario, lower(nombre));
create unique index if not exists tests_prop_nombre_u      on public.tests (propietario, lower(nombre));
create unique index if not exists lesiones_prop_nombre_u   on public.lesiones (propietario, lower(nombre));

-- 2. Quién ve una biblioteca: su dueño, sus deportistas (si es su entrenador) y sus pacientes (si es su fisio)
create or replace function privado.ve_biblioteca(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select p = auth.uid()
      or exists (select 1 from public.deportistas d where d.user_id = auth.uid() and d.entrenador_id = p)
      or exists (select 1 from public.pacientes pa where pa.user_id = auth.uid() and pa.fisio_id = p);
$$;
create or replace function privado.es_profesional() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios where id = auth.uid() and rol in ('admin', 'entrenador', 'readaptador', 'fisioterapeuta'));
$$;
revoke all on function privado.ve_biblioteca(uuid) from public;
revoke all on function privado.es_profesional() from public;
grant execute on function privado.ve_biblioteca(uuid) to authenticated;
grant execute on function privado.es_profesional() to authenticated;

-- 3. Políticas: cada uno ve lo que le corresponde y edita solo lo suyo
drop policy if exists "ejercicios: usuarios ven" on public.ejercicios;
drop policy if exists "ejercicios: admin crea" on public.ejercicios;
drop policy if exists "ejercicios: admin edita" on public.ejercicios;
drop policy if exists "ejercicios: admin borra" on public.ejercicios;
drop policy if exists "tests: usuarios ven" on public.tests;
drop policy if exists "tests: gestor crea" on public.tests;
drop policy if exists "tests: fisio crea" on public.tests;
drop policy if exists "tests: gestor edita" on public.tests;
drop policy if exists "tests: gestor borra" on public.tests;
drop policy if exists "lesiones: usuarios ven" on public.lesiones;
drop policy if exists "lesiones: gestor crea" on public.lesiones;
drop policy if exists "lesiones: gestor edita" on public.lesiones;
drop policy if exists "lesiones: gestor borra" on public.lesiones;

create policy "ejercicios: ver biblioteca" on public.ejercicios for select to authenticated using ((select privado.ve_biblioteca(propietario)));
create policy "ejercicios: crear en la propia" on public.ejercicios for insert to authenticated with check (propietario = (select auth.uid()) and (select privado.es_profesional()));
create policy "ejercicios: editar la propia" on public.ejercicios for update to authenticated using (propietario = (select auth.uid())) with check (propietario = (select auth.uid()));
create policy "ejercicios: borrar de la propia" on public.ejercicios for delete to authenticated using (propietario = (select auth.uid()));
create policy "tests: ver biblioteca" on public.tests for select to authenticated using ((select privado.ve_biblioteca(propietario)));
create policy "tests: crear en la propia" on public.tests for insert to authenticated with check (propietario = (select auth.uid()) and (select privado.es_profesional()));
create policy "tests: editar la propia" on public.tests for update to authenticated using (propietario = (select auth.uid())) with check (propietario = (select auth.uid()));
create policy "tests: borrar de la propia" on public.tests for delete to authenticated using (propietario = (select auth.uid()));
create policy "lesiones: ver biblioteca" on public.lesiones for select to authenticated using ((select privado.ve_biblioteca(propietario)));
create policy "lesiones: crear en la propia" on public.lesiones for insert to authenticated with check (propietario = (select auth.uid()) and (select privado.es_profesional()));
create policy "lesiones: editar la propia" on public.lesiones for update to authenticated using (propietario = (select auth.uid())) with check (propietario = (select auth.uid()));
create policy "lesiones: borrar de la propia" on public.lesiones for delete to authenticated using (propietario = (select auth.uid()));

-- los fisioterapeutas también pueden crear clasificaciones con «Otro…» (siguen siendo comunes)
drop policy if exists "tipos: gestor crea" on public.tipos;
create policy "tipos: profesional crea" on public.tipos for insert to authenticated with check ((select privado.es_profesional()));

-- 4. Elección de cada profesional (copia del administrador o en blanco)
create table if not exists public.bibliotecas (
  usuario_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  origen text not null check (origen in ('propia', 'copia', 'blanco')),
  creada timestamptz not null default now(),
  novedades timestamptz
);
alter table public.bibliotecas enable row level security;
revoke all on public.bibliotecas from anon;
revoke truncate, trigger, references on public.bibliotecas from authenticated;
grant select on public.bibliotecas to authenticated;
create policy "bibliotecas: ver la propia" on public.bibliotecas for select to authenticated using (usuario_id = (select auth.uid()));
insert into public.bibliotecas (usuario_id, origen) select id, 'propia' from public.usuarios where rol = 'admin' on conflict do nothing;

-- sustituye ids (uuid como texto) según un mapa {viejo: nuevo}
create or replace function privado.remap_ids(j jsonb, m jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare t text := j::text; k text;
begin
  for k in select jsonb_object_keys(m) loop t := replace(t, k, m ->> k); end loop;
  return t::jsonb;
end $$;
revoke all on function privado.remap_ids(jsonb, jsonb) from public;

-- resumen de la biblioteca del administrador (para la pantalla de elección)
create or replace function public.biblioteca_base() returns jsonb language sql stable security definer set search_path = '' as $$
  with a as (select id, nombre from public.usuarios where rol = 'admin' order by creado limit 1)
  select case when (select privado.es_profesional()) then jsonb_build_object(
    'nombre', (select nombre from a),
    'ejercicios', (select count(*) from public.ejercicios where propietario = (select id from a)),
    'tests', (select count(*) from public.tests where propietario = (select id from a)),
    'lesiones', (select count(*) from public.lesiones where propietario = (select id from a))) end;
$$;

-- p_modo: 'copia' (empezar con la del administrador), 'blanco' (empezar vacía) o 'novedades' (traer lo que falte)
create or replace function public.iniciar_biblioteca(p_modo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  src uuid;
  m jsonb := '{}'::jsonb;
  nuevos_t uuid[] := '{}';
  nuevos_l uuid[] := '{}';
  r record; nid uuid; n_ej int := 0;
begin
  if yo is null or not privado.es_profesional() then raise exception 'Solo los profesionales tienen biblioteca'; end if;
  if p_modo not in ('copia', 'blanco', 'novedades') then raise exception 'Modo no válido'; end if;
  select id into src from public.usuarios where rol = 'admin' order by creado limit 1;
  if src = yo then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'propia') on conflict do nothing;
    return jsonb_build_object('ejercicios', 0, 'tests', 0, 'lesiones', 0);
  end if;
  if p_modo = 'blanco' then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'blanco') on conflict (usuario_id) do nothing;
    return jsonb_build_object('ejercicios', 0, 'tests', 0, 'lesiones', 0);
  end if;
  if p_modo = 'copia' and exists (select 1 from public.bibliotecas where usuario_id = yo) then
    raise exception 'Ya has elegido cómo empezar tu biblioteca';
  end if;
  if p_modo = 'novedades' and not exists (select 1 from public.bibliotecas where usuario_id = yo) then
    raise exception 'Primero elige cómo empezar tu biblioteca';
  end if;

  insert into public.ejercicios (nombre, descripcion, video, tipo, miembro, planos, propietario)
    select e.nombre, e.descripcion, e.video, e.tipo, e.miembro, e.planos, yo from public.ejercicios e
     where e.propietario = src and not exists (select 1 from public.ejercicios x where x.propietario = yo and lower(x.nombre) = lower(e.nombre));
  get diagnostics n_ej = row_count;

  for r in select * from public.tests where propietario = src loop
    select id into nid from public.tests where propietario = yo and lower(nombre) = lower(r.nombre);
    if nid is null then
      nid := gen_random_uuid();
      insert into public.tests (id, nombre, descripcion, unidad, bilateral, mejor, tipo, evalua, positivo, signos, validez, fiabilidad, referencia, resultado, complementarios, lesiones, propietario)
        values (nid, r.nombre, r.descripcion, r.unidad, r.bilateral, r.mejor, r.tipo, r.evalua, r.positivo, r.signos, r.validez, r.fiabilidad, r.referencia, r.resultado, r.complementarios, r.lesiones, yo);
      nuevos_t := nuevos_t || nid;
    end if;
    m := m || jsonb_build_object(r.id::text, nid::text);
  end loop;

  for r in select * from public.lesiones where propietario = src loop
    select id into nid from public.lesiones where propietario = yo and lower(nombre) = lower(r.nombre);
    if nid is null then
      nid := gen_random_uuid();
      insert into public.lesiones (id, nombre, descripcion, fases, variantes, fuente, propietario)
        values (nid, r.nombre, r.descripcion, r.fases, r.variantes, r.fuente, yo);
      nuevos_l := nuevos_l || nid;
    end if;
    m := m || jsonb_build_object(r.id::text, nid::text);
  end loop;

  -- las copias nuevas apuntan a los test y lesiones de la propia biblioteca
  update public.tests set complementarios = privado.remap_ids(complementarios, m), lesiones = privado.remap_ids(lesiones, m) where id = any (nuevos_t);
  update public.lesiones set fases = privado.remap_ids(fases, m), variantes = privado.remap_ids(variantes, m) where id = any (nuevos_l);

  if p_modo = 'copia' then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'copia');
  else
    update public.bibliotecas set novedades = now() where usuario_id = yo;
  end if;
  return jsonb_build_object('ejercicios', n_ej, 'tests', coalesce(array_length(nuevos_t, 1), 0), 'lesiones', coalesce(array_length(nuevos_l, 1), 0));
end $$;

revoke all on function public.biblioteca_base() from public, anon;
revoke all on function public.iniciar_biblioteca(text) from public, anon;
grant execute on function public.biblioteca_base() to authenticated;
grant execute on function public.iniciar_biblioteca(text) to authenticated;
