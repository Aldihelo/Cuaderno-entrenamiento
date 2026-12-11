-- ASCENDR · 08: cada entrenador puede crear su propio perfil de entrenamiento («Mi entrenamiento»).
-- Solo su propio perfil: con su correo, asignado a sí mismo y si aún no existe un perfil con ese correo.
-- Crear perfiles de otros deportistas sigue siendo solo del administrador.

create or replace function privado.mi_correo_libre()
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select not exists (
    select 1 from public.deportistas d
    join public.usuarios u on u.id = auth.uid()
    where lower(d.email) = lower(u.email)
  );
$$;
revoke all on function privado.mi_correo_libre() from public, anon;
grant execute on function privado.mi_correo_libre() to authenticated;

create policy "deportistas: crear su propio perfil (entrenador)"
  on public.deportistas
  for insert
  to authenticated
  with check (
    (select privado.es_admin())
    and entrenador_id = (select auth.uid())
    and lower(email) = (select lower(u.email) from public.usuarios u where u.id = (select auth.uid()))
    and (select privado.mi_correo_libre())
  );
