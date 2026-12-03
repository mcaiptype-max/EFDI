// EFDI — tarjeta de negocio en la lista "Negocios cerca de ti".
"use client";

import Link from "next/link";
import type { Merchant } from "@/lib/types";
import { ChevronRight, Star } from "lucide-react";
import { ConIcono, TRAZO } from "./Icono";
import { iconoNegocio } from "./IconoNegocio";

export default function MerchantCard({ merchant }: { merchant: Merchant }) {
  const Icono = iconoNegocio(merchant.id);
  return (
    <Link
      href={`/negocio/${merchant.id}`}
      className="flex items-center gap-4 rounded-3xl border border-borde bg-white p-4 shadow-sm transition-transform duration-150 ease-out active:scale-[0.99]"
    >
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-melonClaro text-naranjaOscuro">
        <Icono aria-hidden size={32} strokeWidth={TRAZO} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-bold text-tinta">{merchant.nombre}</span>
        <span className="block text-sm text-tintaSuave">
          {merchant.ciudad}, a {merchant.distancia}
        </span>
        <span className="mt-1 block text-sm font-bold text-naranjaOscuro">
          <ConIcono icono={Star} tam={16} className="!justify-start">{merchant.rating}, entrega {merchant.tiempo}</ConIcono>
        </span>
      </span>
      <ChevronRight aria-hidden size={24} strokeWidth={TRAZO} className="shrink-0 text-naranja" />
    </Link>
  );
}
