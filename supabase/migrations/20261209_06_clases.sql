-- Clases: sesiones para grupos que no se asignan a ningún deportista (ejercicio y tiempo de ejecución).
-- Solo las ve y gestiona el administrador.

create table if not exists public.clases (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null default 'A' check (tipo in ('A','B','C','D','Libre')),
  notas text not null default '',
  bloques jsonb not null default '[]'::jsonb check (jsonb_typeof(bloques) = 'array'),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index if not exists clases_tipo_idx on public.clases (tipo);

alter table public.clases enable row level security;

create policy "clases: admin ve" on public.clases for select to authenticated using ((select privado.es_superadmin()));
create policy "clases: admin crea" on public.clases for insert to authenticated with check ((select privado.es_superadmin()));
create policy "clases: admin edita" on public.clases for update to authenticated using ((select privado.es_superadmin())) with check ((select privado.es_superadmin()));
create policy "clases: admin borra" on public.clases for delete to authenticated using ((select privado.es_superadmin()));

revoke all on public.clases from anon;
revoke truncate, trigger, references on public.clases from authenticated;
grant select, insert, update, delete on public.clases to authenticated;
