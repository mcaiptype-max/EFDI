// SuperCoDi — sincronización cliente -> servidor (Supabase).
// Se usa desde el navegador, DESPUÉS de crear el cobro en Pey.
// Si Supabase no está configurado, el servidor responde
// { supabase: false } y la app sigue con datos locales (modo DEMO).
// Si está configurado, el pago y el pedido quedan en Supabase y el
// webhook de Pey los encuentra para marcarlos pagados. Así el pago
// hecho en el celular del cliente aparece en el del comerciante.
import type { Order, Payment } from "./types";

export interface ResultadoGuardado {
  supabase: boolean;
  pago: Payment;
  pedido: Order | null;
  pedidoDbId?: string | null;
}

/** Guarda un pago (y su pedido, si hay) en el servidor. Nunca rompe el flujo. */
export async function guardarEnServidor(pago: Payment, pedido?: Order | null): Promise<ResultadoGuardado> {
  try {
    const res = await fetch("/api/pagos/guardar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pago, pedido: pedido ?? null }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { supabase: false, pago, pedido: pedido ?? null };
    return {
      supabase: Boolean(data.supabase),
      pago: (data.pago as Payment) ?? pago,
      pedido: (data.pedido as Order | null) ?? pedido ?? null,
      pedidoDbId: (data.pedido as Order | null)?.id ?? null,
    };
  } catch {
    return { supabase: false, pago, pedido: pedido ?? null };
  }
}

/** Genera una clave única por intento de cobro (anti doble clic). */
export function nuevaClaveIdempotencia(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `intento-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
