-- SuperCoDi — esquema de Supabase (PostgreSQL)
-- Cómo usarlo: en tu proyecto de Supabase > SQL Editor > pega todo
-- este archivo y ejecútalo. Después pon en Vercel (Environment
-- Variables): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY y
-- SUPABASE_SERVICE_ROLE_KEY (esta última es obligatoria).
-- Seguridad: el público solo puede LEER pagos, pedidos, negocios y
-- productos; todo lo demás lo escribe el servidor (ver RLS abajo).
-- Se puede ejecutar VARIAS VECES sin error: borra y recrea las
-- políticas, y no duplica los negocios ni los productos semilla.

-- 1. Usuarios (nombre + teléfono + PIN simulado, sin login complejo)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  pin text, -- PIN de 4 dígitos (demo). En producción: hash, nunca texto plano.
  rol text not null default 'cliente' check (rol in ('cliente', 'comerciante')),
  created_at timestamptz not null default now()
);

-- 2. Negocios (PyMEs de Puebla / Tlaxcala)
create table if not exists merchants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, -- ej: 'frutas-el-guero'
  nombre text not null,
  tipo text not null check (tipo in ('frutas', 'abarrotes', 'ruta')),
  descripcion text,
  ciudad text not null default 'Puebla, Puebla',
  distancia text,
  rating numeric(2,1) default 4.5,
  emoji text default '🏪',
  tiempo text,
  bank_account_id text, -- bankAccountId de Pey (CLABE del negocio)
  owner_id uuid references users(id),
  created_at timestamptz not null default now()
);

-- 3. Productos
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  nombre text not null,
  precio numeric(10,2) not null check (precio > 0),
  unidad text not null default 'pieza',
  emoji text default '📦',
  categoria text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. Pedidos
-- estado "pendiente": pedido creado, esperando el pago CoDi.
-- El webhook de Pey lo pasa a "pagado" al confirmar el pago.
-- Nunca se prepara un pedido en "pendiente".
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id),
  cliente_nombre text not null default 'Cliente',
  items jsonb not null default '[]', -- [{nombre, cantidad, precio}]
  total numeric(10,2) not null check (total > 0),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'pagado', 'en_preparacion', 'listo', 'entregado')),
  tipo text not null default 'recoger' check (tipo in ('recoger', 'entrega')),
  created_at timestamptz not null default now()
);

-- Si la tabla ya existía con el check viejo (sin "pendiente"), se actualiza:
alter table orders drop constraint if exists orders_estado_check;
alter table orders add constraint orders_estado_check
  check (estado in ('pendiente', 'pagado', 'en_preparacion', 'listo', 'entregado'));
alter table orders alter column estado set default 'pendiente';

-- 5. Pagos (CoDi / Pey). El dinero NO se guarda aquí, solo el registro.
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  folio text unique not null, -- ej: SC-20261201-0001
  pey_id text, -- IDC de Banxico / id de Pey (modo real)
  order_id uuid references orders(id),
  merchant_id uuid references merchants(id),
  concept text not null,
  amount numeric(10,2) not null check (amount > 0),
  status text not null default 'pendiente'
    check (status in ('pendiente', 'pagado', 'expirado', 'fallido')),
  modo text not null default 'demo' check (modo in ('demo', 'real')),
  qr_string text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- 5b. QR fijo (v2, forma PRINCIPAL de cobrar). Un negocio tiene UN QR
-- fijo (un codiQrId con monto libre) que cobra muchas veces. Se guarda
-- aquí para que el webhook sepa que ese codiQrId es un QR fijo y cree
-- UN pago nuevo en `payments` por cada cobro que llegue.
create table if not exists qr_fijo (
  id text primary key, -- folio del QR, ej: QR-FIJO-20261201-0001
  pey_id text unique not null, -- codiQrId de Pey
  concept text not null default 'Pago en mostrador',
  qr_string text,
  modo text not null default 'demo' check (modo in ('demo', 'real')),
  created_at timestamptz not null default now()
);

