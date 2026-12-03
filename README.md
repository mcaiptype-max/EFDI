# EFDI — Efectivo Digital para PyMEs

**Hackatón México 2026 · CoDi + Pey**

**La forma principal de cobrar (v2): tu QR fijo.** El negocio genera su QR fijo una sola vez, lo imprime y lo pega en su mostrador. El cliente lo escanea con su banco, escribe el monto que acordaron —como si pagara en efectivo— y paga. El vendedor lo ve automático en su panel, sin revisar su banco: Pey manda un webhook verificado, se guarda el pago en Supabase y aparece en vivo en la pantalla “Mi QR fijo”.

Sin catálogo, sin precios que actualizar y sin stock que se acabe en la app: el precio de la fruta se acuerda en persona, como siempre, y por eso los precios dinámicos y la manzana agotada ya no son un problema.

> **Nombre:** EFDI — Efectivo Digital. En el código queda "SuperCoDi" como nombre interno (carpeta, claves de almacenamiento y comentarios).
> **Nicho:** negocios en general, PyMEs y MiPyMEs de Puebla, Puebla y Tlaxcala.
> **Pilotos:** Frutas y Verduras El Güero · Abarrotes Doña Mary · Ruta Puebla.

---

## Cómo funciona la v2, la principal: QR fijo

1. **El negocio genera su QR fijo una vez** en **Mi QR fijo** (`/mi-qr`): la app llama a Pey con `amount: 0` (monto libre), concepto “Pago en mostrador” y `expiration: 0` (**QR permanente, no vence**; según la documentación de Pey). El QR se guarda en el celular y en Supabase (tabla `qr_fijo`).
2. **Lo imprime o lo descarga** y lo pega en el mostrador.
3. **El cliente escanea con su banco**, escribe el monto acordado y confirma. No necesita tener EFDI instalada, solo su app bancaria.
4. **El vendedor lo ve al instante** en “Mi QR fijo”: monto, hora y folio/transacción de cada pago, con el total cobrado hoy. Pey avisa por webhook verificado (`codi.qr.payment_received`) y el servidor crea **un pago nuevo por cada cobro** que llega a ese QR, así que dos clientes que pagan lo mismo al mismo tiempo se distinguen por la hora y por la confirmación que el cliente enseña en su banco.
5. El dinero va directo de la cuenta del cliente a la CLABE del negocio, sin comisión y sin que EFDI guarde dinero.

## La v1 como extra opcional: pedidos en la app

Si un negocio sí quiere catálogo y pedidos por app, queda la v1 (QR dinámico): el cliente pide en Frutas, Abarrotes o Ruta Puebla, la app calcula el total y genera un QR único con ese monto ya adentro; el cliente solo confirma en su banco, sin escribir el monto. Es la segunda opción en la Home, bajo “Pedidos en la app (opcional)”.

---


## Qué ya funciona (modo DEMO, sin cuenta)

Sin poner ninguna clave, la app ya corre completa en modo simulado:

1. **Mi QR fijo (v2, principal)** — genera una vez tu QR con monto libre, imprímelo o descárgalo, y mira en vivo cada pago que llega: monto, hora y folio.
2. **Home** — “Mi QR fijo” es lo primero y más grande; luego Cobrar (QR dinámico), Escanear, Enviar y Dividir, y los pedidos en la app como opción secundaria.
3. **Cobrar (v1, dinámico)** — el comerciante escribe monto + concepto y genera su QR.
4. **Catálogo + carrito (v1, opcional)** — elige productos por kilo/pieza, suma el total y paga con CoDi.
5. **Pantalla de pago** — QR + espera + botón **“Simular pago recibido”** → pantalla verde **¡PAGADO!** con folio.
6. **Panel del comerciante** — ventas del día y pedidos en vivo: pagado → en preparación → listo → entregado.
7. **Dividir cuenta** — crea una cuenta entre varias personas, barra de progreso en vivo.
8. **Historial** — pagos con folio, negocio, monto y estado.

