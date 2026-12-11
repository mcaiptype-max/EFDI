// SuperCoDi — tarjeta de pedido para el panel del comerciante.
// El comerciante avanza el pedido con UN solo botón grande.
"use client";

import type { Order } from "@/lib/types";
import { mxn } from "@/lib/data";
import { Banknote, ChefHat, CircleCheck, Clock, Package, ShoppingBag, Truck, type LucideIcon } from "lucide-react";
import { ConIcono } from "./Icono";

const ETIQUETAS: Record<Order["estado"], { texto: string; icono: LucideIcon }> = {
  pendiente: { texto: "Pendiente de pago", icono: Clock },
  pagado: { texto: "Pagado, por preparar", icono: Banknote },
  en_preparacion: { texto: "En preparación", icono: ChefHat },
  listo: { texto: "Listo para entregar", icono: CircleCheck },
  entregado: { texto: "Entregado", icono: Package },
};

const SIGUIENTE: Record<Order["estado"], string | null> = {
  pendiente: null, // Sin pago no se prepara.
  pagado: "Empezar a preparar",
  en_preparacion: "Marcar como listo",
  listo: "Marcar como entregado",
  entregado: null,
};

export default function OrderCard({ order, onAvanzar }: { order: Order; onAvanzar: (id: string) => void }) {
  return (
    <div className="rounded-3xl border border-borde bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-tinta">{order.cliente}</p>
          <p className="text-sm text-tintaSuave">
            <ConIcono icono={order.tipo === "entrega" ? Truck : ShoppingBag} tam={16} className="!justify-start">
              {order.tipo === "entrega" ? "A domicilio" : "Recoger en tienda"}
            </ConIcono>
          </p>
        </div>
        <p className="text-xl font-extrabold text-tinta">{mxn(order.total)}</p>
      </div>

      {order.tipo === "entrega" && order.direccion && (
        <p className="mt-2 text-base text-tinta">Entregar en: {order.direccion}</p>
      )}

      <ul className="mt-3 space-y-1 text-base text-tinta">
        {order.items.map((item, i) => (
          <li key={i}>
            {item.cantidad} × {item.nombre}: {mxn(item.precio * item.cantidad)}
          </li>
        ))}
      </ul>

      <p className="mt-3 inline-block rounded-full bg-melonClaro px-3 py-1 text-sm font-bold text-naranjaOscuro">
        <ConIcono icono={ETIQUETAS[order.estado].icono} tam={16}>{ETIQUETAS[order.estado].texto}</ConIcono>
      </p>

      {SIGUIENTE[order.estado] && (
        <button
          type="button"
          onClick={() => onAvanzar(order.id)}
          className="mt-3 block w-full rounded-2xl bg-naranja px-4 py-3 text-lg font-bold text-white transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          {SIGUIENTE[order.estado]}
        </button>
      )}
    </div>
  );
}
