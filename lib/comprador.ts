// EFDI — datos del lado del COMPRADOR, guardados solo en este celular.
// "Mi cuenta para pagar" = nombre + celular (+ banco, opcional).
// EFDI no guarda CLABE, tarjeta ni contraseñas: el pago se aprueba en la
// app del banco del comprador. El celular solo se usa para mandarle la
// solicitud de cobro CoDi (Pey, POST /codi/pn).
"use client";

import type { CartItem } from "./types";
import { claveLocal } from "@/lib/prueba";

export type Modo = "vendo" | "compro";

const KEY_MODO = "efdi:modo";
const KEY_CUENTA = "efdi:cuenta-compra";
const KEY_MIS_PEDIDOS = "efdi:mis-pedidos";

function leer<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(claveLocal(key));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function guardar(key: string, valor: unknown) {
  try {
    localStorage.setItem(claveLocal(key), JSON.stringify(valor));
  } catch {
    /* sin espacio o navegador privado: la app sigue funcionando */
  }
}

// --- Modo ---
export function leerModo(): Modo | null {
  const m = leer<string | null>(KEY_MODO, null);
  return m === "vendo" || m === "compro" ? m : null;
}
export function guardarModo(m: Modo) {
  guardar(KEY_MODO, m);
}

// --- Mi cuenta para pagar ---
export interface CuentaCompra {
  nombre: string;
  celular: string; // 10 dígitos
  banco?: string;
}
export function leerCuenta(): CuentaCompra | null {
  const c = leer<CuentaCompra | null>(KEY_CUENTA, null);
  return c && /^[0-9]{10}$/.test(c.celular) ? c : null;
}
export function guardarCuenta(c: CuentaCompra) {
  guardar(KEY_CUENTA, c);
}
export function borrarCuenta() {
  try {
    localStorage.removeItem(claveLocal(KEY_CUENTA));
  } catch {
    /* nada */
  }
}

/** "55 1234 5678" para mostrar; solo los últimos 4 si `oculto`. */
export function celularBonito(tel: string, oculto = false): string {
  if (oculto) return `•••• ${tel.slice(-4)}`;
  return `${tel.slice(0, 2)} ${tel.slice(2, 6)} ${tel.slice(6)}`;
}

/** Bancos para mostrar "te llegará en tu app de …". Es solo texto: no
 *  se conecta a ningún banco. "Otro" deja el mensaje genérico. */
export const BANCOS = [
  "BBVA",
  "Banorte",
  "Santander",
  "Banamex",
  "HSBC",
  "Scotiabank",
  "Inbursa",
  "Banco Azteca",
  "BanCoppel",
  "Banregio",
  "Afirme",
  "Otro",
];

// --- Mis pedidos (ids de pedidos hechos desde este celular) ---
export function misPedidosIds(): string[] {
  return leer<string[]>(KEY_MIS_PEDIDOS, []);
}
export function agregarMiPedido(id: string) {
  guardar(KEY_MIS_PEDIDOS, [id, ...misPedidosIds().filter((x) => x !== id)].slice(0, 50));
}

// --- Carrito (sessionStorage: dura mientras la pestaña esté abierta) ---
export const KEY_CARRITO = "supercodi:carrito";
export interface CarritoGuardado {
  merchantId: string;
  items: CartItem[];
  total: number;
  /** true = sin catálogo: el comprador escribe el monto acordado. */
  montoLibre?: boolean;
}
