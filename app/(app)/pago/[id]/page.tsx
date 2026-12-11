// SuperCoDi — Pantalla de pago: espera + PAGADO.
// 1. Muestra el QR CoDi (real o DEMO).
// 2. Consulta el estado al servidor cada 3 segundos
//    (GET /api/pago/[id]). Cuando el webhook de Pey marca el pago
//    en Supabase, esta pantalla cambia SOLA a ¡PAGADO!, sin tocar nada.
//    En modo DEMO (sin Supabase) consulta los datos locales y se usa
//    el botón "Simular pago recibido".
// 3. El QR expira a los 10 minutos (expiration 600 de Pey). Al expirar
//    aparece el botón "Generar nuevo QR" con el mismo monto y concepto.
// En modo REAL el botón de simular NO aparece: solo el webhook confirma.
"use client";

import { useCallback, useEffect, useRef, useState, use } from "react";
import QrCard from "@/components/QrCard";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { buscarPago, guardarPago, marcarPagoPagado } from "@/lib/store";
import { guardarEnServidor, nuevaClaveIdempotencia } from "@/lib/sync";
import { mxn } from "@/lib/data";
import type { Payment } from "@/lib/types";
import { CircleCheck, Hourglass, RefreshCw, TimerOff } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

const EXPIRACION_SEGUNDOS = 600; // 10 minutos, igual que en Pey.

function segundosRestantes(pago: Payment): number {
  const creado = new Date(pago.createdAt).getTime();
  const expira = creado + EXPIRACION_SEGUNDOS * 1000;
  return Math.max(0, Math.floor((expira - Date.now()) / 1000));
}

