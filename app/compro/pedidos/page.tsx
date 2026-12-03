// EFDI — Mis pedidos (modo Compro): todo lo que pedí o pagué desde
// este celular, lo más reciente primero.
"use client";

import { useEffect, useState } from "react";
import BigButton from "@/components/BigButton";
import TarjetaPedido from "@/components/TarjetaPedido";
import { BottomNav, Header } from "@/components/Header";
import { misCompras } from "@/lib/mis-compras";
import type { Order, Payment } from "@/lib/types";
import { ReceiptText } from "lucide-react";
import { TRAZO } from "@/components/Icono";

export default function MisPedidos() {
  const [compras, setCompras] = useState<{ pago: Payment; pedido: Order | null }[] | null>(null);

  useEffect(() => {
    const cargar = () => setCompras(misCompras());
    cargar();
    const t = setInterval(cargar, 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <div>
      <Header titulo="Mis pedidos" subtitulo="Lo que pediste o pagaste desde este celular." />
      <div className="px-5 pt-5">
        {compras === null ? (
          <p aria-busy="true" className="text-lg text-tintaSuave">Revisando tus pedidos…</p>
        ) : compras.length === 0 ? (
          <div className="rounded-3xl border border-borde bg-white p-6 text-center">
            <ReceiptText aria-hidden size={40} strokeWidth={TRAZO} className="mx-auto text-naranjaOscuro" />
            <p className="mt-2 text-lg font-bold text-tinta">Todavía no has pedido nada.</p>
            <p className="text-tintaSuave">Escanea el QR de una tienda para empezar.</p>
            <div className="mt-4">
              <BigButton href="/compro/escanear">Escanear QR de la tienda</BigButton>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
            {compras.map((c) => (
              <li key={c.pago.id}>
                <TarjetaPedido pago={c.pago} pedido={c.pedido} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
