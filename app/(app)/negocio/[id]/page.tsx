// EFDI — Pagar a un negocio (modo Compro).
// Como el efectivo: escaneas el QR de la tienda, escribes cuánto pagas y
// lo apruebas en tu banco. Sin catálogo, sin carrito, sin pedidos: el
// precio se acuerda en persona, como siempre.
// EFDI pide a Pey un "cobro por mensaje" (CoDi push): te llega una
// notificación de tu banco, la tocas y confirmas con tu huella o NIP.
// EFDI no ve tu cuenta ni tu tarjeta y nunca toca el dinero.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMerchant, mxnCorto } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarPago, nuevoFolio } from "@/lib/store";
import { guardarEnServidor } from "@/lib/sync";
import { agregarMiPedido, celularBonito, guardarCuenta, guardarModo, leerCuenta, type CuentaCompra } from "@/lib/comprador";
import type { Merchant, Payment } from "@/lib/types";
import { ShieldCheck } from "lucide-react";
import { TRAZO } from "@/components/Icono";
import { iconoNegocio } from "@/components/IconoNegocio";

const CAMPO =
  "mt-2 w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-lg text-tinta outline-none focus:border-naranja";
const RAPIDOS = [20, 50, 100, 200];

// QR del mostrador escaneado con EFDI: la liga es /negocio/qr-<IDC>.
const PREFIJO_QR = "qr-";

