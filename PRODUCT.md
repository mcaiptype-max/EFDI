# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Vendedor (usuario principal del panel):** dueños y encargados de PyMEs y MiPyMEs de Puebla, Puebla y Tlaxcala: fruterías, abarrotes, puestos de tianguis y reparto en ruta. Son de dos perfiles por igual, y el diseño debe servir a ambos:
  - personas mayores (aprox. 45-65 años), poco digitales, que hoy cobran en efectivo y usan poco más que WhatsApp;
  - jóvenes (aprox. 18-35 años) que ayudan en el negocio familiar y sí son digitales.
- **Su trabajo:** cobrar sin efectivo y saber al instante, sin revisar su banco, que el pago llegó, cuánto fue y a qué hora.
- **Cliente (comprador):** paga escaneando el QR del negocio con la app de su propio banco. No necesita tener EFDI instalada; en la v1 sí usa la app para pedir.
- **Jurado del Hackatón México 2026 (CoDi + Pey):** evalúa el proyecto en la categoría 1, "Negocios que cobran y entregan", sobre todo con el video demo.

## Product Purpose

EFDI (Efectivo Digital) hace que cobrar digital se sienta como cobrar en efectivo. El dinero va directo de la cuenta del cliente a la CLABE del negocio por CoDi (vía la API de Pey), sin comisión, sin terminal y sin que EFDI guarde dinero.

Éxito, por igual en las próximas dos semanas:
- que un vendedor real (sea mayor o joven) cobre y confirme un pago sin ayuda, y
- que el jurado lo entienda y le convenza en el video demo. Diseñar para el vendedor real es lo que convence al jurado.

## Positioning

- **Forma principal (v2): QR fijo, estático y permanente, con monto libre.** El negocio lo genera una vez, lo imprime y lo pega; el cliente escribe el monto acordado, como si pagara en efectivo; el pago aparece solo en el panel del vendedor, con monto, hora y folio. No hay catálogo, precios ni stock que mantener: el precio se acuerda en persona, por eso sirve con precios que cambian a diario.
- **Entrega (categoría 1):** el vendedor entrega la mercancía en el momento en que ve el pago confirmado en su celular, sin dudar si le pagaron. Así es natural y rápido para un negocio pequeño.
- **En pausa (v1): pedidos en la app con QR dinámico.** La app calculaba el total y el pedido pasaba de pagado a en preparación, listo y entregado. Está guardado en `v2-en-pausa/`.
- La idea debe verse como propia: **sin compararla con otras apps de pago** en ninguna parte.

## Operating Context

- El panel del vendedor se usa:
  - en **puestos de calle y tianguis**: sol, ruido, prisa, manos ocupadas, celular a un lado;
  - en **mostradores de tienda**: interior, celular junto a la caja.
- Dispositivo típico: **celular Android sencillo**: pantalla chica, gama baja, datos móviles limitados.
- El QR fijo vive impreso en papel en el mostrador; el cliente lo escanea con la app de su banco.
- Comprobación de un pago: el vendedor compara el monto y la hora en su panel con la confirmación que el cliente le enseña en su banco.

## Capabilities and Constraints

- Stack existente: Next.js 14 (App Router), TypeScript, Tailwind, Supabase, qrcode. Pagos: API de Pey (`POST https://api.pey.mx/codi/qr`) y webhook `codi.qr.payment_received` con firma Standard Webhooks.
- Modo DEMO sin claves (QR simulado y botón para simular pagos) y modo real con `PEY_API_KEY`.
- Español de México; horas en formato de 12 h (a.m./p.m.); moneda MXN.
- Pantallas: Inicio, Mi QR fijo, Mi negocio (panel), Cobrar, Escanear, Enviar, Dividir, Historial, catálogo y carrito (v1), pantalla de pago.
- Simulados a propósito en el MVP: cámara para escanear, envío de dinero real, dividir cuenta con QR por persona, inicio de sesión real.
- Nombre en código: SuperCoDi (provisional). Nombre del producto: EFDI — Efectivo Digital. No cambiarlo sin que Max lo pida.
- El diseño visual actual (melón suave y naranja) **no es un compromiso**: puede cambiar.

## Brand Commitments

- Nombre: EFDI — Efectivo Digital.
- Voz: español de México, cercano, de "tú", sin jerga financiera ni técnica para el vendedor.
- Nada de comparaciones con otras apps de pago.

## Evidence on Hand

- Negocios piloto **de ejemplo** (no son clientes reales): Frutas y Verduras El Güero, Abarrotes Doña Mary, Ruta Puebla; con precios de referencia en `lib/data.ts`.
- No hay testimonios, usuarios reales, métricas ni cifras de mercado: no inventarlos.
- Pendiente: demo con un pago real de $1 con CoDi.

## Product Principles

1. **Como el efectivo:** cobrar no debe pedir más pasos que recibir un billete.
2. **Confirmación imposible de no ver:** el vendedor sabe de un vistazo, con prisa y bajo el sol, que llegó un pago, cuánto y a qué hora.
3. **Sirve a la señora y al hijo:** si una persona poco digital no lo usa sola, no está terminado.
4. **Honesto con el dinero:** nunca mostrar un pago como recibido sin confirmación real; el modo DEMO siempre se ve como DEMO.
5. **Ligero:** funciona en un Android sencillo con datos limitados.

## Accessibility & Inclusion

- Texto grande y legible, alto contraste para uso en exteriores con sol directo.
- Zonas táctiles grandes, una acción principal por pantalla, uso con una mano.
- No depender solo del color para decir "pagado" (también ícono y texto).
- Funcionar en pantallas chicas y conexiones lentas.
