// EFDI — mis compras (lado comprador), leídas de este celular.
"use client";

import { buscarPago, listarPedidos } from "./store";
import { misPedidosIds } from "./comprador";
import type { Order, Payment } from "./types";

export function misCompras(): { pago: Payment; pedido: Order | null }[] {
  const pedidos = listarPedidos();
  return misPedidosIds()
    .map((folio) => buscarPago(folio))
    .filter((p): p is Payment => Boolean(p))
    .map((pago) => ({ pago, pedido: pago.orderId ? pedidos.find((o) => o.id === pago.orderId) ?? null : null }));
}

/** Por aprobar = la solicitud sigue vigente en el banco del comprador. */
export function enCurso(c: { pago: Payment; pedido: Order | null }): boolean {
  return c.pago.status !== "pagado" && Date.now() - new Date(c.pago.createdAt).getTime() <= 600_000;
}
