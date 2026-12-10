// SuperCoDi — Escanear.
// En el MVP no usamos la cámara real para no complicar la demo:
// el cliente elige el negocio y el monto, y se genera el mismo QR CoDi.
// El flujo de cámara real se conecta después con el QR del comerciante.
// Esto es a prueba de fallas: funciona aunque la cámara falle en la demo.
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MERCHANTS } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarPago, nuevoFolio } from "@/lib/store";
import { guardarEnServidor, nuevaClaveIdempotencia } from "@/lib/sync";
import type { Payment } from "@/lib/types";
import { ScanLine } from "lucide-react";

export default function EscanearPage() {
  const router = useRouter();
  const [merchantId, setMerchantId] = useState(MERCHANTS[0].id);
  const [monto, setMonto] = useState("50");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const enviando = useRef(false);

  async function pagar() {
    const amount = Number(monto);
    if (!amount || amount <= 0) { setError("Escribe un monto válido, por ejemplo 50."); return; }
    if (enviando.current) return;
    enviando.current = true;
    setCargando(true);
    setError("");
    const folio = nuevoFolio();
    try {
      const merchant = MERCHANTS.find((m) => m.id === merchantId)!;
      const res = await fetch("/api/crear-cobro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": nuevaClaveIdempotencia(),
        },
        // bankAccountId: en DEMO va vacío y Pey usa la cuenta de pago de
        // la API key. En producción va el bankAccountId del negocio
        // (merchants.bank_account_id en Supabase).
        body: JSON.stringify({ amount, concept: `Pago a ${merchant.nombre}`, bankAccountId: merchant.bankAccountId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear el cobro");
      const pago: Payment = {
        id: folio,
        peyId: data.id,
        merchantId: merchant.id,
        merchantNombre: merchant.nombre,
        concept: `Pago a ${merchant.nombre}`,
        amount,
        status: "pendiente",
        qrString: data.qrString,
        qrImage: data.qrImage ?? null,
        modo: data.modo,
        createdAt: new Date().toISOString(),
      };
      await guardarEnServidor(pago);
      guardarPago(pago);
      router.push(`/pago/${pago.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el cobro. Intenta de nuevo.");
    } finally {
      setCargando(false);
      enviando.current = false;
    }
  }

  return (
    <div>
      <Header titulo="Escanear para pagar" subtitulo="Elige el negocio y el monto. En la demo, el QR del negocio aparece en la siguiente pantalla." />
      <div className="space-y-4 px-5 pt-5">
        <div className="rounded-3xl border-2 border-dashed border-naranja bg-white p-6 text-center">
          <ScanLine aria-hidden size={60} strokeWidth={2} className="mx-auto text-naranja" />
          <p className="mt-2 text-lg font-bold text-tinta">Apunta al QR del negocio</p>
          <p className="text-sm text-tintaSuave">En la versión final aquí se abre tu cámara. Por ahora elige el negocio abajo, es el mismo flujo.</p>
        </div>
        <div>
          <label htmlFor="esc-negocio" className="text-lg font-bold">Negocio</label>
          <select id="esc-negocio" value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-4 py-4 text-lg">
            {MERCHANTS.map((m) => <option key={m.id} value={m.id}>{m.nombre} ({m.ciudad})</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="esc-monto" className="text-lg font-bold">Monto a pagar (MXN)</label>
          <input id="esc-monto" type="number" min="1" value={monto} onChange={(e) => setMonto(e.target.value)} className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-2xl font-extrabold" />
        </div>
        <BigButton onClick={pagar} disabled={cargando}>{cargando ? "Generando QR…" : "Generar QR y pagar"}</BigButton>
        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 text-center font-bold text-peligro">{error}</p>}
      </div>
      <BottomNav />
    </div>
  );
}
