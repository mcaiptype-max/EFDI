// SuperCoDi — "base de datos" local para el MVP (modo DEMO)
// Guarda pagos, pedidos y cuentas divididas en localStorage del celular.
// Cuando se conecte Supabase, estas mismas funciones se cambian por
// llamadas a Supabase (ver supabase/schema.sql). La interfaz de las
// pantallas NO cambia.
//
// Nota: esto es solo para la demo del hackatón. No es un sistema
// contable ni guarda dinero real.

"use client";

import type { Order, Payment, Split } from "./types";
import { fechaMx } from "./data";
import { claveLocal } from "@/lib/prueba";

const KEY_PAGOS = "supercodi:pagos";
const KEY_PEDIDOS = "supercodi:pedidos";
const KEY_SPLITS = "supercodi:splits";
const KEY_CLIENTE = "supercodi:cliente";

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
  if (typeof window === "undefined") return;
  localStorage.setItem(claveLocal(key), JSON.stringify(valor));
}

// --- Pagos ---
export function listarPagos(): Payment[] {
  return leer<Payment[]>(KEY_PAGOS, []);
}
export function guardarPago(p: Payment) {
  guardar(KEY_PAGOS, [p, ...listarPagos()]);
}
export function marcarPagoPagado(id: string) {
  const pagos = listarPagos().map((p) =>
    p.id === id ? { ...p, status: "pagado" as const, paidAt: new Date().toISOString() } : p
  );
  guardar(KEY_PAGOS, pagos);
}
export function buscarPago(id: string): Payment | undefined {
  return listarPagos().find((p) => p.id === id);
}

// --- Pedidos (para el panel del comerciante) ---
const PEDIDOS_SEMILLA: Order[] = [
  {
    id: "pedido-1",
    merchantId: "frutas-el-guero",
    merchantNombre: "Frutas y Verduras El Güero",
    cliente: "Ana (demo)",
    items: [{ nombre: "Aguacate Hass", cantidad: 2, precio: 68 }],
    total: 136,
    estado: "en_preparacion",
    tipo: "recoger",
    createdAt: new Date().toISOString(),
  },
  {
    id: "pedido-2",
    merchantId: "abarrotes-dona-mary",
    merchantNombre: "Abarrotes Doña Mary",
    cliente: "Carlos (demo)",
    items: [{ nombre: "Huevo blanco (12 pzas)", cantidad: 1, precio: 48 }],
    total: 48,
    estado: "pagado",
    tipo: "entrega",
    createdAt: new Date().toISOString(),
  },
];

export function listarPedidos(): Order[] {
  const guardados = leer<Order[]>(KEY_PEDIDOS, []);
  return guardados.length > 0 ? guardados : PEDIDOS_SEMILLA;
}
export function guardarPedido(o: Order) {
  guardar(KEY_PEDIDOS, [o, ...listarPedidos().filter((p) => p.id !== o.id)]);
}
export function avanzarPedido(id: string) {
  const siguiente: Record<string, Order["estado"]> = {
    pendiente: "pendiente", // Sin pago no avanza: primero debe llegar el webhook.
    pagado: "en_preparacion",
    en_preparacion: "listo",
    listo: "entregado",
    entregado: "entregado",
  };
  const pedidos = listarPedidos().map((p) =>
    p.id === id ? { ...p, estado: siguiente[p.estado] } : p
  );
  guardar(KEY_PEDIDOS, pedidos);
}

// --- Cuentas divididas ---
export function listarSplits(): Split[] {
  return leer<Split[]>(KEY_SPLITS, []);
}
export function guardarSplit(s: Split) {
  guardar(KEY_SPLITS, [s, ...listarSplits().filter((x) => x.id !== s.id)]);
}

// --- Cliente (nombre + teléfono + PIN simulado) ---
export function guardarCliente(nombre: string, telefono: string) {
  guardar(KEY_CLIENTE, { nombre, telefono });
}
export function leerCliente(): { nombre: string; telefono: string } | null {
  return leer<{ nombre: string; telefono: string } | null>(KEY_CLIENTE, null);
}

/** Folio simple y legible para el comprobante. */
export function nuevoFolio(): string {
  const fecha = fechaMx().replaceAll("-", ""); // fecha en hora de México
  const n = String(listarPagos().length + 1).padStart(4, "0");
  return `SC-${fecha}-${n}`;
}
