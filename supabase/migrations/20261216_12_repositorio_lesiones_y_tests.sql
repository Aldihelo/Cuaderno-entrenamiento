-- v4.01 · Repositorio: ficha ampliada de los test y variantes de protocolo en las lesiones.
-- Sin datos personales. Mismas políticas RLS que ya tienen las tablas (ver: con sesión; editar: gestores).

alter table public.tests
  add column if not exists tipo text not null default '' check (tipo in ('', 'ortopedico', 'funcional')),
  add column if not exists evalua text not null default '',
  add column if not exists positivo text not null default '',
  add column if not exists signos text not null default '',
  add column if not exists validez text not null default '',
  add column if not exists fiabilidad text not null default '',
  add column if not exists referencia text not null default '',
  add column if not exists resultado text not null default 'num' check (resultado in ('num', 'posneg')),
  add column if not exists complementarios jsonb not null default '[]'::jsonb check (jsonb_typeof(complementarios) = 'array'),
  add column if not exists lesiones jsonb not null default '[]'::jsonb check (jsonb_typeof(lesiones) = 'array');

comment on column public.tests.complementarios is 'ids de otros tests que lo complementan';
comment on column public.tests.lesiones is 'ids de las lesiones en las que se recomienda (apartado «Test recomendados»)';

alter table public.lesiones
  add column if not exists variantes jsonb not null default '[]'::jsonb check (jsonb_typeof(variantes) = 'array'),
  add column if not exists fuente text not null default '';

comment on column public.lesiones.variantes is '[{id, nombre, fases}] cuando el protocolo tiene variantes (p. ej., meniscectomía o sutura); fases = la primera variante';
