-- Cada deportista tiene un entrenador asignado. El entrenador solo ve y modifica a sus deportistas;
-- el administrador ve y gestiona a todos y es el único que crea, elimina y asigna.
alter table public.deportistas add column if not exists entrenador_id uuid references auth.users(id) on delete set null;
create index if not exists deportistas_entrenador_idx on public.deportistas(entrenador_id);

-- ¿El deportista dep está asignado al entrenador que llama (y este sigue teniendo rol de gestor)?
create or replace function privado.es_mi_entrenado(dep uuid)
 returns boolean language sql stable security definer set search_path to 'public'
as $$
  select exists(select 1 from public.deportistas d join public.usuarios u on u.id = auth.uid()
                 where d.id = dep and d.entrenador_id = auth.uid() and u.rol in ('admin','entrenador'));
$$;
revoke execute on function privado.es_mi_entrenado(uuid) from public, anon;
grant execute on function privado.es_mi_entrenado(uuid) to authenticated;

-- deportistas
drop policy if exists "deportistas: admin o el propio deportista ve" on public.deportistas;
drop policy if exists "deportistas: admin crea" on public.deportistas;
drop policy if exists "deportistas: admin edita" on public.deportistas;
drop policy if exists "deportistas: admin borra" on public.deportistas;
create policy "deportistas: ver (admin, su entrenador o el propio deportista)" on public.deportistas for select to authenticated
  using ((select privado.es_superadmin()) or user_id = (select auth.uid()) or (entrenador_id = (select auth.uid()) and (select privado.es_admin())));
create policy "deportistas: crear (solo admin)" on public.deportistas for insert to authenticated
  with check ((select privado.es_superadmin()));
create policy "deportistas: editar (admin o su entrenador)" on public.deportistas for update to authenticated
  using ((select privado.es_superadmin()) or (entrenador_id = (select auth.uid()) and (select privado.es_admin())))
  with check ((select privado.es_superadmin()) or (entrenador_id = (select auth.uid()) and (select privado.es_admin())));
create policy "deportistas: eliminar (solo admin)" on public.deportistas for delete to authenticated
  using ((select privado.es_superadmin()));

-- registros, bienestar y garmin: admin, su entrenador o el propio deportista
drop policy if exists "registros: admin o propio" on public.registros;
create policy "registros: admin, su entrenador o propio" on public.registros for all to authenticated
  using ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id))
  with check ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id));
drop policy if exists "bienestar: admin o propio" on public.bienestar;
create policy "bienestar: admin, su entrenador o propio" on public.bienestar for all to authenticated
  using ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id))
  with check ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id));
drop policy if exists "garmin: admin o propio" on public.garmin;
create policy "garmin: admin, su entrenador o propio" on public.garmin for all to authenticated
  using ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id))
  with check ((select privado.es_superadmin()) or privado.es_mi_entrenado(deportista_id) or privado.es_mi_deportista(deportista_id));

-- usuarios: cada uno ve el suyo; el admin ve todos (los entrenadores ya no ven la lista de cuentas)
drop policy if exists "usuarios: ver el propio o admin" on public.usuarios;
create policy "usuarios: ver el propio o el administrador" on public.usuarios for select to authenticated
  using (id = (select auth.uid()) or (select privado.es_superadmin()));

-- papelera, registro de actividad y consentimientos de otros: solo el administrador
drop policy if exists "papelera: gestor ve" on public.papelera;
drop policy if exists "papelera: gestor vacía" on public.papelera;
create policy "papelera: admin ve" on public.papelera for select to authenticated using ((select privado.es_superadmin()));
create policy "papelera: admin vacía" on public.papelera for delete to authenticated using ((select privado.es_superadmin()));
drop policy if exists "auditoria: gestor ve" on public.auditoria;
create policy "auditoria: admin ve" on public.auditoria for select to authenticated using ((select privado.es_superadmin()));
drop policy if exists "consentimientos: ver el propio o gestor" on public.consentimientos;
create policy "consentimientos: ver el propio o el administrador" on public.consentimientos for select to authenticated
  using (user_id = (select auth.uid()) or (select privado.es_superadmin()));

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
  perform set_config('forja.papelera', 'restaurando', true);
  delete from public.papelera where id = p_id;
  perform set_config('forja.papelera', '', true);
  return dep;
end $$;

-- registro de actividad: cambios de entrenador
create or replace function privado.audit_entrenador()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.entrenador_id is distinct from old.entrenador_id then
    perform privado.anotar('Entrenador asignado', new.nombre,
      jsonb_build_object('entrenador', (select email from public.usuarios where id = new.entrenador_id),
                         'antes', (select email from public.usuarios where id = old.entrenador_id)));
  end if;
  return new;
end $$;
revoke execute on function privado.audit_entrenador() from public, anon, authenticated;
drop trigger if exists al_asignar_entrenador on public.deportistas;
create trigger al_asignar_entrenador after update of entrenador_id on public.deportistas
  for each row execute function privado.audit_entrenador();

-- Los perfiles que ya existen quedan asignados al administrador (hasta ahora los gestionaba él).
update public.deportistas set entrenador_id = (select id from public.usuarios where rol = 'admin' order by creado limit 1)
 where entrenador_id is null;
