-- v7.03 · Marca «RM» de cada ejercicio de la biblioteca (Rendimiento › Fuerza › RM solo sigue los marcados).
-- Peso muerto y press banca quedan marcados. La copia de la biblioteca del administrador incluye la marca.
alter table public.ejercicios add column if not exists rm boolean not null default false;
update public.ejercicios set rm = true where lower(nombre) in ('peso muerto','press banca');

CREATE OR REPLACE FUNCTION public.iniciar_biblioteca(p_modo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  insert into public.ejercicios (nombre, descripcion, video, tipo, miembro, planos, rm, propietario)
    select e.nombre, e.descripcion, e.video, e.tipo, e.miembro, e.planos, e.rm, yo from public.ejercicios e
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
