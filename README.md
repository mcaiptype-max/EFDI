# EFDI: Efectivo Digital para PyMEs

**Hackatón México 2026 · CoDi + Pey · Categoría 1: Negocios que cobran y entregan**

EFDI es una app de pagos para PyMEs de Puebla y Tlaxcala hecha con CoDi y Pey. El dinero va directo de la cuenta del cliente a la CLABE del negocio; **EFDI nunca guarda dinero ni datos bancarios**.

> Nombre interno en el código: "SuperCoDi" (carpeta, claves de almacenamiento y comentarios).
> Negocios de ejemplo en la demo: Frutas y Verduras El Güero · Abarrotes Doña Mary · Ruta Puebla.

---

## Ligas

| Liga | Qué es |
|---|---|
| `efdi.vercel.app` | Página de presentación: qué es EFDI, cómo funciona, un celular con la app en modo prueba, video y estado |
| `efdi.vercel.app/app?prueba=1` | La app en **modo prueba**: no llama a Pey ni a Supabase, guarda sus datos aparte en el celular y muestra la franja celeste "Modo prueba" |
| `efdi.vercel.app/app?prueba=0` | La app **real** (borra el modo prueba de ese navegador) |

El video y la lista "Qué ya funciona y qué falta" de la página se cambian en `lib/presentacion.ts`.

## Dos modos en la misma app

Al abrir EFDI se elige **Vendo** o **Compro**. Cada modo tiene su inicio y su barra inferior, y se puede cambiar cuando sea.

| | **Vendo** (negocio) | **Compro** (cliente) |
|---|---|---|
| Forma principal | **QR del mostrador**: se imprime una vez (o se enseña en el celular), el cliente lo escanea con **su banco** y escribe el monto acordado, como si pagara en efectivo | **Escanear el QR de EFDI del negocio**, escribir cuánto paga y aprobarlo en su banco |
| Cómo se paga | El cliente no necesita EFDI, solo su app bancaria | **Cobro por mensaje**: la solicitud CoDi llega a la app del banco del comprador, en su mismo celular, y él la aprueba ahí |
| Qué ve | Cada pago en grande al instante (sonido, vibración, total del día) y la lista de **Cobros** | "Aprueba en tu banco" y luego "Pagaste $X" con su comprobante |
| Extras | Cobrar monto exacto (QR dinámico), QR para pagar con EFDI, Ajustes | Montos rápidos, Mis pagos, Mi cuenta para pagar (solo nombre y celular) |

### Vendo: el QR del mostrador
1. El negocio crea su QR en **Mi QR del mostrador** (`/mi-qr`). La app llama a Pey con `amount: 0` (el cliente escribe el monto) y `expiration: 0` (sin vencimiento según la documentación de Pey; **falta probarlo con una cuenta real**).
2. Imprime el letrero (1 hoja carta) y lo pega en el mostrador.
3. El cliente escanea con su banco, escribe el monto y confirma.
4. Pey avisa por webhook verificado (`codi.qr.payment_received`) y el pago aparece en grande: monto, "Pago N de hoy", hora con segundos y total cobrado hoy. Cada pago al mismo QR se guarda por separado, así que dos pagos iguales se distinguen.

Sin catálogo ni precios que actualizar: el precio de la fruta se acuerda en persona, como siempre.

### Compro: pagar como si fuera efectivo
1. El comprador escanea el **QR de EFDI del negocio** (una liga `/t/<negocio>`, distinta del QR de cobro) con la cámara de EFDI o con la cámara normal.
2. Escribe cuánto paga (o toca $20, $50, $100, $200). Su nombre y celular se recuerdan en su teléfono: la segunda vez es un toque.
3. Toca **Pagar**: EFDI pide a Pey un cobro por mensaje (`POST /codi/pn`) a su celular de 10 dígitos.
4. Le llega una **notificación de su banco**; la toca y confirma con su huella o NIP. La pantalla cambia sola a "Pagaste $X" y el cobro aparece en **Cobros** del negocio.

**Sin catálogo, sin pedidos, sin inventario (decidido el 09/12/2026):** una compra en el puesto dura minutos y el precio se acuerda en persona. EFDI es efectivo digital, no un sistema para administrar el negocio.

