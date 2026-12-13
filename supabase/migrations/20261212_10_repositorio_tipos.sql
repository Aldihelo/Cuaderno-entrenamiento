-- ASCENDR · 10: clasificación de los ejercicios del repositorio y tipos propios («Otro»).
-- ejercicios.tipo: 'movilidad' | 'activacion' | 'estiramiento' | 'fuerza' | id de un tipo propio (tabla tipos, clase 'ejercicio')
-- ejercicios.miembro: 'inf' (miembro inferior) | 'sup' (miembro superior) | null
-- ejercicios.planos: planos de movimiento (sagital, frontal, transversal)
alter table public.ejercicios
  add column if not exists tipo text,
  add column if not exists miembro text,
  add column if not exists planos text[] not null default '{}';
alter table public.ejercicios add constraint ejercicios_miembro_chk check (miembro is null or miembro in ('inf','sup'));
alter table public.ejercicios add constraint ejercicios_planos_chk check (planos <@ array['sagital','frontal','transversal']::text[]);

-- tipos propios: clasificaciones del repositorio (clase 'ejercicio') y tipos de ejercicio en la pauta (clase 'rol')
create table if not exists public.tipos (
  id text primary key default gen_random_uuid()::text,
  clase text not null check (clase in ('ejercicio','rol')),
  nombre text not null check (length(btrim(nombre)) between 1 and 60),
  orden integer not null default 0,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index if not exists tipos_clase_nombre on public.tipos (clase, lower(nombre));
alter table public.tipos enable row level security;
revoke all on public.tipos from public, anon;
grant select, insert, update, delete on public.tipos to authenticated;
create policy "tipos: ver" on public.tipos for select to authenticated using (true);
create policy "tipos: gestor crea" on public.tipos for insert to authenticated with check ((select privado.es_admin()));
create policy "tipos: admin edita" on public.tipos for update to authenticated using ((select privado.es_superadmin())) with check ((select privado.es_superadmin()));
create policy "tipos: admin borra" on public.tipos for delete to authenticated using ((select privado.es_superadmin()));
create trigger t_tipos before update on public.tipos for each row execute function public.tocar();

-- tipos de bloque: los entrenadores los crean; solo el administrador los cambia o los borra
drop policy if exists "tipos_bloque: gestor edita" on public.tipos_bloque;
drop policy if exists "tipos_bloque: gestor borra" on public.tipos_bloque;
create policy "tipos_bloque: admin edita" on public.tipos_bloque for update to authenticated using ((select privado.es_superadmin())) with check ((select privado.es_superadmin()));
create policy "tipos_bloque: admin borra" on public.tipos_bloque for delete to authenticated using ((select privado.es_superadmin()));
