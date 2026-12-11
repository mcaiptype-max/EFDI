// EFDI — página 404 propia (en lugar de la de Next.js, en inglés).
import type { Metadata } from "next";
import Link from "next/link";
import { LogoEfdi } from "@/components/Logo";

export const metadata: Metadata = { title: "No encontramos esa página · EFDI", robots: { index: false } };

export default function NoEncontrada() {
  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-fondo px-6 py-12 text-center">
      <LogoEfdi tam={56} />
      <h1 className="mt-6 font-display text-4xl font-extrabold tracking-[-0.02em]">No encontramos esa página</h1>
      <p className="mt-3 max-w-md text-lg text-tintaSuave">Puede que la liga esté incompleta o que la página ya no exista.</p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <Link href="/app" className="flex min-h-14 items-center justify-center rounded-2xl bg-naranja px-6 text-lg font-bold text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-naranja">
          Abrir EFDI
        </Link>
        <Link href="/" className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-tinta px-6 text-lg font-bold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-naranja">
          Ver la presentación
        </Link>
      </div>
    </main>
  );
}