**Por qué no paga dentro de EFDI:** un pago CoDi solo se aprueba en la app del banco, y nadie puede escanear su propia pantalla. El cobro por mensaje resuelve las dos cosas sin que EFDI toque el dinero. Si la cámara de EFDI lee un QR de cobro CoDi, le explica al comprador que lo pague desde su banco.

---

## Qué funciona hoy

Sin ninguna clave, la app corre completa en **modo de prueba**: los pagos simulados se marcan en amarillo como "Prueba: no es dinero real".

- [x] Modo Vendo: QR del mostrador (imprimir, descargar o mostrar en pantalla), pagos en vivo, Cobros del día, cobrar monto exacto, QR para pagar con EFDI, Ajustes
- [x] Modo Compro: cámara (lector del navegador + `jsqr` de respaldo), pagar a un negocio, cobro por mensaje, Mis pagos, Mi cuenta
- [x] Webhook de Pey con firma verificada (Standard Webhooks, HMAC-SHA256) e idempotencia
- [x] Supabase opcional: sin él, todo funciona con los datos del celular
- [x] Accesible (WCAG 2.1 AA, revisado con axe), funciona a 320 px y con letra al 200 %
- [ ] **Sin probar con dinero real:** QR del mostrador con `amount: 0` y `expiration: 0`, cobro por mensaje, y el tipo de webhook que manda Pey al pagarse un cobro por mensaje (no aparece en la documentación; el pago se busca por `transactionId`)

---

## Variables de entorno

Copia `.env.example` a `.env.local` (en tu computadora) o pégalas en **Vercel → Settings → Environment Variables**. Sin ellas, la app corre en modo de prueba.

