// EFDI — Liga corta del QR de la tienda: /t/<negocio>.
// Funciona con la cámara de EFDI y también con la cámara normal del
// celular (abre el navegador). Pone la app en modo Compro y abre la tienda.
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { guardarModo } from "@/lib/comprador";

export default function LigaTienda({ params }: { params: { id: string } }) {
  const router = useRouter();
  useEffect(() => {
    guardarModo("compro");
    router.replace(`/negocio/${encodeURIComponent(params.id)}`);
  }, [params.id, router]);
  return (
    <p role="status" className="p-6 text-lg font-bold text-tinta">
      Abriendo la tienda…
    </p>
  );
}
