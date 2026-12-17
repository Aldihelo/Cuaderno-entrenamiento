-- v5.03 · Ficha de paciente y paciente que también entrena.
-- 1. Número de historia clínica: cada paciente recibe uno correlativo y único que no se puede cambiar.
-- 2. entrenamiento_resumen añade el id del entrenador (para saber si lo lleva el mismo profesional), los mesociclos
--    que tocan la semana pasada o las tres próximas (lo que le ha programado) y el mes de nacimiento y el deporte de su
--    perfil de entrenamiento (para no escribirlos dos veces). Los demás datos personales nuevos (apellidos, nacimiento,
--    sexo, DNI/NIE, teléfono, profesión, deporte y nivel) van en pacientes.datos.ident, protegidos por la RLS de pacientes.
-- Sin datos personales en este archivo.

-- 1. Número de historia clínica
create sequence if not exists public.pacientes_historia_seq;
alter table public.pacientes add column if not exists num_historia bigint;
update public.pacientes p set num_historia = s.n
  from (select id, row_number() over (order by creado, id) as n from public.pacientes) s
 where p.id = s.id and p.num_historia is null;
select setval('public.pacientes_historia_seq', greatest((select coalesce(max(num_historia), 0) from public.pacientes), 1), (select count(*) > 0 from public.pacientes));
alter sequence public.pacientes_historia_seq owned by public.pacientes.num_historia;
alter table public.pacientes alter column num_historia set default nextval('public.pacientes_historia_seq');
alter table public.pacientes alter column num_historia set not null;
create unique index if not exists pacientes_num_historia_uq on public.pacientes (num_historia);
grant usage on sequence public.pacientes_historia_seq to authenticated;
create or replace function privado.historia_fija() returns trigger language plpgsql set search_path = '' as $$
begin new.num_historia := old.num_historia; return new; end $$;
revoke all on function privado.historia_fija() from public;
drop trigger if exists al_cambiar_num_historia on public.pacientes;
create trigger al_cambiar_num_historia before update of num_historia on public.pacientes
  for each row when (old.num_historia is distinct from new.num_historia) execute function privado.historia_fija();

-- 2. Resumen del entrenamiento para el fisio

create or replace function public.entrenamiento_resumen(p_paciente uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare dep uuid;
begin
  if not privado.es_mi_paciente(p_paciente) then return null; end if;
  select deportista_id into dep from public.pacientes where id = p_paciente;
  if dep is null then return null; end if;
  return jsonb_build_object(
    'entrenador', (select coalesce(nullif(u.nombre, ''), u.email) from public.deportistas d left join public.usuarios u on u.id = d.entrenador_id where d.id = dep),
    'entrenador_id', (select d.entrenador_id from public.deportistas d where d.id = dep),
    'bio', (select jsonb_build_object('birth', d.datos -> 'bio' ->> 'birth', 'sport', d.datos -> 'bio' ->> 'sport') from public.deportistas d where d.id = dep),
    'pendiente', (select coalesce((d.datos ->> 'pendienteEntrenador')::boolean, false) from public.deportistas d where d.id = dep),
    'sesiones', coalesce((select jsonb_agg(jsonb_build_object('fecha', r.fecha, 'n', s.n, 'carga', s.carga) order by r.fecha)
        from public.registros r
        cross join lateral (select count(*) filter (where coalesce(x ->> 'status', 'done') <> 'skipped') as n,
                                   sum(case when (x ->> 'rpe') ~ '^[0-9.]+$' and (x ->> 'dur') ~ '^[0-9.]+$' then (x ->> 'rpe')::numeric * (x ->> 'dur')::numeric end) as carga
                              from jsonb_array_elements(coalesce(r.datos -> 'sessions', '[]'::jsonb)) x) s
        where r.deportista_id = dep and r.fecha >= current_date - 27 and s.n > 0), '[]'::jsonb),
    'bienestar', coalesce((select jsonb_agg(b.datos order by b.fecha desc) from (select fecha, datos from public.bienestar where deportista_id = dep and fecha >= current_date - 13 order by fecha desc limit 14) b), '[]'::jsonb),
    'mesos', coalesce((select jsonb_agg(m)
        from public.deportistas d
        cross join lateral jsonb_array_elements(case when jsonb_typeof(d.datos -> 'mesos') = 'array' then d.datos -> 'mesos' else '[]'::jsonb end) m
        where d.id = dep
          and coalesce(m ->> 'start', '') ~ '^\d{4}-\d{2}-\d{2}$'
          and (m ->> 'start')::date <= current_date + 21
          and (m ->> 'start')::date + 7 * greatest(1, case when jsonb_typeof(m -> 'weeks') = 'array' then jsonb_array_length(m -> 'weeks') else 1 end) >= current_date - 7), '[]'::jsonb));
end $$;

revoke all on function public.entrenamiento_resumen(uuid) from public, anon;
grant execute on function public.entrenamiento_resumen(uuid) to authenticated;