| Variable | Para qué |
|---|---|
| `PEY_API_KEY` | Crear cobros reales en Pey |
| `PEY_WEBHOOK_SECRET` | Verificar que el aviso de pago viene de Pey (`whsec_...`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Base de datos (opcional) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Base de datos (opcional) |
| `SUPABASE_SERVICE_ROLE_KEY` | Base de datos, solo servidor (opcional) |
| `NEXT_PUBLIC_APP_URL` | La liga de tu app en Vercel |

> **Nunca** subas `.env.local` a GitHub: ya está en `.gitignore`.

---

## Cuenta de Pey (fuente: docs.pey.mx)

1. Crea tu perfil en **portal.pey.mx**.
2. **Finanzas** → agrega una cuenta de pago tipo **codi** con tu CLABE. El alta con Banxico tarda unos **5 días hábiles**.
3. **Desarrollador** → **Crear API Key** y vincúlala a la cuenta `codi`.
4. En esa misma key registra el webhook: `https://tu-app.vercel.app/api/webhooks/pey` y copia el secreto `whsec_...`.

Mientras se activa tu cuenta, Pey publica una **cuenta de prueba** que se activa de inmediato. Los pagos a esa cuenta **no se devuelven**: prueba solo con **$0.01**. Pey solo tiene producción, no hay sandbox.

---

## Publicar (GitHub Desktop → GitHub → Vercel)

1. **GitHub Desktop:** cada cambio aparece en *Changes* → escribe un resumen → **Commit to main** → **Push origin**.
2. **Vercel** (una sola vez): Add New → Project → importa el repositorio → Deploy. Desde ahí, **cada push se publica solo**.
3. Con las claves listas: pégalas en Vercel → Settings → Environment Variables → **Redeploy**.
4. **Supabase** (opcional): SQL Editor → pega `supabase/schema.sql` → Run.

Para verlo en tu computadora: `npm install` y luego `npm run dev`, y abre http://localhost:3000. La cámara solo funciona en `localhost` o con https (Vercel).

---

## Prueba real de $1 (cuando tengas la cuenta de Pey)

| Prueba | Pasos | Debe pasar |
|---|---|---|
| QR del mostrador | Crea tu QR → escanéalo con tu banco → paga $0.01 y luego $1 | Aparecen **dos** pagos distintos en Mi QR del mostrador |
| Cobro por mensaje | Modo Compro → paga $1 a un negocio con **tu** celular → aprueba en tu banco | La pantalla cambia sola a "Pagaste $1" y el cobro aparece en Cobros |
| Monto exacto | Vendo → Cobrar monto exacto → $1 → escanea con tu banco | La pantalla cambia sola a ¡PAGADO! |

Si algo no llega: Vercel → Logs → busca `[webhook Pey]`. "Firma inválida" = revisa `PEY_WEBHOOK_SECRET`. "Pago no encontrado" = revisa Supabase.

---

## Estructura del proyecto

```
super-codi/
├── app/
│   ├── page.tsx                  # Página de presentación (/)
│   ├── (app)/                    # Toda la app (el grupo no cambia las ligas)
│   │   ├── layout.tsx            # Columna de celular + franja de modo prueba
│   │   ├── app/                  # /app: elegir modo + Inicio del vendedor
│   ├── mi-qr/                    # QR del mostrador (Vendo, principal)
│   ├── cobrar/, pago/[id]/       # Cobrar monto exacto (QR dinámico en el celular del vendedor)
│   ├── comerciante/              # Cobros (historial del día) + qr-tienda/ (QR para pagar con EFDI)
│   ├── ajustes/                  # Nombre del negocio, sonido, cambiar de modo
│   ├── compro/                   # Inicio, escanear/, pedido/[id]/ (aprobar y comprobante), pedidos/ (Mis pagos), cuenta/
│   ├── negocio/[id]/             # Pagar a un negocio (monto + cobro por mensaje)
│   ├── t/[id]/                   # Liga corta del QR de la tienda
│   ├── fonts/                    # Bricolage Grotesque + Atkinson Hyperlegible (autoalojadas)
│   ├── icon.svg, apple-icon.png  # Logo de EFDI (moneda que se vuelve pixeles)
│   └── api/
│       ├── crear-cobro/          # POST → Pey /codi/qr
│       ├── cobro-celular/        # POST → Pey /codi/pn (cobro por mensaje)
│       ├── webhooks/pey/         # Webhook con firma verificada
│       ├── mi-qr/, pago/[id]/, pagos/guardar/, pedidos/, pedido/[id]/
│       └── simular-pago/         # Solo modo de prueba (403 con clave real)
├── middleware.ts                 # Enciende/apaga el modo prueba con ?prueba=1 / ?prueba=0
├── components/                   # Header + barras de cada modo, BigButton, QrCard, tarjetas
├── lib/
│   ├── pey.ts                    # Integración con Pey + verificación del webhook
│   ├── comprador.ts              # Modo, Mi cuenta para pagar, carrito
│   ├── db.ts, supabase.ts, sync.ts, store.ts   # Datos (Supabase o el celular)
│   ├── prueba.ts, prueba-servidor.ts           # Modo prueba (?prueba=1, cookie efdi_prueba)
│   ├── presentacion.ts                         # Video y estado de la página de presentación
│   └── data.ts, letrero.ts, colores.ts, aviso-pago.ts, qr-fijo.ts, types.ts
└── supabase/schema.sql           # Tablas + datos de ejemplo
```

---

## Lo que EFDI no hace (a propósito)

- **No guarda dinero** ni es banco o monedero: el dinero va directo a la CLABE del negocio por CoDi.
- **No guarda datos bancarios** del comprador: ni CLABE, ni tarjeta, ni contraseñas. Solo nombre y celular, en su propio teléfono.
- **No paga QR CoDi desde la app ni guarda tarjetas:** los pagos se aprueban siempre en la app del banco.
- **Sin catálogo ni pedidos:** el precio se acuerda en persona, como con el efectivo.
- Enviar dinero y Dividir cuenta siguen siendo pantallas simuladas.

## Nota técnica

Next.js **14.2.35** (último parche de la rama 14). La rama 14 ya no recibe más arreglos de seguridad. Desde la página de presentación EFDI usa `middleware` (solo para encender el modo prueba, no protege nada) y `next/image` (solo con imágenes propias de `public/`); no usa rewrites ni Server Actions. Conviene **migrar a Next 16 después del hackatón**.

---

**Entrega del hackatón:** 12 de diciembre de 2026 · **Resultados:** 14 de diciembre de 2026.
