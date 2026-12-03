// EFDI — Confirmar y pagar (modo Compro).
// Revisa el pedido (o escribe el monto acordado), elige recoger o a
// domicilio y toca Pagar. EFDI pide a Pey un "cobro por mensaje" (CoDi
// push): la solicitud llega a la app del banco del comprador, en su mismo
// celular, y él la aprueba ahí. EFDI no ve su cuenta ni su tarjeta.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMerchant, mxn, mxnCorto } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarPago, guardarPedido, nuevoFolio } from "@/lib/store";
import { guardarEnServidor } from "@/lib/sync";
import {
  agregarMiPedido,
  BANCOS,
  celularBonito,
  guardarCuenta,
  KEY_CARRITO,
  leerCuenta,
  type CarritoGuardado,
  type CuentaCompra,
} from "@/lib/comprador";
import type { Order, Payment } from "@/lib/types";
import { Landmark, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

const CAMPO =
  "mt-2 w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-lg text-tinta outline-none focus:border-naranja";

export default function CarritoPage() {
  const router = useRouter();
  const [carrito, setCarrito] = useState<CarritoGuardado | null | undefined>(undefined);
  const [tipo, setTipo] = useState<"recoger" | "entrega">("recoger");
  const [direccion, setDireccion] = useState("");
  const [monto, setMonto] = useState("");
  const [queCompraste, setQueCompraste] = useState("");
  // Cuenta para pagar: si ya está guardada solo se muestra; si no, se pide aquí.
  const [cuenta, setCuenta] = useState<CuentaCompra | null>(null);
  const [editandoCuenta, setEditandoCuenta] = useState(false);
  const [nombre, setNombre] = useState("");
  const [celular, setCelular] = useState("");
  const [banco, setBanco] = useState("");
  const [recordar, setRecordar] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const enviando = useRef(false); // anti doble toque: un solo cobro

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY_CARRITO);
      setCarrito(raw ? (JSON.parse(raw) as CarritoGuardado) : null);
    } catch {
      setCarrito(null);
    }
    const c = leerCuenta();
    setCuenta(c);
    if (c) {
      setNombre(c.nombre);
      setCelular(c.celular);
      setBanco(c.banco ?? "");
    }
  }, []);

  if (carrito === undefined) return <div aria-busy="true" className="min-h-screen" />;

  const merchant = carrito ? getMerchant(carrito.merchantId) : undefined;
  if (!carrito || !merchant) {
    return (
      <div>
        <Header titulo="Aún no hay pedido" subtitulo="Escanea el QR de una tienda o elige un negocio." />
        <div className="space-y-3 px-5 pt-5">
          <BigButton href="/compro/escanear">Escanear QR de tienda</BigButton>
          <BigButton href="/compro" variante="secundario">Ver negocios</BigButton>
        </div>
        <BottomNav />
      </div>
    );
  }

  const montoLibre = Boolean(carrito.montoLibre);
  const total = montoLibre ? Math.round(Number(monto) * 100) / 100 : carrito.total;
  const celularLimpio = celular.replace(/[^0-9]/g, "");
  const pedirCuenta = !cuenta || editandoCuenta;

  async function pagar() {
    if (enviando.current) return;
    setError("");
    // Validar antes de llamar al servidor: errores en el mismo lugar.
    if (!(total > 0)) return setError("Escribe cuánto vas a pagar.");
    if (total > 20000) return setError("Puedes pagar hasta $20,000 por compra.");
    if (tipo === "entrega" && !montoLibre && direccion.trim().length < 5) return setError("Escribe a dónde te lo llevan.");
    if (!nombre.trim()) return setError("Escribe tu nombre, para que el negocio sepa de quién es el pedido.");
    if (!/^[0-9]{10}$/.test(celularLimpio)) return setError("Escribe tu celular de 10 dígitos, sin +52.");

    enviando.current = true;
    setCargando(true);
    const concepto = (
      montoLibre ? `${merchant!.nombre}${queCompraste.trim() ? `: ${queCompraste.trim()}` : ""}` : `Pedido ${merchant!.nombre}`
    ).slice(0, 40);
    try {
      const res = await fetch("/api/cobro-celular", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: total, phoneNumber: celularLimpio, concept: concepto, bankAccountId: merchant!.bankAccountId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo enviar la solicitud de pago. Intenta de nuevo.");

      const nuevaCuenta: CuentaCompra = { nombre: nombre.trim(), celular: celularLimpio, banco: banco || undefined };
      if (recordar) guardarCuenta(nuevaCuenta);

      const ahora = new Date().toISOString();
      const pago: Payment = {
        id: nuevoFolio(),
        peyId: data.transactionId, // el webhook lo busca por aquí
        merchantId: merchant!.id,
        merchantNombre: merchant!.nombre,
        concept: concepto,
        amount: total,
        status: "pendiente",
        modo: data.modo,
        createdAt: ahora,
        transactionId: data.transactionId,
      };
      // Monto libre: es un pago en el puesto, no un pedido que preparar.
      const pedido: Order | null = montoLibre
        ? null
        : {
            id: `pedido-${Date.now().toString(36)}`,
            merchantId: merchant!.id,
            merchantNombre: merchant!.nombre,
            cliente: nombre.trim(),
            items: carrito!.items.map((i) => ({ nombre: i.product.nombre, cantidad: i.cantidad, precio: i.product.precio })),
            total,
            estado: "pendiente", // pasa a "pagado" cuando el banco confirma
            tipo,
            direccion: tipo === "entrega" ? direccion.trim() : undefined,
            createdAt: ahora,
          };
      if (pedido) pago.orderId = pedido.id;
      const guardado = await guardarEnServidor(pago, pedido);
      if (pedido && guardado.supabase && guardado.pedido) {
        pago.orderId = guardado.pedido.id;
        pedido.id = guardado.pedido.id;
      }
      guardarPago(pago);
      if (pedido) guardarPedido(pedido);
      agregarMiPedido(pago.id);
      sessionStorage.removeItem(KEY_CARRITO);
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
      <Header titulo={montoLibre ? "Pagar un monto" : "Tu pedido"} subtitulo={merchant.nombre} />
      <div className="space-y-5 px-5 pt-5">
        {montoLibre ? (
          <section aria-label="Monto a pagar" className="space-y-4">
            <div>
              <label htmlFor="monto-libre" className="text-lg font-bold text-tinta">¿Cuánto vas a pagar?</label>
              <input
                id="monto-libre"
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                placeholder="0"
                className="mt-2 w-full rounded-3xl border-2 border-bordeFuerte bg-white px-5 py-4 font-display text-3xl font-extrabold text-tinta outline-none placeholder:font-normal placeholder:text-tintaSuave/60 focus:border-naranja"
              />
              <p className="mt-1 text-sm text-tintaSuave">El monto que acordaste con el vendedor.</p>
            </div>
            <div>
              <label htmlFor="que-compraste" className="text-lg font-bold text-tinta">
                ¿Qué compraste? <span className="font-normal text-tintaSuave">(opcional)</span>
              </label>
              <input id="que-compraste" maxLength={24} value={queCompraste} onChange={(e) => setQueCompraste(e.target.value)} placeholder="Ej: 2 kg de manzana" className={CAMPO} />
            </div>
          </section>
        ) : (
          <section aria-labelledby="titulo-lo-que-pides">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="titulo-lo-que-pides" className="text-xl font-bold text-tinta">Lo que pides</h2>
              <Link href={`/negocio/${merchant.id}`} className="text-base font-bold text-naranjaOscuro underline underline-offset-4">Cambiar</Link>
            </div>
            <ul className="mt-2 divide-y divide-borde rounded-3xl border border-borde bg-white">
              {carrito.items.map((i) => (
                <li key={i.product.id} className="flex justify-between gap-3 px-4 py-3 text-lg">
                  <span className="min-w-0">{i.cantidad} × {i.product.nombre}</span>
                  <span className="shrink-0 font-bold tabular-nums">{mxn(i.product.precio * i.cantidad)}</span>
                </li>
              ))}
            </ul>

            <fieldset className="mt-5">
              <legend className="text-lg font-bold text-tinta">¿Cómo lo recibes?</legend>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {([
                  ["recoger", "Paso por él", ShoppingBag],
                  ["entrega", "A domicilio", Truck],
                ] as const).map(([valor, texto, Icono]) => (
                  <button
                    key={valor}
                    type="button"
                    aria-pressed={tipo === valor}
                    onClick={() => setTipo(valor)}
                    className={`flex min-h-[64px] items-center justify-center gap-2 rounded-3xl border-2 px-3 text-base font-bold transition-transform duration-150 ease-out active:scale-[0.98] ${
                      tipo === valor ? "border-naranja bg-naranja text-white" : "border-bordeFuerte bg-white text-tinta"
                    }`}
                  >
                    <Icono aria-hidden size={22} strokeWidth={TRAZO} />
                    {texto}
                  </button>
                ))}
              </div>
              {tipo === "entrega" && (
                <div className="mt-3">
                  <label htmlFor="direccion" className="text-base font-bold text-tinta">¿A dónde te lo llevan?</label>
                  <input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} autoComplete="street-address" placeholder="Calle, número o una referencia" className={CAMPO} />
                </div>
              )}
            </fieldset>
          </section>
        )}

        {/* Mi cuenta para pagar: solo nombre y celular. Nada bancario. */}
        <section aria-labelledby="titulo-cuenta" className="rounded-3xl border border-borde bg-white p-4">
          <h2 id="titulo-cuenta" className="text-lg font-bold text-tinta">
            <ConIcono icono={Landmark} className="!justify-start">Pagas con la app de tu banco</ConIcono>
          </h2>
          {!pedirCuenta && cuenta ? (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-base text-tinta">
                Te llegará la solicitud a tu celular <b className="tabular-nums">{celularBonito(cuenta.celular, true)}</b>
                {cuenta.banco && cuenta.banco !== "Otro" ? <>, en tu app de <b>{cuenta.banco}</b></> : null}.
              </p>
              <button type="button" onClick={() => setEditandoCuenta(true)} className="min-h-[44px] text-base font-bold text-naranjaOscuro underline underline-offset-4">
                Cambiar
              </button>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-base text-tintaSuave">Te mandamos la solicitud de pago a tu celular y la apruebas en tu banco.</p>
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
                <p id="ayuda-celular" className="mt-1 text-sm text-tintaSuave">El mismo número con el que tienes CoDi en tu banco.</p>
              </div>
              <div>
                <label htmlFor="banco-comprador" className="text-base font-bold text-tinta">
                  Tu banco <span className="font-normal text-tintaSuave">(opcional)</span>
                </label>
                <select id="banco-comprador" value={banco} onChange={(e) => setBanco(e.target.value)} className={CAMPO}>
                  <option value="">Prefiero no decir</option>
                  {BANCOS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <label className="flex min-h-[44px] items-center gap-3 text-base text-tinta">
                <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="h-6 w-6 accent-naranja" />
                Recordar en este celular
              </label>
            </div>
          )}
        </section>

        <div className="flex items-baseline justify-between rounded-3xl bg-tinta px-5 py-4 text-white">
          <span className="text-lg">Total</span>
          <span className="font-display text-3xl font-extrabold tabular-nums">{total > 0 ? mxn(total) : "$0"}</span>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}

        <BigButton onClick={pagar} disabled={cargando}>
          {cargando ? "Enviando a tu banco…" : total > 0 ? `Pagar ${mxnCorto(total)}` : "Pagar"}
        </BigButton>
        <p className="text-center text-sm text-tintaSuave">
          <ShieldCheck aria-hidden size={16} strokeWidth={TRAZO} className="mr-1 inline-block align-[-3px] text-exito" />
          EFDI no ve tu cuenta ni tu tarjeta. El dinero va directo de tu banco al negocio.
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
