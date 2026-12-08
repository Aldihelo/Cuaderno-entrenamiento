-- Auditoría 2026-12-08, punto 11: registro del consentimiento informado (RGPD).
create table if not exists public.consentimientos(
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  version text not null,
  aceptado_en timestamptz not null default now(),
  primary key (user_id, version)
);
alter table public.consentimientos enable row level security;
create policy "consentimientos: cada uno registra el suyo" on public.consentimientos for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "consentimientos: ver el propio o gestor" on public.consentimientos for select to authenticated
  using (user_id = (select auth.uid()) or (select privado.es_admin()));
revoke all on public.consentimientos from anon;
revoke update, delete, truncate, trigger, references on public.consentimientos from authenticated;
