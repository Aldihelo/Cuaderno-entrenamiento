-- Preferencias de cada cuenta (notificaciones leídas) y catálogo común de tipos de bloque.
-- Además, «deportistas.actualizado» se actualiza en cada cambio (para refrescar y para el guardado sin conexión).

create table if not exists public.preferencias (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb check (jsonb_typeof(datos) = 'object'),
  actualizado timestamptz not null default now()
);
alter table public.preferencias enable row level security;
create policy "preferencias: ver las propias" on public.preferencias for select to authenticated using (user_id = (select auth.uid()));
create policy "preferencias: crear las propias" on public.preferencias for insert to authenticated with check (user_id = (select auth.uid()));
create policy "preferencias: editar las propias" on public.preferencias for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.preferencias from anon;
revoke truncate, trigger, references on public.preferencias from authenticated;
grant select, insert, update on public.preferencias to authenticated;
create trigger t_preferencias before update on public.preferencias for each row execute function public.tocar();

-- Tipos de bloque: los de serie (fuerza, resistencia, flexibilidad, activación, autoevaluación) se pueden
-- renombrar y recolorear; los nuevos, además, eliminar. Un color por tipo.
create table if not exists public.tipos_bloque (
  id text primary key check (id ~ '^[a-z0-9_-]{1,40}$'),
  nombre text not null check (length(nombre) between 1 and 60),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  variables jsonb not null default '[]'::jsonb check (jsonb_typeof(variables) = 'array'),
  orden int not null default 100,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
alter table public.tipos_bloque enable row level security;
create policy "tipos_bloque: ver" on public.tipos_bloque for select to authenticated using (true);
create policy "tipos_bloque: gestor crea" on public.tipos_bloque for insert to authenticated with check ((select privado.es_admin()));
create policy "tipos_bloque: gestor edita" on public.tipos_bloque for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "tipos_bloque: gestor borra" on public.tipos_bloque for delete to authenticated using ((select privado.es_admin()));
revoke all on public.tipos_bloque from anon;
revoke truncate, trigger, references on public.tipos_bloque from authenticated;
grant select, insert, update, delete on public.tipos_bloque to authenticated;
create trigger t_tipos_bloque before update on public.tipos_bloque for each row execute function public.tocar();

drop trigger if exists t_deportistas on public.deportistas;
create trigger t_deportistas before update on public.deportistas for each row execute function public.tocar();
