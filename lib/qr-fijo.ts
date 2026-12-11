// SuperCoDi — QR fijo (v2, la forma PRINCIPAL de cobrar).
// El negocio genera UN solo QR CoDi con monto libre (amount 0) y lo
// pega en el mostrador. El cliente escanea, escribe el monto que
// acordaron (como si pagara en efectivo) y paga con su banco.
// No hay catálogo que mantener: por eso resuelve precios dinámicos
// de fruta y stock agotado — el precio se acuerda en persona.
//
// Guardado:
// - Siempre en localStorage de este celular (modo DEMO y real).
// - Además, en Supabase en la tabla `qr_fijo` (ver supabase/schema.sql)
//   vía POST /api/mi-qr, para que el webhook sepa que ese codiQrId
//   es un QR fijo y cree UN pago nuevo por cada cobro que llegue
//   (no se puede reutilizar una sola fila de `payments`: un QR fijo
//   recibe muchos pagos, cada uno con su monto, folio y hora).
// Un QR fijo NO se guarda como un Payment de amount 0: eso solo
// representaría un pago, no un QR que cobra muchas veces.

import { fechaMx } from "./data";
import { claveLocal } from "@/lib/prueba";

export interface QrFijo {
  /** Folio del QR fijo, ej: QR-FIJO-20261201-0001. Es el numRef que se manda a Pey. */
  id: string;
  /** IDC de Banxico / id de Pey (codiQrId). Clave para emparejar el webhook. */
  peyId?: string;
  qrString: string;
  qrImage?: string | null;
  concept: string;
  modo: "demo" | "real";
  createdAt: string;
  /** Nombre del negocio que sale en grande en el letrero impreso.
   *  Solo se guarda en este celular (el servidor no lo necesita). */
  negocio?: string;
}

const KEY_QR_FIJO = "supercodi:qr-fijo";

function leer<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(claveLocal(key));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function leerQrFijo(): QrFijo | null {
  return leer<QrFijo | null>(KEY_QR_FIJO, null);
}

export function guardarQrFijo(qr: QrFijo) {
  if (typeof window === "undefined") return;
  localStorage.setItem(claveLocal(KEY_QR_FIJO), JSON.stringify(qr));
}

export function borrarQrFijo() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(claveLocal(KEY_QR_FIJO));
}

/** Folio legible para el QR fijo. */
export function nuevoFolioQrFijo(): string {
  const fecha = fechaMx().replaceAll("-", ""); // fecha en hora de México
  return `QR-FIJO-${fecha}-${String(Date.now()).slice(-4)}`;
}

/** Llave del negocio para un QR (la da el servidor; ver lib/db.ts). */
const KEY_LLAVE = "efdi:llave-negocio:";
export function leerLlave(peyId?: string | null): string | null {
  if (!peyId || typeof window === "undefined") return null;
  try {
    return localStorage.getItem(claveLocal(KEY_LLAVE + peyId));
  } catch {
    return null;
  }
}
function guardarLlave(peyId: string, llave: string) {
  try {
    localStorage.setItem(claveLocal(KEY_LLAVE + peyId), llave);
  } catch {
    /* sin almacenamiento: se pedirá de nuevo */
  }
}
/** Cabeceras para pedir los cobros de un QR con la llave del negocio. */
export function cabecerasLlave(peyId?: string | null): Record<string, string> {
  const llave = leerLlave(peyId);
  return llave ? { "x-efdi-llave": llave } : {};
}

/** Registra el QR fijo en el servidor (Supabase) y guarda la llave del
 *  negocio que responde. Nunca rompe el flujo. `ajeno`: ese QR ya está
 *  ligado a otro celular. */
export async function registrarQrFijoConLlave(qr: QrFijo): Promise<{ supabase: boolean; ajeno: boolean }> {
  try {
    const res = await fetch("/api/mi-qr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrFijo: qr, llave: leerLlave(qr.peyId) }),
    });
    const data = await res.json().catch(() => ({}));
    if (typeof data.llave === "string" && qr.peyId) guardarLlave(qr.peyId, data.llave);
    return { supabase: Boolean(data.supabase), ajeno: Boolean(data.ajeno) };
  } catch {
    return { supabase: false, ajeno: false };
  }
}

/** Registra el QR fijo en el servidor (Supabase). Nunca rompe el flujo:
 *  si no hay Supabase, devuelve { supabase: false } y el QR sigue
 *  guardado en localStorage. */
export async function registrarQrFijoEnServidor(qr: QrFijo): Promise<boolean> {
  return (await registrarQrFijoConLlave(qr)).supabase;
}
