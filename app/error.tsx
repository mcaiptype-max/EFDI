"use client";
// EFDI — pantalla de error propia. No muestra detalles internos (eso va al
// registro del servidor); solo qué pasó y qué hacer.
import { useEffect } from "react";
import Link from "next/link";
import { LogoEfdi } from "@/components/Logo";

export default function ErrorEfdi({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[EFDI] error en pantalla", error.digest ?? "");
  }, [error]);
  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-fondo px-6 py-12 text-center">
      <LogoEfdi tam={56} />
      <h1 className="mt-6 font-display text-4xl font-extrabold tracking-[-0.02em]">Algo salió mal</h1>
      <p className="mt-3 max-w-md text-lg text-tintaSuave">
        Los pagos no dependen de esta pantalla: si alguien te pagó, el pago sigue registrado. Intenta de nuevo.
      </p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={reset}
          className="flex min-h-14 items-center justify-center rounded-2xl bg-naranja px-6 text-lg font-bold text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-naranja"
        >
          Intentar de nuevo
        </button>
        <Link href="/app" className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-tinta px-6 text-lg font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-naranja">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
