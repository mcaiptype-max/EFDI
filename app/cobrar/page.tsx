// SuperCoDi — Cobrar (comerciante).
// Escribes monto + concepto, generas tu QR CoDi y esperas el PAGADO.
// Botones de monto rápido para no escribir: $20, $50, $100, $200.
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarPago, nuevoFolio } from "@/lib/store";
import { guardarEnServidor, nuevaClaveIdempotencia } from "@/lib/sync";
import type { Payment } from "@/lib/types";
import { QrCode } from "lucide-react";
import { ConIcono } from "@/components/Icono";
import { mxnCorto } from "@/lib/data";

const MONTOS_RAPIDOS = [20, 50, 100, 200];

export default function CobrarPage() {
  const router = useRouter();
  const [monto, setMonto] = useState("");
  const [concepto, setConcepto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const enviando = useRef(false);

  async function generarQR(e: React.FormEvent) {
    e.preventDefault();
    if (enviando.current) return;
    const amount = Number(monto);
    if (!amount || amount <= 0) return setError("Escribe un monto válido, por ejemplo 85.");
    if (!concepto.trim()) return setError("Escribe el concepto, por ejemplo: 2 kg de fresa.");
    if (concepto.trim().length > 40) return setError("El concepto debe tener máximo 40 caracteres.");
    enviando.current = true;
    setCargando(true);
    setError("");
    // Folio interno de EFDI. NO se manda a Pey como numRef (Pey solo
    // acepta 1-7 dígitos); el webhook empareja el pago por codiQrId.
    const folio = nuevoFolio();
    try {
      const res = await fetch("/api/crear-cobro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": nuevaClaveIdempotencia(),
        },
        body: JSON.stringify({ amount, concept: concepto.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear el cobro");
      const pago: Payment = {
        id: folio,
        peyId: data.id,
        merchantNombre: "Mi negocio",
        concept: concepto.trim(),
        amount,
        status: "pendiente",
        qrString: data.qrString,
        qrImage: data.qrImage ?? null,
        modo: data.modo,
        createdAt: new Date().toISOString(),
      };
      // Guardar en Supabase antes de mostrar el QR (si está configurado).
      await guardarEnServidor(pago);
      guardarPago(pago);
      router.push(`/pago/${pago.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el QR. Revisa tu internet e intenta de nuevo.");
    } finally {
      setCargando(false);
      enviando.current = false;
    }
  }

  return (
    <div>
      <Header titulo="Cobrar monto exacto" subtitulo="Escribe el monto, crea un QR para esa venta y el cliente solo confirma." />
      <form onSubmit={generarQR} className="space-y-4 px-5 pt-5">
        <div>
          <label htmlFor="monto-cobro" className="text-lg font-bold text-tinta">¿Cuánto vas a cobrar?</label>
          <input
            id="monto-cobro"
            type="number" min="1" step="0.01" inputMode="decimal"
            value={monto} onChange={(e) => setMonto(e.target.value)}
            placeholder="0"
            className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 font-display text-3xl font-extrabold text-tinta outline-none placeholder:font-normal placeholder:text-tintaSuave/60 focus:border-naranja"
          />
          <div className="mt-3 flex gap-2">
            {MONTOS_RAPIDOS.map((m) => (
              <button key={m} type="button" onClick={() => setMonto(String(m))} className="min-h-[48px] flex-1 rounded-full bg-melonClaro py-2 text-lg font-bold text-naranjaOscuro transition-transform duration-150 ease-out active:scale-[0.96]">
                ${m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="concepto-cobro" className="text-lg font-bold text-tinta">¿Qué vendiste?</label>
          <input
            id="concepto-cobro"
            type="text" maxLength={40} value={concepto} onChange={(e) => setConcepto(e.target.value)}
            placeholder="Ej: 2 kg de fresa"
            aria-describedby="ayuda-concepto"
            className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-xl text-tinta outline-none focus:border-naranja"
          />
          <p id="ayuda-concepto" className="mt-1 text-sm text-tintaSuave">Tu cliente lo ve en su banco ({concepto.length}/40).</p>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}

        <BigButton type="submit" disabled={cargando}>
          {cargando ? "Creando QR…" : Number(monto) > 0 ? `Crear QR de ${mxnCorto(Number(monto))}` : "Crear QR para cobrar"}
        </BigButton>
        <p className="text-center text-sm text-tintaSuave">Sin terminal. El dinero llega directo a tu cuenta de banco.</p>
        <BigButton href="/mi-qr" variante="secundario">
          <ConIcono icono={QrCode}>Usar mi QR del mostrador</ConIcono>
        </BigButton>
      </form>
      <BottomNav />
    </div>
  );
}
