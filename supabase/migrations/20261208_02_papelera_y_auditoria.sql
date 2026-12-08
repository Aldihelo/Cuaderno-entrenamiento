-- Auditoría 2026-12-08, punto 8: papelera de perfiles (30 días) y registro de actividad.
create table if not exists public.papelera(
  id uuid primary key default gen_random_uuid(),
  deportista_id uuid not null,
  nombre text,
  datos jsonb not null,            -- {deportista, registros[], bienestar[], garmin[]}
  borrado_por uuid default auth.uid(),
  borrado_en timestamptz not null default now()
);
alter table public.papelera enable row level security;
create policy "papelera: gestor ve" on public.papelera for select to authenticated using ((select privado.es_admin()));
create policy "papelera: gestor vacía" on public.papelera for delete to authenticated using ((select privado.es_admin()));
revoke all on public.papelera from anon;
revoke insert, update, truncate, trigger, references on public.papelera from authenticated;

create table if not exists public.auditoria(
  id bigint generated always as identity primary key,
  cuando timestamptz not null default now(),
  quien uuid default auth.uid(),
  quien_email text,
  accion text not null,
  objeto text,
  detalle jsonb
);
alter table public.auditoria enable row level security;
create policy "auditoria: gestor ve" on public.auditoria for select to authenticated using ((select privado.es_admin()));
revoke all on public.auditoria from anon;
revoke insert, update, delete, truncate, trigger, references on public.auditoria from authenticated;

create or replace function privado.anotar(p_accion text, p_objeto text, p_detalle jsonb)
 returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  insert into public.auditoria(quien, quien_email, accion, objeto, detalle)
  values (auth.uid(), (select email from public.usuarios where id = auth.uid()), p_accion, p_objeto, p_detalle);
  delete from public.auditoria where cuando < now() - interval '365 days';
end $$;

-- Antes de borrar un perfil se guarda una copia completa en la papelera.
create or replace function privado.a_papelera()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  insert into public.papelera(deportista_id, nombre, datos)
  values (old.id, old.nombre, jsonb_build_object(
    'deportista', to_jsonb(old),
    'registros', coalesce((select jsonb_agg(to_jsonb(r)) from public.registros r where r.deportista_id = old.id), '[]'::jsonb),
    'bienestar', coalesce((select jsonb_agg(to_jsonb(b)) from public.bienestar b where b.deportista_id = old.id), '[]'::jsonb),
    'garmin',    coalesce((select jsonb_agg(to_jsonb(g)) from public.garmin g where g.deportista_id = old.id), '[]'::jsonb)));
  perform set_config('forja.papelera', 'purga', true);
  delete from public.papelera where borrado_en < now() - interval '30 days';
  perform set_config('forja.papelera', '', true);
  perform privado.anotar('Perfil eliminado (a la papelera)', old.nombre, jsonb_build_object('id', old.id, 'email', old.email));
  return old;
end $$;
drop trigger if exists al_borrar_deportista on public.deportistas;
create trigger al_borrar_deportista before delete on public.deportistas
  for each row execute function privado.a_papelera();

create or replace function privado.audit_deportista_creado()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  perform privado.anotar('Perfil creado', new.nombre, jsonb_build_object('id', new.id, 'email', new.email));
  return new;
end $$;
drop trigger if exists al_crear_deportista on public.deportistas;
create trigger al_crear_deportista after insert on public.deportistas
  for each row execute function privado.audit_deportista_creado();

create or replace function privado.audit_rol()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.rol is distinct from old.rol then
    perform privado.anotar('Cambio de rol', new.email, jsonb_build_object('de', old.rol, 'a', new.rol));
  end if;
  return new;
end $$;
drop trigger if exists al_cambiar_rol on public.usuarios;
create trigger al_cambiar_rol after update of rol on public.usuarios
  for each row execute function privado.audit_rol();

create or replace function privado.audit_papelera_vaciada()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  case coalesce(current_setting('forja.papelera', true), '')
    when 'purga' then null;  -- borrado automático a los 30 días
    when 'restaurando' then
      perform privado.anotar('Perfil restaurado de la papelera', old.nombre, jsonb_build_object('id', old.deportista_id));
    else
      perform privado.anotar('Eliminado definitivamente de la papelera', old.nombre, jsonb_build_object('id', old.deportista_id));
  end case;
  return old;
end $$;
drop trigger if exists al_vaciar_papelera on public.papelera;
create trigger al_vaciar_papelera after delete on public.papelera
  for each row execute function privado.audit_papelera_vaciada();

-- Restaurar un perfil de la papelera (con sus registros, bienestar y Garmin).
-- SECURITY INVOKER: se aplican las políticas RLS de quien llama (gestor).
create or replace function public.restaurar_perfil(p_id uuid)
 returns uuid language plpgsql set search_path to 'public'
as $$
declare d jsonb; dep uuid;
begin
  if not privado.es_admin() then raise exception 'Solo un entrenador o el administrador puede restaurar'; end if;
  select datos, deportista_id into d, dep from public.papelera where id = p_id;
  if d is null then raise exception 'No está en la papelera'; end if;
  if exists(select 1 from public.deportistas where id = dep) then raise exception 'Ya existe un perfil con ese identificador'; end if;
  insert into public.deportistas select * from jsonb_populate_record(null::public.deportistas, d->'deportista');
  insert into public.registros select * from jsonb_populate_recordset(null::public.registros, d->'registros');
  insert into public.bienestar select * from jsonb_populate_recordset(null::public.bienestar, d->'bienestar');
  insert into public.garmin    select * from jsonb_populate_recordset(null::public.garmin, d->'garmin');
  perform set_config('forja.papelera', 'restaurando', true);
  delete from public.papelera where id = p_id;   -- el disparador anota la restauración
  perform set_config('forja.papelera', '', true);
  return dep;
end $$;
revoke execute on function public.restaurar_perfil(uuid) from public, anon;
grant execute on function public.restaurar_perfil(uuid) to authenticated;
revoke execute on function privado.anotar(text,text,jsonb), privado.a_papelera(), privado.audit_deportista_creado(), privado.audit_rol(), privado.audit_papelera_vaciada() from public, anon, authenticated;
