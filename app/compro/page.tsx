// EFDI — Inicio del COMPRADOR.
// Lo primero y más grande: escanear el QR de la tienda. Debajo, lo que
// tengo en curso (para no perder un pedido) y los negocios cerca.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MERCHANTS } from "@/lib/data";
import MerchantCard from "@/components/MerchantCard";
import TarjetaPedido from "@/components/TarjetaPedido";
import { BottomNav, Header } from "@/components/Header";
import { guardarModo, leerCuenta } from "@/lib/comprador";
import { enCurso, misCompras } from "@/lib/mis-compras";
import type { Order, Payment } from "@/lib/types";
import { ScanLine, Smartphone } from "lucide-react";
import { TRAZO } from "@/components/Icono";

export default function InicioComprador() {
  const router = useRouter();
  const [enMarcha, setEnMarcha] = useState<{ pago: Payment; pedido: Order | null }[]>([]);
  const [sinCuenta, setSinCuenta] = useState(false);

  useEffect(() => {
    guardarModo("compro");
    setSinCuenta(!leerCuenta());
    const cargar = () => setEnMarcha(misCompras().filter(enCurso));
    cargar();
    const t = setInterval(cargar, 3000); // el negocio avanza el pedido
    return () => clearInterval(t);
  }, []);

  function irAVentas() {
    guardarModo("vendo");
    router.push("/");
  }

  return (
    <div>
      <Header titulo="Hola, ¿qué vas a comprar?" subtitulo="Pides y pagas con la app de tu banco." />
      <div className="space-y-6 px-5 pt-6">
        <Link
          href="/compro/escanear"
          className="flex items-center gap-4 rounded-3xl bg-naranja p-6 text-white shadow-boton transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <ScanLine aria-hidden size={56} strokeWidth={2} className="shrink-0" />
          <span className="min-w-0">
            <span className="block font-display text-3xl font-extrabold leading-tight">Escanear QR de la tienda</span>
            <span className="mt-1 block text-lg leading-snug">Ve sus productos, pide y paga.</span>
          </span>
        </Link>

        {sinCuenta && (
          <Link
            href="/compro/cuenta"
            className="flex items-center gap-3 rounded-3xl border-2 border-bordeFuerte bg-white px-4 py-3 transition-transform duration-150 ease-out active:scale-[0.99]"
          >
            <Smartphone aria-hidden size={28} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
            <span className="min-w-0">
              <span className="block text-lg font-bold text-tinta">Agrega tu celular para pagar</span>
              <span className="block text-sm text-tintaSuave">Ahí te llega la solicitud de cobro de tu banco.</span>
            </span>
          </Link>
        )}

        {enMarcha.length > 0 && (
          <section aria-labelledby="titulo-en-curso">
            <h2 id="titulo-en-curso" className="text-xl font-bold text-tinta">En curso</h2>
            <ul className="mt-3 divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
              {enMarcha.map((c) => (
                <li key={c.pago.id}>
                  <TarjetaPedido pago={c.pago} pedido={c.pedido} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="titulo-cerca">
          <h2 id="titulo-cerca" className="text-xl font-bold text-tinta">Negocios cerca de ti</h2>
          <p className="text-sm text-tintaSuave">Negocios de ejemplo para la demo.</p>
          <div className="mt-3 space-y-3">
            {MERCHANTS.map((m) => (
              <MerchantCard key={m.id} merchant={m} />
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={irAVentas}
          className="block min-h-[48px] w-full rounded-2xl text-center text-base font-bold text-naranjaOscuro underline underline-offset-4"
        >
          Tengo un negocio: cambiar a modo Vendo
        </button>
      </div>
      <BottomNav />
    </div>
  );
}
