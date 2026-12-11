// EFDI — Ajustes (modo Vendo).
// Lo que el vendedor configura una vez: el nombre de su negocio (sale en
// el letrero), el sonido de pago y el modo de la app. Todo se guarda en
// este celular.
"use client";

import { BotonRepetirConsejos, Consejo } from "@/components/Consejo";
import { BotonInstalar } from "@/components/BotonInstalar";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarQrFijo, leerQrFijo, type QrFijo } from "@/lib/qr-fijo";
import { desbloquearAudio, guardarPreferenciaSonido, sonarPago, sonidoGuardado } from "@/lib/aviso-pago";
import { guardarModo } from "@/lib/comprador";
import { CircleCheck, QrCode, ScanQrCode, ShoppingBag } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";
import Link from "next/link";

export default function Ajustes() {
  const router = useRouter();
  const [qr, setQr] = useState<QrFijo | null>(null);
  const [negocio, setNegocio] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [sonido, setSonido] = useState(true);

  useEffect(() => {
    const q = leerQrFijo();
    setQr(q);
    setNegocio(q?.negocio ?? "");
    setSonido(sonidoGuardado());
  }, []);

  function guardarNombre(e: React.FormEvent) {
    e.preventDefault();
    if (!qr) return;
    const nuevo = { ...qr, negocio: negocio.trim() || undefined };
    guardarQrFijo(nuevo);
    setQr(nuevo);
    setGuardado(true);
  }

  async function cambiarSonido() {
    const nuevo = !sonido;
    setSonido(nuevo);
    guardarPreferenciaSonido(nuevo);
    if (nuevo && (await desbloquearAudio())) sonarPago(); // así sabe cómo suena
  }

  function irACompras() {
    guardarModo("compro");
    router.push("/compro");
  }

  return (
    <div>
      <Header titulo="Ajustes" />
      <div className="space-y-5 px-5 pt-5">
        <Consejo id="ajustes">Aquí cambias el nombre de tu negocio, el sonido y el modo de la app.</Consejo>
        <section aria-labelledby="titulo-negocio" className="rounded-3xl border border-borde bg-white p-4">
          <h2 id="titulo-negocio" className="text-lg font-bold text-tinta">Tu negocio</h2>
          {qr ? (
            <form onSubmit={guardarNombre} className="mt-2 space-y-3">
              <label htmlFor="ajustes-negocio" className="block text-base text-tintaSuave">Nombre que sale en tu letrero</label>
              <input
                id="ajustes-negocio"
                maxLength={40}
                value={negocio}
                onChange={(e) => {
                  setNegocio(e.target.value);
                  setGuardado(false);
                }}
                placeholder="Ej: Frutas El Güero"
                className="w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-lg font-bold text-tinta outline-none focus:border-naranja"
              />
              <BigButton type="submit" variante="secundario">Guardar nombre</BigButton>
              {guardado && (
                <p role="status" className="font-bold text-dinero">
                  <ConIcono icono={CircleCheck} className="!justify-start">Guardado. Vuelve a imprimir tu letrero para verlo.</ConIcono>
                </p>
              )}
            </form>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-base text-tintaSuave">Todavía no creas tu QR del mostrador.</p>
              <BigButton href="/mi-qr"><ConIcono icono={QrCode}>Crear mi QR</ConIcono></BigButton>
            </div>
          )}
        </section>

        <section aria-labelledby="titulo-avisos" className="rounded-3xl border border-borde bg-white p-4">
          <h2 id="titulo-avisos" className="text-lg font-bold text-tinta">Avisos de pago</h2>
          <button
            type="button"
            role="switch"
            aria-checked={sonido}
            onClick={() => void cambiarSonido()}
            className="mt-2 flex min-h-[56px] w-full items-center justify-between gap-3 text-left"
          >
            <span className="min-w-0">
              <span className="block text-lg font-bold text-tinta">Sonido al recibir un pago</span>
            </span>
            <span
              aria-hidden
              className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-150 ${sonido ? "bg-naranja" : "bg-bordeFuerte"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-transform duration-150 ease-out ${sonido ? "translate-x-7" : "translate-x-1"}`} />
            </span>
          </button>
        </section>

        <section aria-labelledby="titulo-qr" className="rounded-3xl border border-borde bg-white">
          <h2 id="titulo-qr" className="px-4 pt-4 text-lg font-bold text-tinta">Tus QR</h2>
          <ul className="divide-y divide-borde">
            <li>
              <Link href="/mi-qr" className="flex min-h-[60px] items-center gap-3 px-4 text-lg text-tinta transition-colors duration-150 active:bg-tinta/5">
                <QrCode aria-hidden size={24} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
                Ver, imprimir o cambiar mi QR del mostrador
              </Link>
            </li>
            <li>
              <Link href="/comerciante/qr-tienda" className="flex min-h-[60px] items-center gap-3 px-4 text-lg text-tinta transition-colors duration-150 active:bg-tinta/5">
                <ScanQrCode aria-hidden size={24} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
                QR para que te paguen con EFDI
              </Link>
            </li>
          </ul>
        </section>

        <button
          type="button"
          onClick={irACompras}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-3xl border-2 border-bordeFuerte bg-white px-4 text-lg font-bold text-tinta transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <ShoppingBag aria-hidden size={22} strokeWidth={TRAZO} />
          Cambiar a modo Compro
        </button>
        <Link
          href="/"
          className="flex min-h-[48px] items-center justify-center text-base font-bold text-naranjaOscuro underline underline-offset-4"
        >
          Ver la presentación de EFDI
        </Link>
        <BotonInstalar />
        <BotonRepetirConsejos />
      </div>
      <BottomNav />
    </div>
  );
}
