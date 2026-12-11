// EFDI — Seguimiento del pago y del pedido (modo Compro).
// 1. Mientras el banco no confirma: "Aprueba el pago en tu banco", con
//    los pasos y el tiempo que queda (10 min). Si vence, se puede volver
//    a enviar la solicitud con el mismo monto.
// 2. Pagado: el pedido avanza solo (Pagado → Preparando → Listo /
//    En camino → Entregado) cuando el negocio lo mueve en su panel.
// Consulta cada 3 s: al servidor si hay Supabase; si no, a este celular.
// En DEMO, "Simular que aprobé en mi banco" hace lo que haría el banco.
"use client";

import { useCallback, useEffect, useRef, useState, use } from "react";
import Link from "next/link";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { buscarPago, guardarPago, guardarPedido, listarPagos, listarPedidos, marcarPagoPagado } from "@/lib/store";
import { guardarEnServidor } from "@/lib/sync";
import { leerCuenta } from "@/lib/comprador";
import { folioCorto, horaMx, mxn, mxnCorto } from "@/lib/data";
import type { EstadoPedido, Order, Payment } from "@/lib/types";
import { BellRing, CircleCheck, FlaskConical, PackageCheck, RefreshCw, ShoppingBag, TimerOff, Truck, ChefHat } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";
import { claveLocal } from "@/lib/prueba";

const VIGENCIA_SEGUNDOS = 600; // la solicitud dura 10 min (igual que en el servidor)

