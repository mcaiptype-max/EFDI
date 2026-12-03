// SuperCoDi — Panel del comerciante.
// Ventas del día, pedidos en vivo y botón de cobrar rápido.
// El comerciante avanza cada pedido con un solo botón.
// SINCRONIZACIÓN 2 CELULARES: consulta /api/pedidos cada 3 segundos
// y además se suscribe a Realtime de Supabase (canal "orders") cuando
// hay Supabase configurado. Cuando un cliente paga en su celular, el
// pedido aparece aquí en vivo, sin recargar. Sin Supabase, usa los
// datos locales (modo DEMO).
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { avanzarPedido as avanzarLocal, listarPagos, listarPedidos as listarLocal } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { esHoyMx, mxn } from "@/lib/data";
import OrderCard from "@/components/OrderCard";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import type { Order, Payment } from "@/lib/types";
import { HandCoins, QrCode, ScanQrCode } from "lucide-react";
import { ConIcono } from "@/components/Icono";

/** Suma de pagos ya pagados HOY (hora de México): QR fijo + QR dinámico. */
function sumarHoy(pagos: Payment[]): number {
  return pagos
    .filter((p) => p.status === "pagado" && esHoyMx(p.paidAt ?? p.createdAt))
    .reduce((s, p) => s + p.amount, 0);
}

export default function ComerciantePage() {
  const [pedidos, setPedidos] = useState<Order[]>([]);
  const [ventasHoy, setVentasHoy] = useState(0);
  const [enVivo, setEnVivo] = useState(false);
  const consultaEnCurso = useRef(false);

  const refrescar = useCallback(async () => {
    if (consultaEnCurso.current) return;
    consultaEnCurso.current = true;
    try {
      const res = await fetch("/api/pedidos");
      const data = await res.json().catch(() => ({}));
      if (data.supabase && Array.isArray(data.pedidos)) {
        const lista = data.pedidos as Order[];
        setPedidos(lista);
        setEnVivo(true);
        // Ventas = pagos cobrados hoy (QR fijo + pedidos), del servidor,
        // más los pagos simulados en DEMO de este celular que no estén ahí.
        // (En DEMO un pago puede estar "pendiente" en el servidor y
        // "pagado" solo en local por el simulador: gana el local.)
        const porId = new Map<string, Payment>();
        for (const p of Array.isArray(data.pagos) ? (data.pagos as Payment[]) : []) porId.set(p.id, p);
        for (const p of listarPagos()) if (p.modo === "demo" && p.status === "pagado") porId.set(p.id, p);
        setVentasHoy(sumarHoy([...porId.values()]));
        return;
      }
      // Fallback DEMO: datos locales de este celular.
      setEnVivo(false);
      setPedidos(listarLocal());
      setVentasHoy(sumarHoy(listarPagos()));
    } catch {
      setEnVivo(false);
      setPedidos(listarLocal());
    } finally {
      consultaEnCurso.current = false;
    }
  }, []);

  useEffect(() => {
    void refrescar();
    const t = setInterval(() => void refrescar(), 3000);

    // Realtime: si hay Supabase, cualquier cambio en orders refresca al instante.
    let canal: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;
    if (supabase) {
      canal = supabase
        .channel("orders-en-vivo")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void refrescar())
        .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => void refrescar())
        .subscribe();
    }
    return () => {
      clearInterval(t);
      if (canal && supabase) void supabase.removeChannel(canal);
    };
  }, [refrescar]);

  async function onAvanzar(id: string) {
    try {
      const res = await fetch("/api/pedidos/avanzar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.supabase && data.pedido) { await refrescar(); return; }
    } catch {
      // Sin servidor: se avanza en local.
    }
    avanzarLocal(id);
    await refrescar();
  }

  return (
    <div>
      <Header titulo="Mi negocio" subtitulo="Ventas, pedidos en vivo y cobrar rápido." />
      <div className="space-y-5 px-5 pt-5">
        <div className="rounded-3xl bg-tinta p-5 text-white">
          <p className="text-base">Cobrado hoy</p>
          <p className="text-4xl font-extrabold">{mxn(ventasHoy)}</p>
          <p className="mt-1 text-sm opacity-80">{pedidos.filter((p) => p.estado !== "entregado").length} pedidos por entregar</p>
          <p className="mt-1 flex items-center gap-2 text-sm font-bold">
            <span aria-hidden className={`inline-block h-3 w-3 rounded-full ${enVivo ? "bg-lime-300" : "bg-white/70"}`} />
            {enVivo ? "Conectado" : "Modo prueba: solo se ve en este celular"}
          </p>
        </div>

        <BigButton href="/mi-qr"><ConIcono icono={QrCode}>Mi QR del mostrador</ConIcono></BigButton>
        <BigButton href="/cobrar" variante="secundario"><ConIcono icono={HandCoins}>Cobrar monto exacto</ConIcono></BigButton>
        <BigButton href="/comerciante/qr-tienda" variante="secundario"><ConIcono icono={ScanQrCode}>QR de tu tienda</ConIcono></BigButton>

        <section>
          <h2 className="text-xl font-bold">Pedidos en vivo</h2>
          <div className="mt-3 space-y-3">
            {pedidos.length === 0 && (
              <p className="rounded-3xl bg-white p-5 text-center text-tintaSuave">
                Aún no hay pedidos. Cuando un cliente pague con CoDi, su pedido aparece aquí al instante.
              </p>
            )}
            {pedidos.map((p) => <OrderCard key={p.id} order={p} onAvanzar={onAvanzar} />)}
          </div>
        </section>

        <p className="rounded-3xl bg-white p-4 text-center text-sm text-tintaSuave">
          Cuando un cliente pida y pague en la app, su pedido aparece aquí. Se actualiza solo.
        </p>
      </div>
      <BottomNav />
    </div>
  );
}
