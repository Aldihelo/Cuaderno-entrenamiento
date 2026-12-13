-- ASCENDR · 09: el administrador puede eliminar cualquier cuenta de acceso (no la suya ni la de otro administrador).
-- Los perfiles de deportista de esa cuenta se conservan sin cuenta (user_id pasa a null por la clave ajena)
-- y los deportistas que llevaba un entrenador eliminado pasan al administrador que lo elimina.
create or replace function privado.borrar_cuenta(p_id uuid)
returns text language plpgsql security definer set search_path = 'public' as $$
declare cur text; mail text;
begin
  if not privado.es_superadmin() then raise exception 'Solo el administrador puede eliminar cuentas'; end if;
  if p_id = auth.uid() then raise exception 'No puedes eliminar tu propia cuenta'; end if;
  select rol, email into cur, mail from public.usuarios where id = p_id;
  if cur is null then raise exception 'Usuario no encontrado'; end if;
  if cur = 'admin' then raise exception 'No se puede eliminar a un administrador'; end if;
  update public.deportistas set entrenador_id = auth.uid() where entrenador_id = p_id;
  perform privado.anotar('cuenta eliminada', p_id::text, jsonb_build_object('email', mail, 'rol', cur));
  delete from auth.users where id = p_id;
  return 'ok';
end $$;
revoke all on function privado.borrar_cuenta(uuid) from public, anon;
grant execute on function privado.borrar_cuenta(uuid) to authenticated;

create or replace function public.eliminar_cuenta(p_id uuid)
returns text language sql security invoker set search_path = 'public' as $$ select privado.borrar_cuenta(p_id) $$;
revoke all on function public.eliminar_cuenta(uuid) from public, anon;
grant execute on function public.eliminar_cuenta(uuid) to authenticated;
