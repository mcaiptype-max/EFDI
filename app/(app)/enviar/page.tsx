// SuperCoDi — Enviar dinero a un contacto.
// Usa el mismo motor Pey: se crea un cobro y el contacto lo paga/recibe.
// En el MVP es un envío simulado con el mismo flujo de QR + confirmación.
"use client";

import { useState } from "react";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { Send } from "lucide-react";

export default function EnviarPage() {
  const [contacto, setContacto] = useState("");
  const [monto, setMonto] = useState("");
  const [enviado, setEnviado] = useState(false);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!contacto.trim() || !Number(monto)) return;
    setEnviado(true);
  }

  if (enviado) {
    return (
      <div>
        <div className="bg-exito px-5 pb-10 pt-10 text-center text-white">
          <Send aria-hidden size={72} strokeWidth={2} className="mx-auto" />
          <h1 className="mt-3 text-3xl font-extrabold">¡Enviado!</h1>
          <p className="mt-2 text-xl">Le mandaste ${monto} MXN a {contacto}.</p>
        </div>
        <div className="px-5 pt-5"><BigButton href="/app">Volver al inicio</BigButton></div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div>
      <Header titulo="Enviar dinero" subtitulo="A un contacto, desde la app de tu banco." />
      <form onSubmit={enviar} className="space-y-4 px-5 pt-5">
        <div>
          <label htmlFor="env-contacto" className="text-lg font-bold">¿A quién?</label>
          <input id="env-contacto" value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Ej: Ana, mamá, Juan" className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-xl" />
        </div>
        <div>
          <label htmlFor="env-monto" className="text-lg font-bold">¿Cuánto? (MXN)</label>
          <input id="env-monto" type="number" min="1" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="0" className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 text-2xl font-extrabold" />
        </div>
        <BigButton type="submit">Enviar ahora</BigButton>
        <p className="text-center text-sm text-tintaSuave">En la versión con Pey, el contacto recibe una notificación push CoDi para aceptar el dinero.</p>
      </form>
      <BottomNav />
    </div>
  );
}
