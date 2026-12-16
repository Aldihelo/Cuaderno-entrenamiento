-- v4.01 · Seguridad (aviso del asesor de Supabase «Function Search Path Mutable»):
-- fija el search_path de privado.planes_compartidos. Solo usa funciones de pg_catalog, así que basta con un search_path vacío.
alter function privado.planes_compartidos(jsonb) set search_path = '';