Todo mobile-first, en español, con botones enormes y una sola acción por pantalla.
Diseño melón suave: fondo `#FFF8F1`, melón `#FFB88C`, naranja `#FF8A4C`, texto `#2B2118`.

---

## Cómo crear tu cuenta Pey (paso a paso)

Haz esto **hoy**, porque la activación con Banxico tarda ~5 días hábiles.

1. Entra a **portal.pey.mx** y crea tu cuenta (correo + contraseña).
2. **Agrega una cuenta de pago:** ve a Cuentas de pago → Agregar → elige tu banco y escribe tu **CLABE** (18 dígitos). Es la cuenta donde cae el dinero de tus ventas.
3. **Espera la activación:** Pey registra tu cuenta con Banxico. Tarda hasta **5 días hábiles**. Mientras tanto, Pey te da una **cuenta de prueba** que se activa de inmediato: úsala para probar.
4. **Crea tu API key:** en el portal ve a **Developers → Crear API Key**. Cópiala, solo se muestra una vez.
5. **Crea el webhook:** en la misma sección de Developers, registra la URL de tu app en Vercel:
   `https://tu-app.vercel.app/api/webhooks/pey`
   Copia el **secreto del webhook** que te muestra.
6. En tu archivo `.env.local` pon:
   ```
   PEY_API_KEY=tu_api_key_aqui
   PEY_WEBHOOK_SECRET=tu_secreto_aqui
   NEXT_PUBLIC_APP_URL=https://tu-app.vercel.app
   ```

> Sin `PEY_API_KEY` la app sigue funcionando en **modo DEMO** (QR simulado).
> Con la key, el mismo botón genera un **QR CoDi real**.

---

## Cómo correrlo en tu computadora

```bash
cd super-codi
cp .env.example .env.local   # y llena tus claves (o déjalo vacío para DEMO)
npm install
npm run dev
```

Abre **http://localhost:3000** en tu celular (misma Wi-Fi) o en el navegador en modo móvil.
Para producción: `npm run build` y luego `npm start`.

**Supabase (opcional):** si no lo configuras, la app usa datos locales (localStorage).
Para activarlo: crea un proyecto en Supabase → SQL Editor → pega `supabase/schema.sql` →
llena `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local`.

---

## Cómo probar el pago real de $1

### Con el QR fijo (v2, la prueba principal)
1. Pon tu `PEY_API_KEY` real en `.env.local` y reinicia `npm run dev`.
2. En la app, entra a **Mi QR fijo** y genera tu QR (monto libre).
3. Escanea el QR con la app de **tu banco** → Pagar con CoDi → escribe **$1.00 MXN** (o $0.01, el mínimo que recomienda Pey) y autoriza.
4. En segundos debe llegar el webhook de Pey y el pago debe aparecer en la lista de **“Pagos recibidos en vivo”** de Mi QR fijo, con su monto, hora y folio.
5. Si Pey rechaza el QR, genera uno nuevo desde la misma pantalla y revisa el error que muestra.

### Con un pedido / QR dinámico (v1)
1. En la app, entra a **Frutas El Güero** y agrega **1 producto barato** o usa **Cobrar → $1.00 → “Prueba $1”**.
2. Escanea el QR con la app de **tu banco** → Pagar con CoDi → autoriza $1.00 MXN.
3. En segundos debe llegar el webhook de Pey y la pantalla debe cambiar a **¡PAGADO!** en verde.
4. Revisa el folio en **Historial** y que el pedido aparezca en **Mi negocio**.

Si el QR dinámico expira (10 min), genera uno nuevo. Si el webhook no llega, revisa en Vercel → Logs que la URL `/api/webhooks/pey` haya recibido la llamada.

---

## Qué se programó en lo crítico (pago real sincronizado)

Lo que antes era solo DEMO en `localStorage` ahora es pago real entre 2 celulares:

1. **Webhook de Pey verificado de verdad** (`lib/pey.ts`, `app/api/webhooks/pey/route.ts`): verificación Standard Webhooks con HMAC-SHA256, cabeceras `webhook-signature` / `webhook-id` / `webhook-timestamp`, tolerancia de 5 minutos, comparación en tiempo constante y secreto `whsec_...` decodificado en base64. Sin secreto, sin firma o con firma inválida responde 401 y **nunca** marca pagado. Solo el evento `codi.qr.payment_received` marca pagado; otros tipos se confirman con 200 y se ignoran. El payload completo se registra en logs para depurar.
2. **Idempotencia:** el webhook se registra en la tabla `webhook_events` por `webhook-id` y no se procesa dos veces. `marcarPagoPagado` solo actualiza si el pago sigue en `pendiente`; si ya estaba pagado, responde `yaPagado: true` sin duplicar ni avanzar el pedido dos veces.
3. **Supabase real** (`lib/db.ts`, `supabase/schema.sql`): funciones `crearPago`, `buscarPagoPorId`, `buscarPagoPorPeyId`, `marcarPagoPagado`, `crearPedido`, `listarPedidosPorMerchant`, `avanzarPedido`, `listarPagos`, `crearSplit` y `actualizarSplit`. Los pedidos nacen en estado `pendiente` (nuevo valor en el esquema) y solo el webhook los pasa a `pagado`; nunca se prepara un pedido sin pago. Si Supabase no está configurado, todo hace fallback a `localStorage` sin romper la demo.
4. **Sincronización entre 2 celulares:** el pago y el pedido se guardan en el servidor con `POST /api/pagos/guardar` **antes** de mostrar el QR; el webhook lo encuentra por `codiQrId`. (El folio `SC-...` es interno: **no** se manda a Pey como `numRef`, porque Pey solo acepta de 1 a 7 dígitos.) La pantalla de pago consulta `GET /api/pago/[id]` cada 3 segundos y cambia sola a ¡PAGADO! cuando llega el webhook. El panel del comerciante consulta `GET /api/pedidos` cada 3 segundos y además se suscribe a Realtime de Supabase (canal `orders`; `schema.sql` agrega `orders` y `payments` a la publicación `supabase_realtime`).
5. **Simulación solo en DEMO:** `POST /api/simular-pago` responde 403 si hay `PEY_API_KEY`, y el botón "Simular pago recibido" solo aparece en modo demo.
6. **Errores y expiración:** contador de 10 minutos en la pantalla de pago dinámico, mensaje y botón "Generar nuevo QR" al expirar, validación de monto (0 = monto libre para QR fijo, > 0 para QR dinámico, máx $20,000 —límite nuestro, Pey no documenta un máximo—) y concepto ≤ 40 caracteres, mensajes de error de Pey traducidos a español (401 = API key inválida, 403 = cuenta no activada, etc.), y anti doble envío con `X-Idempotency-Key` y botón deshabilitado mientras se crea el cobro.
7. **QR fijo (v2) como principal** (`app/mi-qr/page.tsx`, `lib/qr-fijo.ts`, `app/api/mi-qr/route.ts`, `app/api/mi-qr/pagos/route.ts`, tabla `qr_fijo` en `supabase/schema.sql`): `validarCobro()` ya acepta `amount: 0` como monto libre; `POST /api/crear-cobro` acepta `expiration` (0 = permanente, o ≥ 360 s; el QR fijo usa 0). El QR se guarda en localStorage + `qr_fijo`. El webhook, si el `codiQrId` es un QR fijo, crea **un pago nuevo por cada cobro** con su monto real, folio derivado de `transactionId` y hora (`crearPagoQrFijo` en `lib/db.ts`), en vez de marcar pagado un único registro de $0. Para que eso funcione, el índice en `payments.pey_id` ya no es único (un QR fijo comparte su `pey_id` entre muchos pagos) y `payments.amount` acepta `>= 0`. La pantalla lista los pagos en vivo (polling 3 s + Realtime) y en DEMO tiene un simulador de pago con monto. La Home pone “Mi QR fijo” primero y más grande, y la v1 queda como “Pedidos en la app (opcional)”.

