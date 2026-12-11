// EFDI — /hola: a donde llevan los QR de prueba (los de la app en modo
// prueba, las capturas de la presentación y el video del escaneo). Si
// alguien los escanea con la cámara de su celular llega aquí: no es un
// cobro, es una invitación a probar EFDI.
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Gift, Presentation } from "lucide-react";
import { LogoEfdi } from "@/components/Logo";
import { FondoDemo } from "@/components/web/FondoDemo";

export const metadata: Metadata = {
  title: "¡Lo escaneaste! · EFDI",
  description: "Este QR es de prueba: no cobra nada. Así de fácil le paga tu cliente a un negocio con EFDI.",
  robots: { index: false },
};

export default function Hola() {
  return (
    <main className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-tinta text-white">
      <FondoDemo siempre capa="bg-gradient-to-b from-tinta/80 via-tinta/70 to-tinta/90" />

      <div className="relative mx-auto flex w-full max-w-xl grow flex-col px-6 pb-10 pt-8">
        <Link href="/" className="focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-melon flex min-h-11 w-fit items-center gap-2 font-display text-2xl font-extrabold">
          <LogoEfdi tam={36} />
          EFDI
        </Link>

        <div className="my-auto py-10">
          <p className="w-fit rounded-full bg-melon px-4 py-1 text-base font-bold text-tinta">QR de prueba: no cobra nada</p>
          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.05] tracking-[-0.02em] text-balance sm:text-6xl">
            ¡Lo escaneaste!
          </h1>
          <p className="mt-5 text-xl leading-relaxed text-white/90">
            Así de fácil le paga tu cliente a un negocio con EFDI: escanea el QR del mostrador con su banco, escribe el monto y listo. El negocio lo ve al momento.
          </p>

          <div className="mt-9 flex flex-col gap-3">
            <a
              href="/app?prueba=1"
              className="focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-melon flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-melon px-6 text-xl font-bold text-tinta motion-safe:transition-transform motion-safe:active:scale-[0.98]"
            >
              Probar EFDI en este celular <ArrowRight aria-hidden className="h-6 w-6" />
            </a>
            <Link
              href="/"
              className="focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-melon flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-white/80 px-6 text-lg font-bold transition-colors hover:bg-white/10"
            >
              <Presentation aria-hidden className="h-6 w-6" /> Ver cómo funciona
            </Link>
          </div>
          <p className="mt-3 text-base text-white/80">La prueba no mueve dinero real.</p>
        </div>

        {/* Sorpresa para quien escanea todo */}
        <a
          href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
          target="_blank"
          rel="noopener noreferrer"
          className="focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-melon mx-auto flex min-h-11 items-center gap-2 text-base font-bold text-white/90 underline underline-offset-4"
        >
          <Gift aria-hidden className="h-5 w-5 text-melon" /> ¿Quieres un premio secreto?
          <span className="sr-only">(abre un video de YouTube en otra pestaña)</span>
        </a>
      </div>
    </main>
  );
}