-- Nombre del negocio del QR (para que un cliente que lo escanea con
-- EFDI sepa a quién le paga).
alter table qr_fijo add column if not exists negocio text;
-- Llave del negocio: huella (SHA-256) de la llave secreta que el servidor
-- le da al celular que creó el QR. Sin ella no se ven los cobros de ese QR.
alter table qr_fijo add column if not exists llave_hash text;

-- Migración para bases ya creadas con el esquema viejo:
-- 1) El monto de un pago puede ser 0 solo como marcador (el QR fijo en
--    sí NO se guarda como pago; sus cobros sí, con su monto real > 0).
alter table payments drop constraint if exists payments_amount_check;
alter table payments add constraint payments_amount_check check (amount >= 0);
-- 2) Quitar el índice ÚNICO viejo en pey_id (impedía el 2º pago al mismo QR fijo).
drop index if exists payments_pey_id_unique;
create index if not exists payments_pey_id_idx on payments(pey_id) where pey_id is not null;

-- 6. Cuentas divididas
create table if not exists splits (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  total numeric(10,2) not null check (total > 0),
  pagado numeric(10,2) not null default 0,
  participantes jsonb not null default '[]', -- [{nombre, monto, pagado}]
  estado text not null default 'abierta' check (estado in ('abierta', 'completa')),
  created_at timestamptz not null default now()
);

-- 7. Eventos de webhook (idempotencia: un webhook-id solo se procesa una vez)
create table if not exists webhook_events (
  id text primary key, -- webhook-id que envía Pey en la cabecera
  tipo text,
  payload jsonb,
  created_at timestamptz not null default now()
);

-- Un pey_id solo debe marcarse pagado una vez EN EL FLUJO DINÁMICO (v1).
-- PERO un QR fijo (v2) comparte UN mismo pey_id (codiQrId) entre MUCHOS
-- pagos: cada cobro crea una fila nueva en payments con ese mismo pey_id.
-- Por eso el índice en pey_id NO es único: es solo un índice de búsqueda.
-- La idempotencia del QR fijo vive en el folio (único por transacción).
create index if not exists payments_pey_id_idx on payments(pey_id) where pey_id is not null;

-- Seguridad (RLS). TODAS las escrituras las hace el servidor de EFDI
-- con SUPABASE_SERVICE_ROLE_KEY, que se salta RLS. La llave pública
-- (anon) va dentro de la página, así que solo puede LEER lo necesario:
-- pagos y pedidos (para verlos al instante con Realtime) y negocios y
-- productos. Nadie con la llave pública puede crear ni cambiar un pago.
-- Por eso SUPABASE_SERVICE_ROLE_KEY es obligatoria en Vercel.
alter table users enable row level security;
alter table merchants enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table payments enable row level security;
alter table splits enable row level security;
alter table webhook_events enable row level security;
alter table qr_fijo enable row level security;

-- Borra las políticas de versiones anteriores (que dejaban escribir).
do $$
declare t text;
begin
  foreach t in array array['users','merchants','products','orders','payments','splits','webhook_events','qr_fijo'] loop
    execute format('drop policy if exists %I on public.%I', 'demo: lectura pública', t);
    execute format('drop policy if exists %I on public.%I', 'demo: escritura pública', t);
    execute format('drop policy if exists %I on public.%I', 'demo: leer', t);
    execute format('drop policy if exists %I on public.%I', 'demo: insertar', t);
    execute format('drop policy if exists %I on public.%I', 'demo: actualizar', t);
    execute format('drop policy if exists %I on public.%I', 'publico: leer', t);
  end loop;
end $$;

-- Permisos de las tablas. Los proyectos nuevos de Supabase ya NO dan
-- permisos automáticos a las tablas creadas con SQL: sin esto, hasta el
-- servidor recibe "permission denied for table payments".
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
revoke all on all tables in schema public from anon, authenticated;
grant select on merchants, products to anon, authenticated;

