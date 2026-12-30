-- v6.02 · curvas fuerza-tiempo de la plataforma VALD (ForceDecks): una fila por archivo de datos brutos importado.
-- Las métricas (medias ± DE) siguen en deportistas.datos (P.vald); aquí solo van las curvas, que pesan demasiado para el perfil.
create table public.vald_curvas (
  id text primary key,                                   -- lo genera la app, como en garmin
  deportista_id uuid not null references public.deportistas(id) on delete cascade,
  vald_id text,                                          -- prueba de P.vald a la que se enlaza (null hasta que llegue su CSV)
  tipo text not null check (tipo ~ '^[A-Za-z0-9 _-]{1,40}$'),   -- CMJ, IMTP…
  registrado timestamptz not null,                       -- «Recording Date» del archivo
  hz integer not null check (hz between 100 and 5000),   -- frecuencia de muestreo
  peso numeric check (peso is null or (peso > 0 and peso < 400)),   -- kg, del archivo
  reps jsonb not null default '[]'::jsonb                -- [{n, t0, l:[N…], r:[N…], valida, …}] recortadas
    check (jsonb_typeof(reps) = 'array' and pg_column_size(reps) < 2000000),
  creado timestamptz not null default now()
);
create unique index vald_curvas_dep_tipo_reg_u on public.vald_curvas (deportista_id, tipo, registrado);
create index vald_curvas_dep_idx on public.vald_curvas (deportista_id);
alter table public.vald_curvas enable row level security;
create policy "vald_curvas: admin, su entrenador o propio" on public.vald_curvas for all to authenticated
  using ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id))
  with check ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id));
revoke all on public.vald_curvas from anon;
grant select, insert, update, delete on public.vald_curvas to authenticated;

-- la papelera guarda y restaura también las curvas al borrar un perfil
create or replace function privado.a_papelera()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  insert into public.papelera(deportista_id, nombre, datos)
  values (old.id, old.nombre, jsonb_build_object(
    'deportista', to_jsonb(old),
    'registros', coalesce((select jsonb_agg(to_jsonb(r)) from public.registros r where r.deportista_id = old.id), '[]'::jsonb),
    'bienestar', coalesce((select jsonb_agg(to_jsonb(b)) from public.bienestar b where b.deportista_id = old.id), '[]'::jsonb),
    'garmin',    coalesce((select jsonb_agg(to_jsonb(g)) from public.garmin g where g.deportista_id = old.id), '[]'::jsonb),
    'vald_curvas', coalesce((select jsonb_agg(to_jsonb(v)) from public.vald_curvas v where v.deportista_id = old.id), '[]'::jsonb)));
  perform set_config('forja.papelera', 'purga', true);
  delete from public.papelera where borrado_en < now() - interval '30 days';
  perform set_config('forja.papelera', '', true);
  perform privado.anotar('Perfil eliminado (a la papelera)', old.nombre, jsonb_build_object('id', old.id, 'email', old.email));
  return old;
end $$;

create or replace function public.restaurar_perfil(p_id uuid)
 returns uuid language plpgsql set search_path to 'public'
as $$
declare d jsonb; dep uuid;
begin
  if not privado.es_superadmin() then raise exception 'Solo el administrador puede restaurar'; end if;
  select datos, deportista_id into d, dep from public.papelera where id = p_id;
  if d is null then raise exception 'No está en la papelera'; end if;
  if exists(select 1 from public.deportistas where id = dep) then raise exception 'Ya existe un perfil con ese identificador'; end if;
  insert into public.deportistas select * from jsonb_populate_record(null::public.deportistas, d->'deportista');
  insert into public.registros select * from jsonb_populate_recordset(null::public.registros, d->'registros');
  insert into public.bienestar select * from jsonb_populate_recordset(null::public.bienestar, d->'bienestar');
  insert into public.garmin    select * from jsonb_populate_recordset(null::public.garmin, d->'garmin');
  insert into public.vald_curvas select * from jsonb_populate_recordset(null::public.vald_curvas, coalesce(d->'vald_curvas', '[]'::jsonb));
  perform set_config('forja.papelera', 'restaurando', true);
  delete from public.papelera where id = p_id;
  perform set_config('forja.papelera', '', true);
  return dep;
end $$;
