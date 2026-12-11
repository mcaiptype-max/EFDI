-- EFDI — migración de privacidad (11/12/2026). Córrela UNA vez en
-- Supabase → SQL Editor, ANTES de publicar la versión con la llave del negocio.
-- 1) Columna para la huella de la llave del negocio.
alter table qr_fijo add column if not exists llave_hash text;

-- 2) Pagos y pedidos dejan de ser públicos (antes cualquiera con la llave
--    pública podía leerlos todos). Ahora solo los lee el servidor.
drop policy if exists "publico: leer" on payments;
drop policy if exists "publico: leer" on orders;
revoke select on payments, orders from anon, authenticated;

-- 3) Comprobación: debe decir "false" en las dos filas.
select 'payments' as tabla, has_table_privilege('anon', 'public.payments', 'select') as anon_puede_leer
union all
select 'orders', has_table_privilege('anon', 'public.orders', 'select');
