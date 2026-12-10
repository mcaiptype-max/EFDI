// EFDI — El carrito ya no existe (09/12/2026): EFDI es "efectivo
// digital", sin catálogo ni pedidos. Esta ruta solo regresa al inicio
// del comprador por si alguien tenía la liga guardada.
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CarritoRetirado() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/compro");
  }, [router]);
  return <p role="status" className="p-6 text-lg font-bold text-tinta">Abriendo EFDI…</p>;
}
