// EFDI — fila de un pedido o pago del comprador (Inicio y Mis pedidos).
"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { horaMx, mxnCorto } from "@/lib/data";
import type { Order, Payment } from "@/lib/types";
import { TRAZO } from "./Icono";

export function estadoCorto(pago: Payment, pedido: Order | null): { texto: string; tono: "accion" | "dinero" | "aviso" | "neutro" } {
  if (pago.status !== "pagado") {
    const vencido = Date.now() - new Date(pago.createdAt).getTime() > 600_000;
    return vencido ? { texto: "Solicitud vencida", tono: "aviso" } : { texto: "Aprueba en tu banco", tono: "accion" };
  }
  if (!pedido) return { texto: "Pagado", tono: "dinero" };
  const t: Record<string, string> = {
    pendiente: "Pagado",
    pagado: "Pagado",
    en_preparacion: "Preparando",
    listo: pedido.tipo === "entrega" ? "En camino" : "Listo para recoger",
    entregado: "Entregado",
  };
  return { texto: t[pedido.estado] ?? "Pagado", tono: pedido.estado === "entregado" ? "neutro" : "dinero" };
}

const TONOS = {
  accion: "bg-melonClaro text-naranjaOscuro",
  dinero: "bg-dineroClaro text-dinero",
  aviso: "bg-avisoClaro text-tinta",
  neutro: "bg-fondo text-tintaSuave",
};

export default function TarjetaPedido({ pago, pedido }: { pago: Payment; pedido: Order | null }) {
  const e = estadoCorto(pago, pedido);
  return (
    <Link
      href={`/compro/pedido/${encodeURIComponent(pago.id)}`}
      className="flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-tinta/5"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-bold text-tinta">{pago.merchantNombre}</span>
        <span className="block text-sm text-tintaSuave tabular-nums">
          {horaMx(pago.paidAt ?? pago.createdAt)}, {pedido ? `${pedido.items.reduce((s, i) => s + i.cantidad, 0)} piezas` : "pago en el puesto"}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="font-display text-xl font-extrabold tabular-nums text-tinta">{mxnCorto(pago.amount)}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${TONOS[e.tono]}`}>{e.texto}</span>
      </span>
      <ChevronRight aria-hidden size={22} strokeWidth={TRAZO} className="shrink-0 text-naranja" />
    </Link>
  );
}
