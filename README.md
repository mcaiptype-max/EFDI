<p align="center">
  <img src="docs/banner.png" alt="EFDI, Efectivo digital: cobra con CoDi como si fuera efectivo" width="100%">
</p>

<p align="center">
  <a href="https://efdi.vercel.app"><b>Ver la presentación</b></a> ·
  <a href="https://efdi.vercel.app/app?prueba=1"><b>Probar la demo</b></a> ·
  <a href="https://efdi.vercel.app/app?prueba=0"><b>Abrir la app real</b></a>
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-111111?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white">
  <img alt="CoDi con Pey" src="https://img.shields.io/badge/CoDi-Pey-552583">
  <img alt="Accesible WCAG 2.1 AA" src="https://img.shields.io/badge/WCAG_2.1-AA-166534">
  <img alt="Hackatón México 2026" src="https://img.shields.io/badge/Hackat%C3%B3n_M%C3%A9xico-2026-FDB927">
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/Licencia-MIT-4B4357"></a>
</p>

---

**EFDI** es una app de cobro para PyMEs de Puebla y Tlaxcala hecha con **CoDi** y **Pey**. El negocio imprime su QR una vez; el cliente lo escanea con la app de su banco, escribe el monto y el negocio ve el pago en su celular al momento.

El dinero va directo de la cuenta del cliente a la cuenta del negocio. **EFDI no cobra comisión, no guarda dinero y no guarda datos bancarios.**

> Hackatón México 2026 · CoDi + Pey · **Categoría 1: Negocios que cobran y entregan**

## Para el jurado (en 1 minuto)