function restantesDe(p: Payment): number {
  return Math.max(0, Math.floor((new Date(p.createdAt).getTime() + VIGENCIA_SEGUNDOS * 1000 - Date.now()) / 1000));
}
function reloj(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const ORDEN: EstadoPedido[] = ["pagado", "en_preparacion", "listo", "entregado"];

function pasos(tipo: Order["tipo"]) {
  return [
    { estado: "pagado" as const, titulo: "Pagado", icono: CircleCheck },
    { estado: "en_preparacion" as const, titulo: "Lo están preparando", icono: ChefHat },
    tipo === "entrega"
      ? { estado: "listo" as const, titulo: "Va en camino", icono: Truck }
      : { estado: "listo" as const, titulo: "Listo para recoger", icono: ShoppingBag },
    { estado: "entregado" as const, titulo: "Entregado", icono: PackageCheck },
  ];
}

/** Lo que el comprador necesita saber en una frase, según el estado. */
function fraseEstado(o: Order): string {
  switch (o.estado) {
    case "pagado":
      return `${o.merchantNombre} ya recibió tu pago y va a preparar tu pedido.`;
    case "en_preparacion":
      return `${o.merchantNombre} está preparando tu pedido.`;
    case "listo":
      return o.tipo === "entrega" ? "Tu pedido va en camino." : `Tu pedido está listo. Pasa por él a ${o.merchantNombre}.`;
    case "entregado":
      return "Pedido entregado. ¡Gracias por tu compra!";
    default:
      return "";
  }
}

export default function SeguimientoPage(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const folio = decodeURIComponent(params.id);
  const [pago, setPago] = useState<Payment | null | undefined>(undefined);
  const [pedido, setPedido] = useState<Order | null>(null);
  const [restantes, setRestantes] = useState(VIGENCIA_SEGUNDOS);
  const [aviso, setAviso] = useState(""); // lector de pantalla
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [banco, setBanco] = useState<string | undefined>(undefined);
  const consultando = useRef(false);
  const estadoAnterior = useRef<string>("");
  const pagoRef = useRef<Payment | null>(null); // para el reloj de 1 s

  const refrescar = useCallback(async () => {
    if (consultando.current) return;
    consultando.current = true;
    try {
      let p = buscarPago(folio) ?? null;
      let o: Order | null = p?.orderId ? listarPedidos().find((x) => x.id === p!.orderId) ?? null : null;
      // Con Supabase manda el servidor (ahí escribe el webhook de Pey y el
      // panel del negocio). Sin Supabase, este celular (DEMO).
      try {
        const r = await fetch(`/api/pago/${encodeURIComponent(folio)}`);
        const d = await r.json().catch(() => ({}));
        if (d.supabase && d.pago) {
          const remoto = d.pago as Payment;
          if (p && remoto.status === "pagado" && p.status !== "pagado") marcarPagoPagado(folio);
          p = { ...(p ?? remoto), status: remoto.status, paidAt: remoto.paidAt ?? p?.paidAt };
          if (p.orderId) {
            const rp = await fetch(`/api/pedido/${encodeURIComponent(p.orderId)}`);
            const dp = await rp.json().catch(() => ({}));
            if (dp.pedido) o = dp.pedido as Order;
          }
        }
      } catch {
        /* sin internet: se queda con lo de este celular */
      }
      pagoRef.current = p;
      setPago(p);
      setPedido(o);
      if (p) setRestantes(restantesDe(p));
    } finally {
      consultando.current = false;
    }
  }, [folio]);

  useEffect(() => {
    setBanco(leerCuenta()?.banco);
    void refrescar();
    const t = setInterval(() => void refrescar(), 3000);
    const reloj1s = setInterval(() => {
      if (pagoRef.current) setRestantes(restantesDe(pagoRef.current));
    }, 1000);
    return () => {
      clearInterval(t);
      clearInterval(reloj1s);
    };
  }, [refrescar]);

  // Anunciar cada cambio de estado al lector de pantalla.
  useEffect(() => {
    if (!pago) return;
    const clave = `${pago.status}-${pedido?.estado ?? ""}`;
    if (estadoAnterior.current && estadoAnterior.current !== clave) {
      setAviso(pago.status === "pagado" ? (pedido ? fraseEstado(pedido) : `Pago de ${mxnCorto(pago.amount)} confirmado.`) : "");
    }
    estadoAnterior.current = clave;
  }, [pago, pedido]);

  async function simularAprobacion() {
    if (!pago) return;
    setOcupado(true);
    setError("");
    try {
      const r = await fetch("/api/simular-pago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: pago.id }),
      });
      if (!r.ok) throw new Error("La simulación solo funciona en modo de prueba.");
      marcarPagoPagado(pago.id);
      if (pedido && pedido.estado === "pendiente") guardarPedido({ ...pedido, estado: "pagado" });
      await refrescar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo simular.");
    } finally {
      setOcupado(false);
    }
  }

  async function enviarOtraVez() {
    if (!pago) return;
    const celular = sessionStorage.getItem(`efdi:cel:${pago.id}`) ?? leerCuenta()?.celular ?? "";
    if (!/^[0-9]{10}$/.test(celular)) {
      setError("No encontramos tu celular. Revisa Mi cuenta y vuelve a hacer el pedido.");
      return;
    }
    setOcupado(true);
    setError("");
    try {
      const r = await fetch("/api/cobro-celular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: pago.amount, phoneNumber: celular, concept: pago.concept }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "No se pudo enviar la solicitud otra vez.");
      // Mismo folio y mismo pedido; nueva solicitud (nuevo transactionId).
      const nuevo: Payment = { ...pago, peyId: d.transactionId, transactionId: d.transactionId, createdAt: new Date().toISOString(), status: "pendiente" };
      const resto = listarPagos().filter((x) => x.id !== pago.id);
      localStorage.setItem(claveLocal("supercodi:pagos"), JSON.stringify(resto));
      guardarPago(nuevo);
      await guardarEnServidor(nuevo);
      pagoRef.current = nuevo;
      setPago(nuevo);
      setRestantes(VIGENCIA_SEGUNDOS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar la solicitud otra vez.");
    } finally {
      setOcupado(false);
    }
  }

  if (pago === undefined) return <div aria-busy="true" className="min-h-screen" />;
  if (pago === null) {
    return (
      <div>
        <Header titulo="No encontramos ese pago" subtitulo="Puede que lo hayas hecho desde otro celular." />
        <div className="px-5 pt-5"><BigButton href="/compro/pedidos">Ver mis pagos</BigButton></div>
        <BottomNav />
      </div>
    );
  }

  const pagado = pago.status === "pagado";
  const vencido = !pagado && restantes <= 0;
  const esPrueba = pago.modo !== "real";

  return (
    <div>
      <Header titulo={pagado ? (pedido ? "Tu pedido" : "Pago listo") : "Aprueba en tu banco"} subtitulo={pago.merchantNombre} compacto />
      <p className="sr-only" role="status" aria-live="polite">{aviso}</p>

      <div className="space-y-5 px-5 pt-5">
        {!pagado && !vencido && (
          <section aria-labelledby="titulo-aprobar" className="rounded-3xl border-2 border-naranja bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id="titulo-aprobar" className="text-xl font-bold text-tinta">
                <ConIcono icono={BellRing} className="!justify-start">Te mandamos la solicitud</ConIcono>
              </h2>
              <p className="shrink-0 rounded-full bg-melonClaro px-3 py-1 text-base font-bold tabular-nums text-naranjaOscuro" aria-label={`Quedan ${reloj(restantes)} minutos`}>
                {reloj(restantes)}
              </p>
            </div>
            <p className="mt-3 font-display text-5xl font-extrabold tabular-nums text-tinta">{mxnCorto(pago.amount)}</p>
            <p className="text-base text-tintaSuave">para {pago.merchantNombre}</p>
            <ol className="mt-4 space-y-2 text-lg text-tinta">
              <li>1. Abre la notificación o la app de {banco && banco !== "Otro" ? <b>{banco}</b> : "tu banco"}.</li>
              <li>2. Busca la solicitud de cobro CoDi de <b>{pago.merchantNombre}</b>.</li>
              <li>3. Revisa que diga <b>{mxnCorto(pago.amount)}</b> y acéptala.</li>
            </ol>
            <p className="mt-4 text-base text-tintaSuave">Esta pantalla cambia sola cuando tu banco confirme.</p>
          </section>
        )}

        {vencido && (
          <section aria-labelledby="titulo-vencio" className="rounded-3xl border-2 border-aviso bg-avisoClaro p-5">
            <h2 id="titulo-vencio" className="text-xl font-bold text-tinta">
              <ConIcono icono={TimerOff} className="!justify-start">La solicitud venció</ConIcono>
            </h2>
            <p className="mt-2 text-lg text-tinta">No se cobró nada. Puedes mandarla otra vez por {mxnCorto(pago.amount)}.</p>
            <div className="mt-4">
              <BigButton onClick={() => void enviarOtraVez()} disabled={ocupado}>
                <ConIcono icono={RefreshCw}>{ocupado ? "Enviando…" : "Enviar otra vez"}</ConIcono>
              </BigButton>
            </div>
          </section>
        )}

        {pagado && (
          <section aria-labelledby="titulo-pagado" className="rounded-3xl bg-dinero p-5 text-white shadow-dinero">
            <h2 id="titulo-pagado" className="text-lg font-bold">
              <ConIcono icono={CircleCheck} className="!justify-start">Pagaste {mxnCorto(pago.amount)}</ConIcono>
            </h2>
            <p className="mt-2 text-xl font-bold leading-snug">
              {pedido ? fraseEstado(pedido) : `${pago.merchantNombre} ya recibió tu pago. Enséñale esta pantalla si te lo pide.`}
            </p>
            {esPrueba && <p className="mt-2 inline-block rounded-full bg-prueba px-3 py-0.5 text-sm font-bold text-tinta">Prueba: no es dinero real</p>}
          </section>
        )}

        {pagado && pedido && (
          <section aria-labelledby="titulo-avance">
            <h2 id="titulo-avance" className="text-xl font-bold text-tinta">Cómo va</h2>
            <ol className="mt-3 rounded-3xl border border-borde bg-white p-4">
              {pasos(pedido.tipo).map((paso, i, todos) => {
                const actual = ORDEN.indexOf(pedido.estado as EstadoPedido);
                const hecho = ORDEN.indexOf(paso.estado) <= actual;
                const esActual = paso.estado === pedido.estado;
                return (
                  <li key={paso.estado} aria-current={esActual ? "step" : undefined} className="flex gap-3">
                    <span className="flex shrink-0 flex-col items-center">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors duration-300 ${
                          hecho ? "border-dinero bg-dinero text-white" : "border-bordeFuerte bg-white text-tintaSuave"
                        }`}
                      >
                        <paso.icono aria-hidden size={20} strokeWidth={TRAZO} />
                      </span>
                      {i < todos.length - 1 && <span aria-hidden className={`my-1 h-6 w-0.5 ${ORDEN.indexOf(todos[i + 1].estado) <= actual ? "bg-dinero" : "bg-borde"}`} />}
                    </span>
                    <span className={`min-w-0 break-words pt-2 text-lg ${esActual ? "font-bold text-tinta" : hecho ? "text-tinta" : "text-tintaSuave"}`}>
                      {paso.titulo}
                      {hecho && !esActual ? <span className="sr-only"> (hecho)</span> : null}
                      {!hecho ? <span className="sr-only"> (pendiente)</span> : null}
                    </span>
                  </li>
                );
              })}
            </ol>
            {pedido.tipo === "entrega" && pedido.direccion && (
              <p className="mt-2 text-base text-tintaSuave">Entrega en: {pedido.direccion}</p>
            )}
          </section>
        )}

        {/* Comprobante: lo que el comprador puede enseñar o consultar. */}
        <section aria-labelledby="titulo-comprobante" className="rounded-3xl border border-borde bg-white p-4">
          <h2 id="titulo-comprobante" className="text-lg font-bold text-tinta">Comprobante</h2>
          <dl className="mt-2 grid grid-cols-[auto,minmax(0,1fr)] gap-x-4 gap-y-1 text-base text-tinta">
            <dt className="text-tintaSuave">Monto</dt>
            <dd className="font-bold tabular-nums">{mxn(pago.amount)}</dd>
            <dt className="text-tintaSuave">Negocio</dt>
            <dd className="break-words">{pago.merchantNombre}</dd>
            {pedido && (
              <>
                <dt className="text-tintaSuave">Pedido</dt>
                <dd className="break-words">{pedido.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}</dd>
              </>
            )}
            <dt className="text-tintaSuave">{pagado ? "Pagado a las" : "Pedido a las"}</dt>
            <dd className="tabular-nums">{horaMx(pago.paidAt ?? pago.createdAt, true)}</dd>
            <dt className="text-tintaSuave">Número EFDI</dt>
            <dd className="tabular-nums">{folioCorto(pago.id)}</dd>
          </dl>
        </section>

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}

        {esPrueba && !pagado && !vencido && (
          <div className="rounded-3xl border-2 border-dashed border-bordeFuerte p-4">
            <p className="font-bold text-tinta">
              <ConIcono icono={FlaskConical} className="!justify-start">Modo de prueba: no se mandó nada a tu banco</ConIcono>
            </p>
            <button
              type="button"
              onClick={() => void simularAprobacion()}
              disabled={ocupado}
              className="mt-3 min-h-[56px] w-full rounded-2xl bg-tinta px-4 py-3 text-lg font-bold text-white transition-transform duration-150 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {ocupado ? "Aprobando…" : "Hacer como que aprobé en mi banco"}
            </button>
          </div>
        )}

        {pagado && (
          <BigButton href="/compro" variante="secundario">Listo</BigButton>
        )}
        <p className="text-center text-base">
          <Link href="/compro/pedidos" className="font-bold text-naranjaOscuro underline underline-offset-4">Ver todos mis pagos</Link>
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
