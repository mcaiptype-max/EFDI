"use client";
// Franja que avisa en TODAS las pantallas que se está en modo prueba
// (ver lib/prueba.ts). Dentro del celular de la página de presentación
// no lleva "Salir": ahí siempre es prueba.
import Link from "next/link";
import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { enPruebaCliente } from "@/lib/prueba";

export function FranjaPrueba() {
  const [estado, setEstado] = useState<"no" | "si" | "incrustada">("no");

  useEffect(() => {
    if (!enPruebaCliente()) return;
    let incrustada = false;
    try {
      incrustada = window.self !== window.top;
    } catch {
      incrustada = true;
    }
    setEstado(incrustada ? "incrustada" : "si");
  }, []);

  if (estado === "no") return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-prueba px-5 py-2 text-base font-bold text-tinta">
      <span className="flex grow items-center gap-2">
        <FlaskConical aria-hidden className="h-5 w-5 shrink-0" />
        Modo prueba: no se mueve dinero real
      </span>
      {estado === "si" && (
        <Link href="/" className="underline underline-offset-4">
          Volver a la presentación
        </Link>
      )}
    </p>
  );
}
