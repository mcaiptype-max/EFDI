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

/** En curso = falta aprobar (sin vencer) o ya pagado pero sin entregar. */
export function enCurso(c: { pago: Payment; pedido: Order | null }): boolean {
  if (c.pago.status !== "pagado") return Date.now() - new Date(c.pago.createdAt).getTime() <= 600_000;
  return Boolean(c.pedido && c.pedido.estado !== "entregado");
}
