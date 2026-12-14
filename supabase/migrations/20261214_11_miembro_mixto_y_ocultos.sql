-- ASCENDR · 11: miembro mixto (MX) en el repositorio y tipos de serie que se pueden eliminar.
-- ejercicios.miembro: 'inf' | 'sup' | 'mix' (mixto: inferior y superior; el carácter del esfuerzo usa la tabla de MS) | null
alter table public.ejercicios drop constraint if exists ejercicios_miembro_chk;
alter table public.ejercicios add constraint ejercicios_miembro_chk check (miembro is null or miembro in ('inf','sup','mix'));

-- oculto = eliminado por el administrador. Para los tipos de serie (Fuerza, Activación… y las clasificaciones
-- fuerza, movilidad, activación, estiramiento) es la única forma de quitarlos: la app deja de ofrecerlos,
-- pero lo que ya los usa conserva su nombre.
alter table public.tipos_bloque add column if not exists oculto boolean not null default false;
alter table public.tipos add column if not exists oculto boolean not null default false;