function formatoTiempo(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function PagoPage(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const [pago, setPago] = useState<Payment | undefined>(undefined);
  const [simulando, setSimulando] = useState(false);
  const [regenerando, setRegenerando] = useState(false);
  const [restantes, setRestantes] = useState(EXPIRACION_SEGUNDOS);
  const [error, setError] = useState("");
  const [sinServidor, setSinServidor] = useState(false);
  const consultaEnCurso = useRef(false);

  const cargarLocal = useCallback(() => {
    const local = buscarPago(decodeURIComponent(params.id));
    if (local) setPago(local);
    return local;
  }, [params.id]);

  // Consulta al servidor: si el webhook ya marcó pagado, se refleja aquí.
  const consultarServidor = useCallback(async () => {
    if (consultaEnCurso.current) return;
    consultaEnCurso.current = true;
    try {
      const res = await fetch(`/api/pago/${encodeURIComponent(params.id)}`);
      const data = await res.json().catch(() => ({}));
      if (!data.supabase) { setSinServidor(true); return; }
      if (data.pago) {
        const remoto = data.pago as Payment;
        setPago((actual) => {
          // El servidor manda; el cliente solo conserva qr y modo.
          const combinado: Payment = { ...remoto, qrString: actual?.qrString ?? remoto.qrString, qrImage: actual?.qrImage ?? remoto.qrImage, modo: actual?.modo ?? remoto.modo, merchantNombre: actual?.merchantNombre ?? remoto.merchantNombre, concept: actual?.concept ?? remoto.concept, amount: actual?.amount ?? remoto.amount };
          if (remoto.status === "pagado" && actual?.status !== "pagado") marcarPagoPagado(combinado.id);
          return combinado;
        });
      }
    } catch {
      // Sin internet o sin servidor: se sigue con los datos locales.
      setSinServidor(true);
    } finally {
      consultaEnCurso.current = false;
    }
  }, [params.id]);

  useEffect(() => {
    cargarLocal();
    void consultarServidor();
    const t = setInterval(() => {
      void consultarServidor();
      const local = cargarLocal();
      if (local) setRestantes(segundosRestantes(local));
    }, 3000);
    return () => clearInterval(t);
  }, [cargarLocal, consultarServidor]);

  // Cuando expira, se marca expirado (solo en local; en servidor el
  // próximo cobro genera un nuevo QR con el mismo folio de pedido).
  useEffect(() => {
    if (restantes <= 0) {
      setPago((actual) => (actual && actual.status === "pendiente" ? { ...actual, status: "expirado" as const } : actual));
    }
  }, [restantes]);

  async function simularPago() {
    if (!pago) return;
    setSimulando(true);
    setError("");
    try {
      const res = await fetch("/api/simular-pago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: pago.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "La simulación está bloqueada en modo real.");
      marcarPagoPagado(pago.id);
      setPago({ ...pago, status: "pagado", paidAt: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo simular el pago.");
    } finally {
      setSimulando(false);
    }
  }

  async function generarNuevoQr() {
    if (!pago) return;
    setRegenerando(true);
    setError("");
    try {
      const res = await fetch("/api/crear-cobro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": nuevaClaveIdempotencia(),
        },
        body: JSON.stringify({ amount: pago.amount, concept: pago.concept }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo crear el nuevo QR. Intenta de nuevo.");
      const actualizado: Payment = {
        ...pago,
        peyId: data.id,
        qrString: data.qrString,
        qrImage: data.qrImage ?? null,
        status: "pendiente",
        createdAt: new Date().toISOString(),
      };
      // Avisar al servidor del QR NUEVO (nuevo codiQrId). Sin esto, el
      // webhook del pago al QR nuevo no encontraba el pago en Supabase,
      // porque la fila seguía con el codiQrId del QR vencido.
      await guardarEnServidor(actualizado);
      guardarPago(actualizado);
      setPago(actualizado);
      setRestantes(EXPIRACION_SEGUNDOS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el nuevo QR.");
    } finally {
      setRegenerando(false);
    }
  }

  if (!pago) {
    return (
      <div className="p-6">
        <p className="text-xl font-bold">No encontramos ese pago.</p>
        <p className="mt-2 text-tintaSuave">Puede que se haya borrado en este celular. Vuelve al inicio y genera un cobro nuevo.</p>
        <div className="mt-4"><BigButton href="/app">Volver al inicio</BigButton></div>
      </div>
    );
  }

  if (pago.status === "pagado") {
    return (
      <div>
        <div className="bg-exito px-5 pb-10 pt-10 text-center text-white">
          <CircleCheck aria-hidden size={80} strokeWidth={2} className="mx-auto" />
          <h1 className="mt-3 text-4xl font-extrabold">¡PAGADO!</h1>
          <p className="mt-2 text-xl">
            {pago.orderId ? "Tu pedido ya está pagado y el negocio lo va a preparar." : "Tu pago llegó directo al negocio."}
          </p>
        </div>
        <div className="space-y-3 px-5 pt-5">
          <div className="rounded-3xl border border-borde bg-white p-5 text-lg">
            <p><b>Folio:</b> {pago.id}</p>
            <p><b>Negocio:</b> {pago.merchantNombre}</p>
            <p><b>Concepto:</b> {pago.concept}</p>
            <p><b>Total:</b> {mxn(pago.amount)}</p>
            <p><b>Modo:</b> {pago.modo === "real" ? "Real CoDi" : "Demo (simulado)"}</p>
            {pago.peyId && <p><b>ID Pey:</b> {pago.peyId}</p>}
            {pago.paidAt && <p><b>Pagado:</b> {new Date(pago.paidAt).toLocaleString("es-MX")}</p>}
          </div>
          <BigButton href="/comerciante">Ver mis cobros</BigButton>
          <BigButton href="/comerciante" variante="secundario">Ver panel del negocio</BigButton>
          <BigButton href="/app" variante="secundario">Volver al inicio</BigButton>
        </div>
        <BottomNav />
      </div>
    );
  }

  const expirado = pago.status === "expirado" || (pago.status === "pendiente" && restantes <= 0);

  return (
    <div>
      <Header titulo="Paga con CoDi" subtitulo="Escanea el código con la app de tu banco. Tienes 10 minutos." />
      <div className="space-y-4 px-5 pt-5">
        {expirado ? (
          <div className="rounded-3xl border border-borde bg-white p-6 text-center">
            <TimerOff aria-hidden size={48} strokeWidth={TRAZO} className="mx-auto text-naranjaOscuro" />
            <p className="mt-2 text-2xl font-extrabold text-tinta">El QR expiró</p>
            <p className="mt-1 text-tintaSuave">No te preocupes, no se cobró nada. Genera un QR nuevo con el mismo monto.</p>
            {error && <p role="alert" className="mt-3 rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}
            <div className="mt-4">
              <BigButton onClick={generarNuevoQr} disabled={regenerando}>
                {regenerando ? "Generando…" : <ConIcono icono={RefreshCw}>Generar nuevo QR</ConIcono>}
              </BigButton>
            </div>
            <div className="mt-3"><BigButton href="/app" variante="secundario">Volver al inicio</BigButton></div>
          </div>
        ) : (
          <>
            <QrCard qrString={pago.qrString ?? ""} qrImage={pago.qrImage} amount={pago.amount} concept={pago.concept} modo={pago.modo} />
            <p className="text-center text-lg font-bold text-tinta">
              <ConIcono icono={Hourglass}>Esperando tu pago… · Quedan {formatoTiempo(restantes)}</ConIcono>
            </p>
            <p className="text-center text-sm text-tintaSuave">
              {pago.modo === "real"
                ? "En modo real esta pantalla cambia sola a ¡PAGADO! cuando Pey confirma el pago. No cierres la app."
                : "En modo DEMO usa el botón de simular. En modo real este botón no aparece."}
            </p>
            {pago.modo === "demo" && (
              <BigButton onClick={simularPago} variante="exito" disabled={simulando}>
                {simulando ? "Confirmando…" : <ConIcono icono={CircleCheck}>Simular pago recibido (DEMO)</ConIcono>}
              </BigButton>
            )}
            {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 text-center font-bold text-peligro">{error}</p>}
            {sinServidor && pago.modo === "real" && (
              <p className="rounded-2xl border-2 border-aviso bg-avisoClaro p-3 text-center text-sm font-bold text-tinta">
                No se pudo consultar el servidor. Si ya pagaste, espera unos segundos o revisa tu historial.
              </p>
            )}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
