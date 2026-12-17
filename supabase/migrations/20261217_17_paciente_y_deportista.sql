-- v5.02 · Una persona en Entrenamiento y en Fisioterapia sin duplicar sus datos.
-- La ficha de paciente se enlaza con el perfil de entrenamiento (pacientes.deportista_id, ya existía): nombre y correo
-- se mantienen iguales en las dos; el entrenador solo ve de la parte clínica lo que el fisio marca para compartir
-- (tabla fisio_resumen_entrenador); el fisio ve un resumen del entrenamiento (rpc entrenamiento_resumen).
-- Sin datos personales.

-- 1. Nombre y correo iguales en las dos fichas enlazadas
create or replace function privado.sync_dep_a_pac() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.pacientes set nombre = new.nombre, email = nullif(new.email, '')
   where deportista_id = new.id and (nombre is distinct from new.nombre or email is distinct from nullif(new.email, ''));
  return null;
end $$;
create or replace function privado.sync_pac_a_dep() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.deportista_id is not null then
    update public.deportistas set nombre = new.nombre, email = coalesce(new.email, '')
     where id = new.deportista_id and (nombre is distinct from new.nombre or coalesce(email, '') is distinct from coalesce(new.email, ''));
  end if;
  return null;
end $$;
revoke all on function privado.sync_dep_a_pac() from public;
revoke all on function privado.sync_pac_a_dep() from public;
drop trigger if exists al_cambiar_nombre_deportista on public.deportistas;
create trigger al_cambiar_nombre_deportista after update of nombre, email on public.deportistas
  for each row when (old.nombre is distinct from new.nombre or old.email is distinct from new.email) execute function privado.sync_dep_a_pac();
drop trigger if exists al_cambiar_nombre_paciente on public.pacientes;
create trigger al_cambiar_nombre_paciente after update of nombre, email on public.pacientes
  for each row when (old.nombre is distinct from new.nombre or old.email is distinct from new.email) execute function privado.sync_pac_a_dep();

-- 2. Lo que el fisio comparte con el entrenador (lo escribe la app del fisio; el entrenador solo lo lee)
create table if not exists public.fisio_resumen_entrenador (
  paciente_id uuid primary key references public.pacientes (id) on delete cascade,
  deportista_id uuid not null references public.deportistas (id) on delete cascade,
  datos jsonb not null default '{}'::jsonb check (pg_column_size(datos) < 60000),
  actualizado timestamptz not null default now()
);
create index if not exists fisio_resumen_dep_idx on public.fisio_resumen_entrenador (deportista_id);
alter table public.fisio_resumen_entrenador enable row level security;
revoke all on public.fisio_resumen_entrenador from anon;
revoke truncate, trigger, references on public.fisio_resumen_entrenador from authenticated;
grant select, insert, update, delete on public.fisio_resumen_entrenador to authenticated;
create policy "resumen fisio: ver" on public.fisio_resumen_entrenador for select to authenticated
  using ((select privado.es_mi_paciente(paciente_id)) or (select privado.es_mi_entrenado(deportista_id)) or (select privado.es_superadmin()));
create policy "resumen fisio: crear" on public.fisio_resumen_entrenador for insert to authenticated
  with check ((select privado.es_mi_paciente(paciente_id)) and exists (select 1 from public.pacientes p where p.id = paciente_id and p.deportista_id = fisio_resumen_entrenador.deportista_id));
create policy "resumen fisio: editar" on public.fisio_resumen_entrenador for update to authenticated
  using ((select privado.es_mi_paciente(paciente_id)))
  with check ((select privado.es_mi_paciente(paciente_id)) and exists (select 1 from public.pacientes p where p.id = paciente_id and p.deportista_id = fisio_resumen_entrenador.deportista_id));
create policy "resumen fisio: borrar" on public.fisio_resumen_entrenador for delete to authenticated using ((select privado.es_mi_paciente(paciente_id)));

-- 3. Profesionales a los que se puede asignar (para elegir entrenador o fisioterapeuta)
create or replace function public.profesionales_lista() returns table (id uuid, nombre text, rol text) language sql stable security definer set search_path = '' as $$
  select u.id, coalesce(nullif(u.nombre, ''), u.email), u.rol from public.usuarios u
   where (select privado.es_profesional()) and u.rol in ('admin', 'entrenador', 'readaptador', 'fisioterapeuta') and not coalesce(u.archivado, false)
   order by 2;
$$;

