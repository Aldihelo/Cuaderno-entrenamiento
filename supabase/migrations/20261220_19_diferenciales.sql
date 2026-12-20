-- v5.08 · diagnóstico diferencial: una fila por cuadro clínico de cada biblioteca (solo la ve y edita su profesional)
create table public.diferenciales (
  id uuid primary key default gen_random_uuid(),
  propietario uuid not null default auth.uid() references auth.users(id) on delete cascade,
  region text not null default 'Otra',
  cuadro text not null,
  lesiones jsonb not null default '[]'::jsonb check (jsonb_typeof(lesiones) = 'array'),
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object'),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index diferenciales_prop_cuadro_u on public.diferenciales (propietario, lower(cuadro));
alter table public.diferenciales enable row level security;
create policy "diferenciales: ver la propia" on public.diferenciales for select to authenticated using (propietario = (select auth.uid()));
create policy "diferenciales: crear en la propia" on public.diferenciales for insert to authenticated with check (propietario = (select auth.uid()) and (select privado.es_profesional()));
create policy "diferenciales: editar la propia" on public.diferenciales for update to authenticated using (propietario = (select auth.uid())) with check (propietario = (select auth.uid()));
create policy "diferenciales: borrar de la propia" on public.diferenciales for delete to authenticated using (propietario = (select auth.uid()));
revoke all on public.diferenciales from anon;
grant select, insert, update, delete on public.diferenciales to authenticated;

-- la copia de la biblioteca (y «Traer novedades») también trae el diagnóstico diferencial, con los ids de la propia biblioteca
create or replace function public.iniciar_biblioteca(p_modo text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  yo uuid := auth.uid();
  src uuid;
  m jsonb := '{}'::jsonb;
  nuevos_t uuid[] := '{}';
  nuevos_l uuid[] := '{}';
  r record; nid uuid; n_ej int := 0; n_dd int := 0;
begin
  if yo is null or not privado.es_profesional() then raise exception 'Solo los profesionales tienen biblioteca'; end if;
  if p_modo not in ('copia', 'blanco', 'novedades') then raise exception 'Modo no válido'; end if;
  select id into src from public.usuarios where rol = 'admin' order by creado limit 1;
  if src = yo then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'propia') on conflict do nothing;
    return jsonb_build_object('ejercicios', 0, 'tests', 0, 'lesiones', 0, 'diferenciales', 0);
  end if;
  if p_modo = 'blanco' then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'blanco') on conflict (usuario_id) do nothing;
    return jsonb_build_object('ejercicios', 0, 'tests', 0, 'lesiones', 0, 'diferenciales', 0);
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

  -- v5.08: diagnóstico diferencial (por nombre del cuadro clínico)
  insert into public.diferenciales (region, cuadro, lesiones, datos, propietario)
    select d.region, d.cuadro, privado.remap_ids(d.lesiones, m), privado.remap_ids(d.datos, m), yo from public.diferenciales d
     where d.propietario = src and not exists (select 1 from public.diferenciales x where x.propietario = yo and lower(x.cuadro) = lower(d.cuadro));
  get diagnostics n_dd = row_count;

  if p_modo = 'copia' then
    insert into public.bibliotecas (usuario_id, origen) values (yo, 'copia');
  else
    update public.bibliotecas set novedades = now() where usuario_id = yo;
  end if;
  return jsonb_build_object('ejercicios', n_ej, 'tests', coalesce(array_length(nuevos_t, 1), 0), 'lesiones', coalesce(array_length(nuevos_l, 1), 0), 'diferenciales', n_dd);
end $function$;
