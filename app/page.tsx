// EFDI — INICIO.
// La primera vez se elige el modo: "Vendo" (cobrar en mi negocio) o
// "Compro" (pedir y pagar en negocios). Cada modo tiene su inicio y su
// barra inferior; se puede cambiar cuando sea.
// Inicio del VENDEDOR: lo primero y más grande es el QR del mostrador
// (la forma principal de cobrar). Los pedidos por app quedan después.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { leerQrFijo } from "@/lib/qr-fijo";
import { guardarModo, leerModo, type Modo } from "@/lib/comprador";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { HandCoins, Lightbulb, QrCode, ScanQrCode, ShoppingBag, Store } from "lucide-react";
import { TRAZO } from "@/components/Icono";

const ACCIONES = [
  { href: "/cobrar", icono: HandCoins, label: "Cobrar monto exacto", desc: "Un QR solo para esa venta" },
  { href: "/comerciante", icono: Store, label: "Pedidos y ventas", desc: "Lo que te piden por la app" },
  { href: "/comerciante/qr-tienda", icono: ScanQrCode, label: "QR de tu tienda", desc: "Para que te pidan desde su celular" },
];

function ElegirModo({ onElegir }: { onElegir: (m: Modo) => void }) {
  return (
    <div>
      <Header titulo="¿Qué vas a hacer hoy?" subtitulo="Puedes cambiarlo cuando quieras." />
      <div className="space-y-4 px-5 pt-6">
        <button
          type="button"
          onClick={() => onElegir("vendo")}
          className="block w-full rounded-3xl bg-naranja p-6 text-left text-white shadow-boton transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <Store aria-hidden size={44} strokeWidth={TRAZO} />
          <span className="mt-2 block font-display text-3xl font-extrabold">Vendo</span>
          <span className="mt-1 block text-lg leading-snug">Cobro en mi puesto o tienda con mi QR del mostrador.</span>
        </button>
        <button
          type="button"
          onClick={() => onElegir("compro")}
          className="block w-full rounded-3xl border-2 border-bordeFuerte bg-white p-6 text-left text-tinta transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <ShoppingBag aria-hidden size={44} strokeWidth={TRAZO} className="text-naranjaOscuro" />
          <span className="mt-2 block font-display text-3xl font-extrabold">Compro</span>
          <span className="mt-1 block text-lg leading-snug text-tintaSuave">
            Escaneo el QR de una tienda, pido y pago con la app de mi banco.
          </span>
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  // undefined = todavía leyendo el modo guardado (no se dibuja nada para
  // que no parpadee la pantalla equivocada).
  const [modo, setModo] = useState<Modo | null | undefined>(undefined);
  const [tieneQr, setTieneQr] = useState(false);

  useEffect(() => {
    const m = leerModo();
    if (m === "compro") {
      router.replace("/compro");
      return;
    }
    setModo(m);
    setTieneQr(Boolean(leerQrFijo()));
  }, [router]);

  function elegir(m: Modo) {
    guardarModo(m);
    if (m === "compro") router.push("/compro");
    else setModo("vendo");
  }

  function irACompras() {
    guardarModo("compro");
    router.push("/compro");
  }

  if (modo === undefined) return <div aria-busy="true" className="min-h-screen" />;
  if (modo === null) return <ElegirModo onElegir={elegir} />;

  return (
    <div>
      <Header titulo="Hola, ¿qué vas a cobrar hoy?" subtitulo="Cobra con la app del banco de tu cliente, sin terminal." />

      <div className="space-y-6 px-5 pt-6">
        {/* QR del mostrador: lo primero y más grande */}
        <section>
          <Link
            href="/mi-qr"
            className="block rounded-3xl bg-naranja p-6 text-white shadow-boton transition-transform duration-150 ease-out active:scale-[0.98]"
          >
            <QrCode aria-hidden size={52} strokeWidth={2} />
            <span className="mt-2 block font-display text-3xl font-extrabold">Mi QR del mostrador</span>
            <span className="mt-1 block text-lg leading-snug">
              Pégalo en tu mostrador. Tu cliente escribe cuánto paga desde su banco y tú lo ves aquí.
            </span>
            <span className="mt-3 inline-block rounded-full bg-white px-4 py-2 text-base font-bold text-naranjaOscuro">
              {tieneQr ? "Ver mis pagos" : "Crear mi QR"}
            </span>
          </Link>
          <p className="mt-2 text-center text-sm text-tintaSuave">
            Sin catálogo, sin precios que actualizar. Ideal para fruta, tianguis y mostrador.
          </p>
        </section>

        {/* Otras formas de cobrar: lista, no cuadrícula de mosaicos */}
        <section aria-labelledby="titulo-mas">
          <h2 id="titulo-mas" className="text-xl font-bold text-tinta">Más formas de cobrar</h2>
          <ul className="mt-3 divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
            {ACCIONES.map((a) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className="flex min-h-[72px] items-center gap-4 px-4 py-3 transition-colors duration-150 active:bg-tinta/5"
                >
                  <a.icono aria-hidden size={30} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-tinta">{a.label}</span>
                    <span className="block text-sm text-tintaSuave">{a.desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="rounded-3xl bg-white p-4 text-center text-sm text-tintaSuave">
          <Lightbulb aria-hidden size={20} strokeWidth={TRAZO} className="mr-1 inline-block align-[-4px] text-naranjaOscuro" />
          Practica sin dinero real: crea tu QR, haz un pago de prueba y míralo aparecer en tu pantalla de pagos.
          <div className="mt-3">
            <BigButton href="/mi-qr" variante="secundario">
              Probar un pago
            </BigButton>
          </div>
        </div>

        <button
          type="button"
          onClick={irACompras}
          className="block min-h-[48px] w-full rounded-2xl text-center text-base font-bold text-naranjaOscuro underline underline-offset-4"
        >
          Hoy voy a comprar: cambiar a modo Compro
        </button>
      </div>

      <BottomNav />
    </div>
  );
}
