// SuperCoDi — Dividir cuenta.
// Creas una cuenta, cada amigo paga su parte con el mismo motor Pey
// (en DEMO con el botón simular, en REAL con su QR). Barra en vivo.
"use client";

import { useState } from "react";
import BigButton from "@/components/BigButton";
import ProgressBar from "@/components/ProgressBar";
import { BottomNav, Header } from "@/components/Header";
import { guardarSplit, listarSplits } from "@/lib/store";
import type { Split } from "@/lib/types";
import { CircleCheck, Clock, PartyPopper } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";
import { mxn } from "@/lib/data";

export default function DividirPage() {
  const [titulo, setTitulo] = useState("");
  const [total, setTotal] = useState("");
  const [personas, setPersonas] = useState("4");
  const [split, setSplit] = useState<Split | null>(null);

  function crear(e: React.FormEvent) {
    e.preventDefault();
    const t = Number(total);
    const n = Number(personas);
    if (!titulo.trim() || !t || !n) return;
    const parte = Math.round((t / n) * 100) / 100;
    const s: Split = {
      id: `split-${Date.now().toString(36)}`,
      titulo: titulo.trim(),
      total: t,
      pagado: 0,
      participantes: Array.from({ length: n }, (_, i) => ({ nombre: `Persona ${i + 1}`, monto: parte, pagado: false })),
      estado: "abierta",
      createdAt: new Date().toISOString(),
    };
    guardarSplit(s);
    setSplit(s);
  }

  function pagarParte(i: number) {
    if (!split) return;
    const participantes = split.participantes.map((p, idx) => (idx === i ? { ...p, pagado: true } : p));
    const pagado = participantes.filter((p) => p.pagado).reduce((s, p) => s + p.monto, 0);
    const actualizado: Split = { ...split, participantes, pagado, estado: pagado >= split.total ? "completa" : "abierta" };
    guardarSplit(actualizado);
    setSplit(actualizado);
    void listarSplits; // evita warning: la lista se lee en Historial
  }

  if (split) {
    return (
      <div>
        <Header titulo={split.titulo} subtitulo={`Cuenta de $${split.total.toFixed(2)} MXN entre ${split.participantes.length} personas.`} />
        <div className="space-y-4 px-5 pt-5">
          <div className="rounded-3xl border border-borde bg-white p-5"><ProgressBar pagado={split.pagado} total={split.total} /></div>
          {split.participantes.map((p, i) => (
            <div key={i} className="flex items-center justify-between rounded-3xl border border-borde bg-white p-4">
              <span className="flex items-center gap-2 text-lg font-bold">
                {p.pagado ? (
                  <CircleCheck aria-label="Pagado" size={22} strokeWidth={TRAZO} className="text-exito" />
                ) : (
                  <Clock aria-label="Pendiente" size={22} strokeWidth={TRAZO} className="text-tintaSuave" />
                )}
                {p.nombre}: {mxn(p.monto)}
              </span>
              {!p.pagado && (
                <button onClick={() => pagarParte(i)} className="rounded-full bg-naranja px-4 py-2 font-bold text-white">Pagar mi parte</button>
              )}
            </div>
          ))}
          {split.estado === "completa" && <p className="rounded-3xl bg-exitoClaro p-4 text-center text-lg font-bold text-exito"><ConIcono icono={PartyPopper}>Cuenta completa. Ya se puede pagar al negocio.</ConIcono></p>}
          <BigButton href="/app" variante="secundario">Volver al inicio</BigButton>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div>
      <Header titulo="Dividir cuenta" subtitulo="Entre amigos, familia o compañeros. Cada quien paga su parte." />
      <form onSubmit={crear} className="space-y-4 px-5 pt-5">
        <div>
          <label htmlFor="div-titulo" className="text-lg font-bold">¿Qué van a pagar?</label>
          <input id="div-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Cena en la fonda" className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-xl" />
        </div>
        <div>
          <label htmlFor="div-total" className="text-lg font-bold">Total de la cuenta (MXN)</label>
          <input id="div-total" type="number" min="1" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="0" className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-2xl font-extrabold" />
        </div>
        <div>
          <label htmlFor="div-personas" className="text-lg font-bold">¿Entre cuántas personas?</label>
          <input id="div-personas" type="number" min="2" max="10" value={personas} onChange={(e) => setPersonas(e.target.value)} className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-2xl font-extrabold" />
        </div>
        <BigButton type="submit">Crear cuenta dividida</BigButton>
      </form>
      <BottomNav />
    </div>
  );
}