-- 4. Paciente → Entrenamiento: crea (o enlaza) su perfil de entrenamiento con el entrenador elegido.
--    p_entrenador: un admin, entrenador o readaptador; null = el administrador, que lo asignará después.
create or replace function public.paciente_a_entrenamiento(p_paciente uuid, p_entrenador uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare pa public.pacientes; dep uuid; ent uuid; adm uuid; pend boolean := false;
begin
  if not privado.es_mi_paciente(p_paciente) then raise exception 'No es tu paciente'; end if;
  select * into pa from public.pacientes where id = p_paciente;
  if pa.deportista_id is not null then return pa.deportista_id; end if;
  select id into adm from public.usuarios where rol = 'admin' order by creado limit 1;
  if p_entrenador is null then ent := adm; pend := true;
  else
    select id into ent from public.usuarios where id = p_entrenador and rol in ('admin', 'entrenador', 'readaptador') and not coalesce(archivado, false);
    if ent is null then raise exception 'Entrenador no válido'; end if;
  end if;
  -- si ya tiene perfil (misma cuenta o mismo correo), se enlaza; no se cambia su entrenador
  select id into dep from public.deportistas
   where (pa.user_id is not null and user_id = pa.user_id) or (coalesce(pa.email, '') <> '' and lower(email) = lower(pa.email))
   order by creado limit 1;
  if dep is null then
    dep := gen_random_uuid();
    insert into public.deportistas (id, nombre, email, user_id, entrenador_id, datos)
      values (dep, pa.nombre, coalesce(pa.email, ''), pa.user_id, ent,
              case when pend then jsonb_build_object('pendienteEntrenador', true, 'desdeFisio', true) else jsonb_build_object('desdeFisio', true) end);
  end if;
  update public.pacientes set deportista_id = dep where id = p_paciente;
  return dep;
end $$;

-- 5. Deportista → Fisioterapia: crea (o enlaza) su ficha de paciente con el fisio elegido (admin, fisioterapeuta o readaptador).
--    El consentimiento lo registra después el fisio (queda pendiente).
create or replace function public.deportista_a_fisioterapia(p_dep uuid, p_fisio uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare d public.deportistas; pac uuid; fis uuid;
begin
  if not (privado.es_mi_entrenado(p_dep) or privado.es_superadmin()) then raise exception 'No es tu deportista'; end if;
  select id into fis from public.usuarios where id = p_fisio and rol in ('admin', 'fisioterapeuta', 'readaptador') and not coalesce(archivado, false);
  if fis is null then raise exception 'Fisioterapeuta no válido'; end if;
  select * into d from public.deportistas where id = p_dep;
  select id into pac from public.pacientes where deportista_id = p_dep limit 1;
  if pac is not null then return pac; end if;
  select id into pac from public.pacientes
   where (d.user_id is not null and user_id = d.user_id) or (coalesce(d.email, '') <> '' and lower(email) = lower(d.email))
   order by creado limit 1;
  if pac is null then
    pac := gen_random_uuid();
    insert into public.pacientes (id, nombre, email, user_id, fisio_id, deportista_id, datos)
      values (pac, d.nombre, nullif(d.email, ''), d.user_id, fis, p_dep, '{}'::jsonb);
  else
    update public.pacientes set deportista_id = p_dep where id = pac;
  end if;
  return pac;
end $$;

-- 6. Resumen del entrenamiento para el fisio del paciente enlazado: entrenador, sesiones de las últimas 4 semanas y bienestar
create or replace function public.entrenamiento_resumen(p_paciente uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare dep uuid;
begin
  if not privado.es_mi_paciente(p_paciente) then return null; end if;
  select deportista_id into dep from public.pacientes where id = p_paciente;
  if dep is null then return null; end if;
  return jsonb_build_object(
    'entrenador', (select coalesce(nullif(u.nombre, ''), u.email) from public.deportistas d left join public.usuarios u on u.id = d.entrenador_id where d.id = dep),
    'pendiente', (select coalesce((d.datos ->> 'pendienteEntrenador')::boolean, false) from public.deportistas d where d.id = dep),
    'sesiones', coalesce((select jsonb_agg(jsonb_build_object('fecha', r.fecha, 'n', s.n, 'carga', s.carga) order by r.fecha)
        from public.registros r
        cross join lateral (select count(*) filter (where coalesce(x ->> 'status', 'done') <> 'skipped') as n,
                                   sum(case when (x ->> 'rpe') ~ '^[0-9.]+$' and (x ->> 'dur') ~ '^[0-9.]+$' then (x ->> 'rpe')::numeric * (x ->> 'dur')::numeric end) as carga
                              from jsonb_array_elements(coalesce(r.datos -> 'sessions', '[]'::jsonb)) x) s
        where r.deportista_id = dep and r.fecha >= current_date - 27 and s.n > 0), '[]'::jsonb),
    'bienestar', coalesce((select jsonb_agg(b.datos order by b.fecha desc) from (select fecha, datos from public.bienestar where deportista_id = dep and fecha >= current_date - 13 order by fecha desc limit 14) b), '[]'::jsonb));
end $$;

revoke all on function public.profesionales_lista() from public, anon;
revoke all on function public.paciente_a_entrenamiento(uuid, uuid) from public, anon;
revoke all on function public.deportista_a_fisioterapia(uuid, uuid) from public, anon;
revoke all on function public.entrenamiento_resumen(uuid) from public, anon;
grant execute on function public.profesionales_lista() to authenticated;
grant execute on function public.paciente_a_entrenamiento(uuid, uuid) to authenticated;
grant execute on function public.deportista_a_fisioterapia(uuid, uuid) to authenticated;
grant execute on function public.entrenamiento_resumen(uuid) to authenticated;