-- Lectura pública SOLO del catálogo de ejemplo (negocios y productos).
-- Pagos y pedidos ya no son públicos: los lee el servidor, y cada negocio
-- ve solo los suyos con su llave (ver lib/db.ts, verificarLlaveQr).
-- users (tiene PIN), splits, webhook_events y qr_fijo tampoco son públicos.
create policy "publico: leer" on merchants for select using (true);
create policy "publico: leer" on products for select using (true);

-- Datos semilla: 3 negocios piloto (los mismos de lib/data.ts)
insert into merchants (slug, nombre, tipo, descripcion, ciudad, distancia, rating, emoji, tiempo) values
  ('frutas-el-guero', 'Frutas y Verduras El Güero', 'frutas', 'Fruta y verdura fresca del día, por kilo.', 'Puebla, Puebla', '0.8 km', 4.8, '🍎', '15-25 min'),
  ('abarrotes-dona-mary', 'Abarrotes Doña Mary', 'abarrotes', 'Tu tiendita de siempre: despensa, limpieza y antojos.', 'Puebla, Puebla', '1.2 km', 4.9, '🛒', '10-20 min'),
  ('ruta-puebla', 'Ruta Puebla — Reparto del Barrio', 'ruta', 'Reparto en ruta por colonias de Puebla y Tlaxcala.', 'Tlaxcala', 'Ruta de hoy: 3 paradas', 4.7, '🚚', 'Hoy 4:00 - 6:00 p.m.')
on conflict (slug) do nothing;

-- Productos semilla (se ligan por slug del negocio).
-- Primero se borran duplicados de corridas anteriores y se crea un
-- índice único (negocio + nombre) para que "on conflict" los evite.
delete from products a using products b
  where a.ctid < b.ctid and a.merchant_id = b.merchant_id and a.nombre = b.nombre;
create unique index if not exists products_merchant_nombre_idx on products(merchant_id, nombre);
insert into products (merchant_id, nombre, precio, unidad, emoji, categoria)
select m.id, seed.nombre, seed.precio, seed.unidad, seed.emoji, seed.categoria from (values
  ('frutas-el-guero', 'Aguacate Hass', 68, 'kg', '🥑', 'Frutas'),
  ('frutas-el-guero', 'Jitomate saladet', 28, 'kg', '🍅', 'Verduras'),
  ('frutas-el-guero', 'Plátano de Chiapas', 24, 'kg', '🍌', 'Frutas'),
  ('frutas-el-guero', 'Fresa fresca', 85, 'kg', '🍓', 'Frutas'),
  ('abarrotes-dona-mary', 'Huevo blanco (12 pzas)', 48, 'paquete', '🥚', 'Despensa'),
  ('abarrotes-dona-mary', 'Leche entera 1 L', 29, 'litro', '🥛', 'Despensa'),
  ('abarrotes-dona-mary', 'Tortillas (1 kg)', 24, 'kg', '🌮', 'Despensa'),
  ('abarrotes-dona-mary', 'Arroz (1 kg)', 28, 'kg', '🍚', 'Despensa'),
  ('ruta-puebla', 'Canasta básica de la semana', 299, 'paquete', '🧺', 'Paquetes'),
  ('ruta-puebla', 'Canasta de fruta (5 kg)', 149, 'paquete', '🍇', 'Paquetes')
) as seed(slug, nombre, precio, unidad, emoji, categoria)
join merchants m on m.slug = seed.slug
on conflict do nothing;

-- Realtime: la app se suscribe a cambios de orders y payments para
-- mostrar pagos y pedidos "al instante". Supabase solo emite esos
-- cambios si las tablas están en la publicación supabase_realtime.
-- (Si no, igual funciona el respaldo de consultar cada 3 segundos.)
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['orders', 'payments'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
