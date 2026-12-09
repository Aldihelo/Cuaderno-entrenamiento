-- Catálogo común de readaptación: tests y lesiones (con sus fases, objetivos y tests por fase).
-- No contiene datos personales: lo que se asigna a cada deportista se copia en su perfil (deportistas.datos),
-- que ya está protegido por RLS. Ver: cualquier usuario con sesión. Crear, editar y borrar: gestores.

create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text not null default '',
  unidad text not null default '',
  bilateral boolean not null default false,
  mejor text not null default 'mayor' check (mejor in ('mayor','menor')),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index if not exists tests_nombre_uq on public.tests (lower(nombre));

create table if not exists public.lesiones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text not null default '',
  fases jsonb not null default '[]'::jsonb check (jsonb_typeof(fases) = 'array'),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index if not exists lesiones_nombre_uq on public.lesiones (lower(nombre));

alter table public.tests enable row level security;
alter table public.lesiones enable row level security;

create policy "tests: usuarios ven" on public.tests for select to authenticated using (true);
create policy "tests: gestor crea" on public.tests for insert to authenticated with check ((select privado.es_admin()));
create policy "tests: gestor edita" on public.tests for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "tests: gestor borra" on public.tests for delete to authenticated using ((select privado.es_admin()));

create policy "lesiones: usuarios ven" on public.lesiones for select to authenticated using (true);
create policy "lesiones: gestor crea" on public.lesiones for insert to authenticated with check ((select privado.es_admin()));
create policy "lesiones: gestor edita" on public.lesiones for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "lesiones: gestor borra" on public.lesiones for delete to authenticated using ((select privado.es_admin()));

revoke all on public.tests, public.lesiones from anon;
revoke truncate, trigger, references on public.tests, public.lesiones from authenticated;
grant select, insert, update, delete on public.tests, public.lesiones to authenticated;