### Cómo probar el pago real $0.01 y $1, paso a paso

1. Crea tu cuenta Pey y tu API key (sección de arriba). Pon `PEY_API_KEY` y `PEY_WEBHOOK_SECRET` en `.env.local` y en Vercel.
2. En Supabase, ejecuta `supabase/schema.sql` (incluye la tabla `webhook_events` y el estado `pendiente`) y pon `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` y en Vercel.
3. Registra el webhook en el portal de Pey: `https://tu-app.vercel.app/api/webhooks/pey`.
4. Corre `npm install && npm run build && npm run dev` y abre la app en **dos celulares** (o dos navegadores): uno como cliente y otro en **Mi negocio**.
5. En el cliente, compra algo de **$0.01 MXN** (usa Cobrar → $0.01) o de **$1.00 MXN**. Escanea el QR con tu app bancaria y autoriza.
6. Sin tocar nada, la pantalla del cliente debe cambiar sola a **¡PAGADO!** en menos de 10 segundos, y el pedido debe aparecer en el panel del comerciante con estado "Pagado — preparar".
7. Si no cambia: revisa Vercel → Logs → busca `[webhook Pey]`. Si dice "Firma inválida", revisa `PEY_WEBHOOK_SECRET`. Si dice "Pago no encontrado", revisa que Supabase esté configurado y que el pago se haya guardado antes del webhook.
8. Prueba también el caso de expiración: genera un QR, espera 10 minutos (o cambia la hora en el código solo para probar) y usa "Generar nuevo QR".

### Qué queda pendiente (NO es lo crítico)

- **Verificar con cuenta Pey real el QR fijo:** la documentación de Pey (openapi.json) ya confirma que `amount: 0` deja que el cliente escriba el monto, que `expiration: 0` es sin vencimiento y que un QR se puede pagar varias veces (cada pago con su `transactionId`). Falta comprobarlo en producción: (a) que `POST /codi/qr` con `amount: 0` y `expiration: 0` responda 201; (b) que el webhook de cada pago al QR fijo cree el pago nuevo con su monto real en Supabase y aparezca en “Mi QR fijo”.
- **Prueba real del QR fijo:** pagar $0.01 y luego $1 escaneando el QR fijo con el banco, y comprobar que aparecen DOS pagos distintos en la lista (mismo QR, montos/horas/folios distintos).
- Cámara real en Escanear (hoy se elige el negocio manualmente, a propósito).
- Enviar dinero real con Pey (hoy es formulario simulado).
- Dividir cuenta con QR por persona (hoy la barra sube en local).
- Login real y alta de negocios con su CLABE desde la app.
- PWA instalable (manifest e íconos).

---

## Cómo subirlo a GitHub y Vercel (lo haces tú manual)

Max lo hace manual para no gastar tokens:

```bash
cd super-codi
git init
git add .
git commit -m "EFDI MVP Hackatón México 2026"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/super-codi.git
git push -u origin main
```

Luego en **vercel.com** → Add New → Project → importa el repo `super-codi` →
en **Environment Variables** pega `PEY_API_KEY`, `PEY_WEBHOOK_SECRET` y
`NEXT_PUBLIC_APP_URL` → Deploy.

> **Nunca** subas `.env.local` a GitHub. Ya está en `.gitignore`.

---

## Estructura del proyecto

