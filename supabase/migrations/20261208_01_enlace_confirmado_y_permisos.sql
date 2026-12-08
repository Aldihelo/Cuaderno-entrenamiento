-- Auditoría 2026-12-08, puntos 2 y 7.
-- 2) Un perfil solo se enlaza con una cuenta cuyo correo esté confirmado.
create or replace function public.nuevo_usuario()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  insert into public.usuarios(id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  if new.email_confirmed_at is not null then
    update public.deportistas set user_id = new.id
     where user_id is null and email is not null and lower(email) = lower(new.email);
  end if;
  return new;
end $$;

-- Al confirmar el correo, se enlaza el perfil que tenga ese correo.
create or replace function public.usuario_confirmado()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.deportistas set user_id = new.id
     where user_id is null and email is not null and lower(email) = lower(new.email);
  end if;
  return new;
end $$;
drop trigger if exists al_confirmar_usuario on auth.users;
create trigger al_confirmar_usuario after update of email_confirmed_at on auth.users
  for each row execute function public.usuario_confirmado();

create or replace function public.enlazar_deportista()
 returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.email is distinct from coalesce(old.email,'') or new.user_id is null then
    if new.email is null or new.email = '' then
      new.user_id := null;
    else
      select id into new.user_id from auth.users
       where lower(email) = lower(new.email) and email_confirmed_at is not null limit 1;
    end if;
  end if;
  new.actualizado := now();
  return new;
end $$;

-- Las funciones de disparador no se llaman desde la API.
revoke execute on function public.nuevo_usuario(), public.usuario_confirmado(), public.enlazar_deportista(), public.tocar() from public, anon, authenticated;
revoke execute on function public.cambiar_rol(uuid, text) from public, anon;
grant execute on function public.cambiar_rol(uuid, text) to authenticated;

-- 7) El rol anónimo no necesita acceso a ninguna tabla; los usuarios con sesión
--    no necesitan TRUNCATE, TRIGGER ni REFERENCES (RLS sigue decidiendo el resto).
revoke all on all tables in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke truncate, trigger, references on tables from authenticated;
