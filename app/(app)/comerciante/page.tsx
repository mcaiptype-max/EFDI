// EFDI — Cobros (modo Vendo): todo lo que entró, lo más reciente primero.
// Como contar el efectivo de la caja: total de hoy, cada cobro con su hora
// y, abajo, los días anteriores. Incluye los pagos al QR del mostrador,
// los de "Cobrar monto exacto" y los que los clientes mandan desde EFDI.
// Con Supabase consulta el servidor cada 1.5 s (y Realtime); sin Supabase,
// los datos de este celular (modo de prueba).
"use client";

import { Consejo } from "@/components/Consejo";
import { useCallback, useEffect, useRef, useState } from "react";
import { listarPagos, marcarPagoPagado } from "@/lib/store";
import { cabecerasLlave, leerQrFijo } from "@/lib/qr-fijo";
import { esHoyMx, fechaCortaMx, horaMx, mxnCorto } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import type { Payment } from "@/lib/types";
import { HandCoins, QrCode } from "lucide-react";
import { ConIcono } from "@/components/Icono";

/** Une servidor + este celular sin repetir (en prueba gana lo local). */
function unir(remotos: Payment[], locales: Payment[]): Payment[] {
  const porId = new Map<string, Payment>();
  for (const p of remotos) porId.set(p.id, p);
  for (const p of locales) if (!porId.has(p.id) || (p.modo === "demo" && p.status === "pagado")) porId.set(p.id, p);
  return [...porId.values()]
    .filter((p) => p.status === "pagado")
    .sort((a, b) => (b.paidAt ?? b.createdAt).localeCompare(a.paidAt ?? a.createdAt));
}

/** Lo que le sirve al vendedor: qué compró el cliente, sin repetir el
 *  nombre de su propio negocio ("Frutas El Güero: Manzanas" → "Manzanas"). */
function queVendio(p: Payment): string {
  const c = (p.concept ?? "").trim();
  if (p.merchantNombre && c.startsWith(p.merchantNombre)) {
    const resto = c.slice(p.merchantNombre.length).replace(/^[:\s]+/, "");
    return resto || "Pago con EFDI";
  }
  return c || "Cobro";
}

function FilaCobro({ p }: { p: Payment }) {
  const cuando = p.paidAt ?? p.createdAt;
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="min-w-0">
        <span className="block truncate text-base font-bold text-tinta">{queVendio(p)}</span>
        <span className="block text-sm text-tintaSuave tabular-nums">
          {esHoyMx(cuando) ? horaMx(cuando) : `${fechaCortaMx(cuando)}, ${horaMx(cuando)}`}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {p.modo !== "real" && <span className="rounded-full bg-prueba px-2 py-0.5 text-sm font-bold text-tinta">Prueba</span>}
        <span className="font-display text-xl font-extrabold tabular-nums text-tinta">{mxnCorto(p.amount)}</span>
      </span>
    </li>
  );
}

export default function Cobros() {
  const [cobros, setCobros] = useState<Payment[] | null>(null);
  const [enVivo, setEnVivo] = useState(false);
  const consultando = useRef(false);

  // Cobros de ESTE negocio: los del QR del mostrador (el servidor los da
  // solo con la llave del negocio) y los de monto exacto creados en este
  // celular. Ya no se pide la lista de todos los pagos.
  const refrescar = useCallback(async () => {
    if (consultando.current) return;
    consultando.current = true;
    let conServidor = false;
    try {
      let remotos: Payment[] = [];
      const qr = leerQrFijo();
      if (qr?.peyId) {
        const res = await fetch(`/api/mi-qr/pagos?peyId=${encodeURIComponent(qr.peyId)}`, { headers: cabecerasLlave(qr.peyId) });
        const data = await res.json().catch(() => ({}));
        if (data.supabase) conServidor = true;
        if (res.ok && Array.isArray(data.pagos)) remotos = data.pagos as Payment[];
      }
      // Cobros de monto exacto de las últimas 24 h que aquí siguen
      // pendientes: se pregunta al servidor si ya se pagaron.
      const pendientes = listarPagos()
        .filter((p) => p.status === "pendiente" && p.modo === "real" && Date.now() - Date.parse(p.createdAt) < 86_400_000)
        .slice(0, 10);
      for (const p of pendientes) {
        const r = await fetch(`/api/pago/${encodeURIComponent(p.id)}`).catch(() => null);
        const d = r ? await r.json().catch(() => ({})) : {};
        if (d.supabase) conServidor = true;
        if (d.pago?.status === "pagado") marcarPagoPagado(p.id);
      }
      setEnVivo(conServidor);
      setCobros(unir(remotos, listarPagos()));
    } catch {
      setEnVivo(false);
      setCobros(unir([], listarPagos()));
    } finally {
      consultando.current = false;
    }
  }, []);

  useEffect(() => {
    void refrescar();
    const t = setInterval(() => void refrescar(), 1500);
    return () => clearInterval(t);
  }, [refrescar]);

  const hoy = (cobros ?? []).filter((p) => esHoyMx(p.paidAt ?? p.createdAt));
  const antes = (cobros ?? []).filter((p) => !esHoyMx(p.paidAt ?? p.createdAt));
  const totalHoy = hoy.reduce((s, p) => s + p.amount, 0);

  return (
    <div>
      <Header titulo="Cobros" />
      <div className="space-y-5 px-5 pt-5">
        <Consejo id="cobros">Aquí se suma todo lo que te pagan: hoy arriba y los días anteriores abajo.</Consejo>
        <section aria-labelledby="titulo-hoy" className="rounded-3xl bg-tinta p-5 text-white">
          <h2 id="titulo-hoy" className="text-base">Cobrado hoy</h2>
          <p className="break-all font-display text-5xl font-extrabold tabular-nums">{mxnCorto(totalHoy)}</p>
          <p className="mt-1 text-base">{hoy.length} {hoy.length === 1 ? "cobro" : "cobros"}</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-bold">
            <span aria-hidden className={`inline-block h-3 w-3 rounded-full ${enVivo ? "bg-lime-300" : "bg-white/70"}`} />
            {enVivo ? "Conectado" : "Modo prueba: solo se ve en este celular"}
          </p>
        </section>

        <section aria-labelledby="titulo-lista-hoy">
          <h2 id="titulo-lista-hoy" className="text-xl font-bold text-tinta">Hoy</h2>
          {cobros === null ? (
            <p aria-busy="true" className="mt-2 text-lg text-tintaSuave">Revisando tus cobros…</p>
          ) : hoy.length === 0 ? (
            <p className="mt-2 rounded-3xl bg-white p-5 text-center text-tintaSuave">
              Aún no cobras nada hoy. Cada pago que entre aparece aquí solo.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
              {hoy.map((p) => <FilaCobro key={p.id} p={p} />)}
            </ul>
          )}
        </section>

        {antes.length > 0 && (
          <details className="efdi-plegable rounded-3xl border border-borde bg-white">
            <summary className="flex min-h-[56px] cursor-pointer items-center px-4 text-lg font-bold text-tinta transition-colors duration-150 active:bg-tinta/5">
              Días anteriores ({antes.length})
            </summary>
            <ul className="divide-y divide-borde border-t border-borde">
              {antes.map((p) => <FilaCobro key={p.id} p={p} />)}
            </ul>
          </details>
        )}

        <BigButton href="/mi-qr"><ConIcono icono={QrCode}>Mi QR del mostrador</ConIcono></BigButton>
        <BigButton href="/cobrar" variante="secundario"><ConIcono icono={HandCoins}>Cobrar monto exacto</ConIcono></BigButton>
      </div>
      <BottomNav />
    </div>
  );
}