```
super-codi/
├── app/
│   ├── page.tsx                 # Home SuperApp (Mi QR fijo primero)
│   ├── mi-qr/page.tsx           # Mi QR fijo (v2, principal)
│   ├── negocio/[id]/page.tsx    # Catálogo + carrito (v1, opcional)
│   ├── carrito/page.tsx         # Confirmar pedido
│   ├── pago/[id]/page.tsx       # QR, espera y ¡PAGADO!
│   ├── cobrar/page.tsx          # Cobrar (comerciante, QR dinámico)
│   ├── escanear/page.tsx        # Escanear para pagar
│   ├── enviar/page.tsx          # Enviar dinero
│   ├── dividir/page.tsx         # Dividir cuenta
│   ├── historial/page.tsx       # Historial y comprobantes
│   ├── comerciante/page.tsx     # Panel del negocio
│   └── api/
│       ├── crear-cobro/route.ts # POST → Pey /codi/qr (real o DEMO, acepta amount 0 y expiration 0 = permanente)
│       ├── mi-qr/route.ts       # POST registrar QR fijo en Supabase
│       ├── mi-qr/pagos/route.ts # GET pagos en vivo del QR fijo
│       ├── pago/[id]/route.ts   # GET estado del pago (polling 3 s)
│       ├── pagos/guardar/route.ts # POST guardar pago+pedido en Supabase
│       ├── pedidos/route.ts     # GET pedidos en vivo
│       ├── pedidos/avanzar/route.ts # POST avanzar pedido
│       ├── webhooks/pey/route.ts# Webhook de Pey (firma verificada; QR fijo crea un pago nuevo por cobro)
│       └── simular-pago/route.ts# Solo DEMO, 403 en modo real
├── components/                  # BigButton, QrCard, MerchantCard, OrderCard, ProgressBar, Header
├── lib/
│   ├── pey.ts                   # Integración REAL con Pey + verificación webhook (amount 0 = monto libre)
│   ├── qr-fijo.ts               # QR fijo: guardar/leer en localStorage + registrar en servidor
│   ├── db.ts                    # Capa de datos Supabase (servidor; qr_fijo, pagos por peyId)
│   ├── sync.ts                  # Guardar en servidor desde el cliente
│   ├── data.ts                  # 3 negocios piloto + productos
│   ├── store.ts                 # Datos locales (fallback DEMO)
│   ├── supabase.ts              # Cliente Supabase (navegador + servidor)
│   └── types.ts                 # Tipos compartidos
├── supabase/schema.sql          # Tablas + datos semilla (incluye qr_fijo)
├── .env.example                 # Variables necesarias (sin valores reales)
└── README.md
```

---

## Qué NO está incluido (a propósito)

- **No guardamos dinero:** EFDI no es monedero ni banco. El dinero va directo a la CLABE del negocio por CoDi/SPEI.
- **No hay préstamos, ni inversión, ni pago con cara.**
- **Login simple:** nombre + teléfono + PIN simulado. Sin CURP, INE ni validación bancaria en el MVP.
- **Escanear con cámara real:** en el MVP se elige el negocio manualmente para que la demo no falle. La cámara se conecta después al QR del comerciante.
- **Verificación del webhook:** ya está implementada (Standard Webhooks, HMAC-SHA256). Lo que falta probar con la key real es que la firma que manda Pey coincida con la verificación; si Pey usa otro formato de secreto, revisa los logs de `[webhook Pey]`.
- **Sin datos personales reales:** los negocios y precios son de ejemplo para la demo.

---

## Flujo para el video demo (2 minutos)

1. Comerciante abre EFDI → **Mi QR fijo** → genera su QR una vez, lo imprime.
2. Cliente escanea ese QR con su banco, escribe **$1** (como efectivo) y paga.
3. El pago aparece al instante en “Pagos recibidos en vivo” de Mi QR fijo, con monto, hora y folio.
4. Como extra, muestra el pedido v1: cliente abre Frutas El Güero → agrega aguacate + jitomate → Pagar con CoDi → pantalla verde ¡PAGADO! + folio, y el pedido aparece en el panel del negocio, que lo avanza a “Listo”.
5. Cierra con Dividir cuenta: 4 personas, barra subiendo a 100%.

**Entrega del hackatón:** 12 de diciembre de 2026 · Resultados: 14 de diciembre.
