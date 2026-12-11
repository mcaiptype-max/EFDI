# Versión 2 (en pausa)

Pantallas y piezas de una versión anterior de EFDI (pedidos con carrito,
dividir la cuenta, enviar dinero, historial y el primer escáner). La app
actual se enfocó en el **QR del mostrador** y en **Compro** (pagar a un
negocio), así que estas piezas ya no tienen enlaces y se movieron aquí.

- No se compilan ni se publican: `tsconfig.json` excluye esta carpeta.
- Se guardan para retomarlas después (por ejemplo, pedidos para entregar
  a domicilio). Para volver a usar una pantalla, regrésala a
  `app/(app)/<nombre>/` y revisa que sus imports sigan existiendo.

| Pieza | Era |
|---|---|
| `app/pantallas/carrito` | Carrito de pedido con QR dinámico |
| `app/pantallas/dividir` | Dividir una cuenta entre varias personas |
| `app/pantallas/enviar` | Enviar dinero a una persona |
| `app/pantallas/historial` | Historial de pagos del cliente |
| `app/pantallas/escanear` | Primer escáner (hoy es `/compro/escanear`) |
| `app/api/pedidos/avanzar` | Avanzar un pedido: preparando → listo → entregado |
| `app/api/pedidos/route.ts` | Lista de pedidos y de **todos** los pagos (se retiró: cada negocio ahora ve solo los suyos con su llave) |
| `components/OrderCard.tsx`, `components/ProgressBar.tsx` | Tarjeta de pedido y barra de progreso |