| Qué revisar | Dónde está |
|---|---|
| **Video (2:59)** | [youtu.be/K1Ia6SeLbPg](https://youtu.be/K1Ia6SeLbPg): dos pagos reales de $10 con CoDi (1:03 Banco → QR del mostrador, 1:39 EFDI → EFDI) y las 3 formas de cobrar (2:03) |
| **Usa CoDi con la API de Pey** | [`lib/pey.ts`](lib/pey.ts): `crearCobro()` llama `POST /codi/qr` (QR del mostrador con monto libre y QR de monto exacto) y `crearCobroCelular()` llama `POST /codi/pn` (solicitud de cobro al celular del cliente) |
| **El pago se confirma solo** | [`app/api/webhooks/pey/route.ts`](app/api/webhooks/pey/route.ts): verifica la firma HMAC-SHA256 del aviso de Pey (`verificarFirmaWebhook()`), procesa cada aviso una sola vez y lo guarda en Supabase |
| **Categoría 1: cobran y entregan** | El negocio ve el pago confirmado en su celular, con monto, hora y sonido ([`app/(app)/mi-qr/page.tsx`](app/(app)/mi-qr/page.tsx)), y entrega la mercancía en ese momento, sin dudar si le pagaron |
| **Probado con dinero real** | 10/12/2026: un pago al QR del mostrador (`codi.qr.payment_received`) y un cobro por mensaje (`codi.pn.payment_received`), de $0.10 cada uno. 14/12/2026: los mismos dos flujos con $10 cada uno, grabados en el video. 15/12/2026: cobro con QR de monto exacto ($20). Las 3 formas de cobrar, probadas con dinero real. Firma del aviso válida en todos |
| **Seguridad** | Solo el aviso firmado de Pey marca un pago como pagado: [`lib/db.ts`](lib/db.ts) (`crearPago`) no acepta ese estado desde el navegador ni deja cambiar el monto de un cobro. **Cada negocio ve solo sus cobros** con una llave secreta ligada a su celular (`verificarLlaveQr`); pagos y pedidos no son públicos en Supabase. Límite contra spam ([`lib/limite.ts`](lib/limite.ts)), rutas que solo aceptan peticiones de EFDI y cabeceras de seguridad (CSP, anti-iframe) en [`next.config.js`](next.config.js) y [`middleware.ts`](middleware.ts) |
| **Calidad** | `npm test`: 20 pruebas (firma del webhook, validaciones, seguridad de pagos, pagos al QR del mostrador, llave del negocio y límite). `npm run lint` sin errores. `npm audit`: 0 vulnerabilidades |
| **Pruébalo sin dinero** | [efdi.vercel.app/app?prueba=1](https://efdi.vercel.app/app?prueba=1) |

## Así se ve

<table>
  <tr>
    <td align="center"><img src="public/presentacion/miqr.webp" width="200" alt="QR del mostrador"><br><b>1. QR del mostrador</b><br>Se crea una vez y se imprime</td>
    <td align="center"><img src="public/presentacion/aviso.webp" width="200" alt="Aviso de pago"><br><b>2. Aviso al momento</b><br>Monto, hora y número del día</td>
    <td align="center"><img src="public/presentacion/cobros.webp" width="200" alt="Cobros del día"><br><b>3. Cobros</b><br>Lo de hoy, sumado solo</td>
  </tr>
  <tr>
    <td align="center"><img src="public/presentacion/pagar.webp" width="200" alt="Pagar a un negocio"><br><b>Compro: elige el monto</b></td>
    <td align="center"><img src="public/presentacion/aprobar.webp" width="200" alt="Aprobar en el banco"><br><b>Lo aprueba en su banco</b></td>
    <td align="center"><img src="public/presentacion/pagaste.webp" width="200" alt="Pago confirmado"><br><b>Pago con comprobante</b></td>
  </tr>
</table>

<sub>Capturas en modo prueba.</sub>

## Qué hace

| | **Vendo** (negocio) | **Compro** (cliente) |
|---|---|---|
| Forma principal | **QR del mostrador**: el cliente lo escanea con su banco y escribe el monto acordado, como si pagara en efectivo | Escanea el QR de la tienda con EFDI, escribe cuánto paga y le llega una **solicitud de cobro** a su banco |
| Lo que necesita el cliente | Solo la app de su banco | EFDI y CoDi activado en su banco |
| Lo que ve | Cada pago en grande, con sonido y vibración, y la lista de **Cobros** | "Aprueba en tu banco" y luego su comprobante |
| Extras | Cobrar monto exacto (QR de una sola venta), QR para pagar con EFDI, Ajustes | Montos rápidos, Mis pagos, Mi cuenta |

**Cobra y entrega:** en cuanto el pago aparece en el celular del negocio, se entrega la mercancía. No hay que revisar la app del banco ni esperar a que el cliente enseñe su comprobante.

**Sin catálogo ni inventario:** en un puesto el precio se acuerda en persona, como siempre. EFDI es efectivo digital, no un sistema para administrar el negocio.

**Consejos de primera vez:** cada pantalla explica lo importante una sola vez. El botón **?** y "Ver consejos otra vez" en Ajustes o Cuenta los regresan.

## Cómo viaja un pago

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant B as App de su banco
    participant X as CoDi (Banxico)
    participant P as Pey
    participant E as EFDI
    actor N as Negocio
    C->>B: Escanea el QR del mostrador y escribe el monto
    B->>X: Confirma el pago
    X-->>P: Dinero directo a la CLABE del negocio
    P->>E: Webhook firmado (codi.qr.payment_received)
    E->>E: Verifica la firma y guarda el pago
    E-->>N: Aviso con monto, hora y sonido
    N->>C: Entrega la mercancía
```

## Qué ya funciona

| | Estado |
|---|---|
| Pago real con CoDi al QR del mostrador, con monto libre | ✅ Probado con dinero real |
| Webhook de Pey verificado (HMAC-SHA256, Standard Webhooks) y guardado en Supabase | ✅ Probado con dinero real |
| Cobro por mensaje (`codi.pn.payment_received`): escanear con EFDI y aprobar en el banco | ✅ Probado con dinero real |
| Flujo completo en modo prueba, sin dinero | ✅ |
| Accesibilidad: teclado, lector de pantalla, 320 px y letra al 200 % (revisado con axe) | ✅ |
| Seguridad de pagos: solo el webhook firmado marca "pagado" y nadie puede cambiar montos (con pruebas automáticas) | ✅ |
| Límite contra spam en solicitudes de cobro y creación de QR | ✅ |
| `npm audit` sin vulnerabilidades (Next.js 15.5) | ✅ |
| Cobrar monto exacto con dinero real | ⏳ Por probar |

## Pruébalo

| Liga | Qué es |
|---|---|
| [efdi.vercel.app](https://efdi.vercel.app) | Presentación con la app funcionando dentro de un teléfono y notas que explican cada pantalla |
| [efdi.vercel.app/app?prueba=1](https://efdi.vercel.app/app?prueba=1) | **Modo prueba:** no llama a Pey ni a Supabase y no mueve dinero. Se distingue por la franja celeste |
| [efdi.vercel.app/app?prueba=0](https://efdi.vercel.app/app?prueba=0) | **App real:** crea cobros CoDi de verdad. Piloto: hoy cobra a una sola cuenta |

## Tecnología

| Parte | Qué se usa |
|---|---|
| Aplicación | Next.js 15 (App Router) con React 19, TypeScript, Tailwind CSS. Pensada para celular: botones grandes y una acción por pantalla |
| Cobros | API de Pey: `POST /codi/qr` (QR del mostrador con monto libre y QR de monto exacto) y `POST /codi/pn` (cobro por mensaje) |
| Confirmación | Webhook en `/api/webhooks/pey`: firma HMAC-SHA256, tolerancia de 5 minutos y cada aviso se procesa una sola vez |
| Datos | Supabase (Postgres). La app consulta al servidor cada 3 segundos; el público solo puede leer el catálogo de ejemplo y todo lo demás pasa por el servidor |
| Seguridad | Un pago solo pasa a "pagado" con el webhook firmado de Pey: el servidor nunca acepta ese estado desde el navegador ni deja cambiar el monto de un cobro. `npm audit`: 0 vulnerabilidades |
| Modo prueba | `?prueba=1` guarda una cookie: sin Pey, sin Supabase y con los datos del celular aparte |
| Lector de QR | `BarcodeDetector` del navegador con `jsqr` de respaldo |

## Correrlo en tu computadora

```bash
npm install
npm run dev      # app en http://localhost:3000
npm test         # pruebas: validación de cobros, firma del webhook, seguridad de pagos y llave del negocio
npm run lint     # revisión de código (ESLint)
```

Sin variables de entorno, todo corre en modo prueba. La cámara solo funciona en `localhost` o con https.

### Variables de entorno

Copia `.env.example` a `.env.local`, o ponlas en **Vercel → Settings → Environment Variables**.

| Variable | Tipo | Para qué |
|---|---|---|
| `PEY_API_KEY` | Secreta | Crear cobros reales en Pey |
| `PEY_WEBHOOK_SECRET` | Secreta | Verificar que el aviso de pago viene de Pey (`whsec_...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Secreta | Base de datos desde el servidor (obligatoria con Supabase) |
| `NEXT_PUBLIC_SUPABASE_URL` | Pública | Base de datos |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Pública | Base de datos, solo lectura del catálogo de ejemplo |
| `NEXT_PUBLIC_APP_URL` | Pública | La liga de la app |

> `.env.local` está en `.gitignore`: las llaves nunca se suben a GitHub.

### Base de datos

En Supabase → **SQL Editor**, pega [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**. Crea las tablas y los permisos (el público solo lee el catálogo de ejemplo; pagos y pedidos solo los lee el servidor). Se puede correr varias veces. Si ya tenías la base, basta con [`supabase/migracion-privacidad.sql`](supabase/migracion-privacidad.sql).

### Cuenta de Pey ([docs.pey.mx](https://docs.pey.mx))

1. Crea tu perfil en [portal.pey.mx](https://portal.pey.mx).
2. **Finanzas** → agrega una cuenta de pago tipo **codi** con tu CLABE. El alta con Banxico tarda unos **5 días hábiles**.
3. **Desarrollador** → crea una API Key ligada a esa cuenta.
4. En esa misma key registra el webhook `https://tu-app.vercel.app/api/webhooks/pey` y copia el secreto.

Pey solo tiene producción: prueba con montos pequeños ($0.01).

## Estructura

```
super-codi/
├── app/
│   ├── page.tsx                 # Presentación (/)
│   ├── (app)/                   # La app (el grupo no cambia las ligas)
│   │   ├── app/                 # /app: elegir modo e inicio de Vendo
│   │   ├── mi-qr/               # QR del mostrador
│   │   ├── cobrar/, pago/[id]/  # Cobrar monto exacto
│   │   ├── comerciante/         # Cobros y QR para pagar con EFDI
│   │   ├── ajustes/             # Negocio, sonido, modo y consejos
│   │   ├── compro/              # Inicio, escanear, aprobar, Mis pagos, Cuenta
│   │   ├── negocio/[id]/        # Pagar a un negocio (cobro por mensaje)
│   │   └── t/[id]/              # Liga corta del QR de la tienda
│   └── api/                     # crear-cobro, cobro-celular, webhooks/pey, mi-qr, qr-codi…
├── components/                  # Encabezado, barras, botones, consejos, teléfono de la demo
├── lib/                         # pey.ts, db.ts, prueba.ts, consejos.ts, guia-demo.ts…
├── tests/                       # Pruebas (npm test)
├── v2-en-pausa/                 # Pantallas de una versión anterior, guardadas (no se publican)
├── middleware.ts                # Modo prueba con ?prueba=1 / ?prueba=0
├── public/marca/                # Logo y kit de marca
└── supabase/schema.sql          # Tablas, permisos y datos de ejemplo
```

## Lo que EFDI no hace (a propósito)

- **No guarda dinero** ni es banco o monedero: el pago va por CoDi directo a la cuenta del negocio.
- **No guarda datos bancarios** del cliente: ni CLABE, ni tarjeta, ni contraseñas.
- **No aprueba pagos por el cliente:** cada pago se aprueba en la app de su banco.
- **No cobra comisión.** Pey no cobra por usar su API por ahora.

## Lo que sigue

- **Una cuenta por negocio:** que cada negocio registre su CLABE desde la app y Pey le deposite directo (`POST /bank-account` y `bankAccountId`, que EFDI ya sabe enviar).
- Actualizar a Next.js 16.

## Componentes previos y de terceros

**Código previo:** ninguno. Todo el código de EFDI se escribió durante el hackatón (el repositorio empieza el 2 de diciembre de 2026).

| Tipo | Qué se usó |
|---|---|
| Librerías de código abierto | Next.js, React, React DOM, TypeScript, Tailwind CSS, PostCSS, Autoprefixer, @supabase/supabase-js, qrcode, jsQR, lucide-react, ESLint, tsx |
| Servicios | API de Pey (CoDi): QR de cobro, solicitudes de cobro al celular y webhooks de pago · Supabase (base de datos) · Vercel (hospedaje) · GitHub |
| Tipografías | Bricolage Grotesque y Atkinson Hyperlegible (SIL Open Font License) |
| Video | Personajes y fondos generados con IA (ChatGPT, imágenes) · animación con GSAP · captura y edición con Playwright y FFmpeg · música: "In the Hall of the Mountain King", Kevin MacLeod (incompetech.com), Creative Commons BY 4.0 |
| Asistencia de IA | Claude (Anthropic) como asistente para programar, revisar la seguridad, diseñar la página y editar el video. La idea, las decisiones del producto y las pruebas con dinero real son del autor |

## Equipo

**Max**, estudiante de Comercio Internacional en la BUAP, Puebla.

## Licencia

[MIT](LICENSE): puedes usar, copiar y modificar el código dando crédito.

<sub>Nombre interno en el código: SuperCoDi. Negocios de ejemplo de la demo: Frutas y Verduras El Güero, Abarrotes Doña Mary y Ruta Puebla.</sub>
