"use client";
// EFDI — "Instalar EFDI en este celular" (Ajustes). En Android/Chrome usa
// el aviso de instalación del navegador; en iPhone (Safari no lo permite
// con un botón) explica cómo: Compartir → Agregar a inicio. Si ya está
// instalada y abierta como app, no muestra nada.
import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { TRAZO } from "@/components/Icono";

type AvisoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function BotonInstalar() {
  const [aviso, setAviso] = useState<AvisoInstalar | null>(null);
  const [esIphone, setEsIphone] = useState(false);
  const [instalada, setInstalada] = useState(true); // oculto hasta saberlo

  useEffect(() => {
    const comoApp =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalada(comoApp);
    setEsIphone(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const guardar = (e: Event) => {
      e.preventDefault();
      setAviso(e as AvisoInstalar);
    };
    const listo = () => setInstalada(true);
    window.addEventListener("beforeinstallprompt", guardar);
    window.addEventListener("appinstalled", listo);
    return () => {
      window.removeEventListener("beforeinstallprompt", guardar);
      window.removeEventListener("appinstalled", listo);
    };
  }, []);

  if (instalada) return null;

  if (aviso) {
    return (
      <button
        type="button"
        onClick={async () => {
          await aviso.prompt();
          await aviso.userChoice;
          setAviso(null);
        }}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 text-base font-bold text-naranjaOscuro underline underline-offset-4"
      >
        <Smartphone aria-hidden size={20} strokeWidth={TRAZO} />
        Instalar EFDI en este celular
      </button>
    );
  }

  if (esIphone) {
    return (
      <p className="flex items-start gap-2 px-1 py-2 text-base text-tintaSuave">
        <Smartphone aria-hidden size={20} strokeWidth={TRAZO} className="mt-0.5 shrink-0" />
        <span>
          Para tener EFDI como app: en Safari toca <strong className="text-tinta">Compartir</strong> y luego{" "}
          <strong className="text-tinta">Agregar a inicio</strong>.
        </span>
      </p>
    );
  }

  return null;
}