export default function PagarANegocio({ params }: { params: { id: string } }) {
  const esQrMostrador = params.id.startsWith(PREFIJO_QR);
  const idc = esQrMostrador ? params.id.slice(PREFIJO_QR.length).replace(/[^A-Za-z0-9]/g, "") : "";
  // undefined = buscando; null = no es un QR de EFDI.
  const [negocioQr, setNegocioQr] = useState<Merchant | null | undefined>(esQrMostrador ? undefined : null);
  const merchant = esQrMostrador ? negocioQr : getMerchant(params.id);
  const router = useRouter();
  const [monto, setMonto] = useState("");
  const [queCompraste, setQueCompraste] = useState("");
  const [cuenta, setCuenta] = useState<CuentaCompra | null | undefined>(undefined);
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState("");
  const [celular, setCelular] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const enviando = useRef(false); // anti doble toque: un solo cobro

  useEffect(() => {
    if (!esQrMostrador) return;
    fetch(`/api/qr-codi?idc=${encodeURIComponent(idc)}`)
      .then((r) => r.json())
      .then((d: { encontrado?: boolean; negocio?: string | null }) => {
        setNegocioQr(
          d.encontrado
            ? { id: params.id, nombre: d.negocio || "Este negocio", tipo: "abarrotes", descripcion: "", ciudad: "QR del mostrador", distancia: "", rating: 0, emoji: "", tiempo: "" }
            : null
        );
      })
      .catch(() => setNegocioQr(null));
  }, [esQrMostrador, idc, params.id]);

  useEffect(() => {
    guardarModo("compro");
    const c = leerCuenta();
    setCuenta(c);
    if (c) {
      setNombre(c.nombre);
      setCelular(c.celular);
    }
  }, []);

  if (merchant === undefined) {
    return (
      <div>
        <Header titulo="Buscando el negocio" compacto />
        <p className="px-5 pt-5 text-lg text-tinta" role="status">Un momento…</p>
        <BottomNav />
      </div>
    );
  }

  if (!merchant) {
    return (
      <div>
        <Header titulo="No encontramos esa tienda" />
        <div className="space-y-3 px-5 pt-5">
          <p className="text-lg text-tinta">Puede que el código esté dañado o que el negocio ya no esté en EFDI.</p>
          <BigButton href="/compro/escanear">Escanear otra vez</BigButton>
          <BigButton href="/compro" variante="secundario">Volver al inicio</BigButton>
        </div>
        <BottomNav />
      </div>
    );
  }

  const Icono = iconoNegocio(merchant.id);
  const total = Math.round(Number(monto) * 100) / 100;
  const celularLimpio = celular.replace(/[^0-9]/g, "");
  const pedirCuenta = cuenta === null || editando;

  async function pagar() {
    if (enviando.current) return;
    setError("");
    if (!(total > 0)) return setError("Escribe cuánto vas a pagar.");
    if (total > 20000) return setError("Puedes pagar hasta $20,000 por compra.");
    if (!nombre.trim()) return setError("Escribe tu nombre, para que el negocio sepa quién le pagó.");
    if (!/^[0-9]{10}$/.test(celularLimpio)) return setError("Escribe tu celular de 10 dígitos, sin +52.");

    enviando.current = true;
    setCargando(true);
    const concepto = `${merchant!.nombre}${queCompraste.trim() ? `: ${queCompraste.trim()}` : ""}`.slice(0, 40);
    try {
      const res = await fetch("/api/cobro-celular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: total, phoneNumber: celularLimpio, concept: concepto, bankAccountId: merchant!.bankAccountId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo enviar la solicitud de pago. Intenta de nuevo.");

      // Se recuerda en este celular para que la próxima vez sea un toque.
      guardarCuenta({ nombre: nombre.trim(), celular: celularLimpio, banco: cuenta?.banco });

      const pago: Payment = {
        // Si vino del QR del mostrador, el folio lleva su IDC para que el
        // pago también aparezca en Mi QR del negocio (ver listarPagosPorPeyId).
        id: esQrMostrador ? `QP-${idc}-${nuevoFolio()}`.slice(0, 40) : nuevoFolio(),
        peyId: data.transactionId, // el webhook lo busca por aquí
        merchantId: merchant!.id,
        merchantNombre: merchant!.nombre,
        concept: concepto,
        amount: total,
        status: "pendiente",
        modo: data.modo,
        createdAt: new Date().toISOString(),
        transactionId: data.transactionId,
      };
      await guardarEnServidor(pago);
      guardarPago(pago);
      agregarMiPedido(pago.id);
      sessionStorage.setItem(`efdi:cel:${pago.id}`, celularLimpio); // para "enviar otra vez"
      router.push(`/compro/pedido/${encodeURIComponent(pago.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo enviar la solicitud de pago. Intenta de nuevo.");
    } finally {
      setCargando(false);
      enviando.current = false;
    }
  }

  return (
    <div>
      <Header titulo={`Pagar a ${merchant.nombre}`} compacto />
      <div className="space-y-5 px-5 pt-5">
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-melonClaro text-naranjaOscuro">
            <Icono aria-hidden size={30} strokeWidth={TRAZO} />
          </span>
          <p className="min-w-0 text-base text-tintaSuave">{merchant.ciudad}</p>
        </div>

        <div>
          <label htmlFor="monto-pago" className="text-lg font-bold text-tinta">¿Cuánto vas a pagar?</label>
          <input
            id="monto-pago"
            type="number"
            min="1"
            step="0.01"
            inputMode="decimal"
            autoFocus
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0"
            className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 font-display text-4xl font-extrabold text-tinta outline-none placeholder:font-normal placeholder:text-tintaSuave/60 focus:border-naranja"
          />
          <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Montos rápidos">
            {RAPIDOS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonto(String(m))}
                className="min-h-[48px] rounded-full bg-melonClaro text-lg font-bold tabular-nums text-naranjaOscuro transition-transform duration-150 ease-out active:scale-[0.96]"
              >
                ${m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="que-compraste" className="text-lg font-bold text-tinta">
            ¿Qué compraste? <span className="font-normal text-tintaSuave">(opcional)</span>
          </label>
          <input id="que-compraste" maxLength={24} value={queCompraste} onChange={(e) => setQueCompraste(e.target.value)} placeholder="Ej: 2 kg de manzana" className={CAMPO} />
        </div>

        {/* Mi cuenta para pagar: solo nombre y celular. Nada bancario. */}
        {cuenta !== undefined && (
          <section aria-labelledby="titulo-cuenta" className="rounded-3xl border border-borde bg-white p-4">
            <h2 id="titulo-cuenta" className="text-lg font-bold text-tinta">Te llega la solicitud a tu celular</h2>
            {!pedirCuenta && cuenta ? (
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-base text-tinta">
                  {cuenta.nombre}, <b className="tabular-nums">{celularBonito(cuenta.celular, true)}</b>
                  {cuenta.banco && cuenta.banco !== "Otro" ? <>, en tu app de <b>{cuenta.banco}</b></> : null}
                </p>
                <button type="button" onClick={() => setEditando(true)} className="min-h-[44px] text-base font-bold text-naranjaOscuro underline underline-offset-4">
                  Cambiar
                </button>
              </div>
            ) : (
              <div className="mt-2 space-y-3">
                <div>
                  <label htmlFor="nombre-comprador" className="text-base font-bold text-tinta">Tu nombre</label>
                  <input id="nombre-comprador" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" placeholder="Ej: Ana" className={CAMPO} />
                </div>
                <div>
                  <label htmlFor="celular-comprador" className="text-base font-bold text-tinta">Tu celular</label>
                  <input
                    id="celular-comprador"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={14}
                    value={celular}
                    onChange={(e) => setCelular(e.target.value)}
                    placeholder="10 dígitos"
                    aria-describedby="ayuda-celular"
                    className={`${CAMPO} tabular-nums`}
                  />
                  <p id="ayuda-celular" className="mt-1 text-sm text-tintaSuave">El número con el que tienes CoDi en tu banco. Se guarda en este celular.</p>
                </div>
              </div>
            )}
          </section>
        )}

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}

        <BigButton onClick={pagar} disabled={cargando}>
          {cargando ? "Enviando a tu banco…" : total > 0 ? `Pagar ${mxnCorto(total)}` : "Pagar"}
        </BigButton>
        <p className="text-center text-sm text-tintaSuave">
          <ShieldCheck aria-hidden size={16} strokeWidth={TRAZO} className="mr-1 inline-block align-[-3px] text-exito" />
          Lo apruebas en tu banco con tu huella o NIP. El dinero va directo al negocio.
        </p>
        <p className="text-center text-base">
          <Link href="/compro/escanear" className="font-bold text-naranjaOscuro underline underline-offset-4">¿No es este negocio? Escanear otro</Link>
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
