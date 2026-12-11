// SuperCoDi — Historial y comprobantes.
// Lista de pagos con folio, negocio, monto y estado. Toca uno para ver el comprobante.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listarPagos } from "@/lib/store";
import { mxn } from "@/lib/data";
import { BottomNav, Header } from "@/components/Header";
import BigButton from "@/components/BigButton";
import type { Payment } from "@/lib/types";
import { CircleCheck, Clock, ReceiptText } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

export default function HistorialPage() {
  const [pagos, setPagos] = useState<Payment[]>([]);
  useEffect(() => setPagos(listarPagos()), []);

  return (
    <div>
      <Header titulo="Historial" subtitulo="Tus pagos y cobros con folio y comprobante." />
      <div className="space-y-3 px-5 pt-5">
        {pagos.length === 0 && (
          <div className="rounded-3xl border border-borde bg-white p-6 text-center">
            <ReceiptText aria-hidden size={40} strokeWidth={TRAZO} className="mx-auto text-naranjaOscuro" />
            <p className="mt-2 text-lg font-bold">Aún no hay pagos.</p>
            <p className="text-tintaSuave">Aquí verás cada cobro con su hora. Haz una prueba desde Mi QR.</p>
            <div className="mt-4"><BigButton href="/mi-qr">Ir a Mi QR</BigButton></div>
          </div>
        )}
        {pagos.map((p) => (
          <Link key={p.id} href={`/pago/${encodeURIComponent(p.id)}`} className="block rounded-3xl border border-borde bg-white p-4">
            <div className="flex justify-between">
              <p className="text-lg font-bold text-tinta">{p.concept}</p>
              <p className="text-lg font-extrabold text-tinta">{mxn(p.amount)}</p>
            </div>
            <p className="text-sm text-tintaSuave">Folio {p.id} · {p.merchantNombre}</p>
            <p className="mt-2 inline-block rounded-full bg-melonClaro px-3 py-1 text-sm font-bold text-naranjaOscuro">
              <ConIcono icono={p.status === "pagado" ? CircleCheck : Clock} tam={16}>
                {p.status === "pagado" ? "Pagado" : "Pendiente"} · {p.modo === "real" ? "Pago real" : "Prueba"}
              </ConIcono>
            </p>
          </Link>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
